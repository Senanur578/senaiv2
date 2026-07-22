import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { CREDIT_COSTS, reserveCredits, getBalance, refundCredits } from '@/lib/credits'
import { generationQueue } from '@/lib/queue'
import { isDatabaseUnavailable } from '@/lib/database'
import { createDevGeneration, getDevMannequins } from '@/lib/devStore'
import { getErrorStatus, getPublicErrorMessage } from '@/lib/serverError'
import { generationLimiter, dailyImageCap } from '@/lib/rate-limit'

// Referans görselleri artık DİSKE YAZILMIYOR. Cloud Tasks payload'una base64 olarak
// gömülüyor (worker referenceImagesBase64 / productImageBase64 bekliyor). Serverless'te
// public/ altına yazmak kalıcı değildi; base64-in-payload fix5 worker ile uyumlu.
function stripDataUri(dataUri: string | null | undefined): string | null {
  if (!dataUri) return null
  const m = dataUri.match(/^data:([^;]+);base64,(.+)$/)
  return m ? m[2] : dataUri
}

// Kredi biçimi: tam sayıysa "2", değilse "0.25" (sondaki sıfırlar atılır).
const fmtCredits = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))))

// 402'de generic "Yetersiz kredi" yerine gerçek rakamları döndür: istemci bunu
// olduğu gibi gösterip Fiyatlar sayfasına yönlendiriyor.
async function insufficientCreditsResponse(userId: string, required: number) {
  const balance = await getBalance(userId).catch(() => 0)
  return Response.json(
    {
      error: `Yetersiz kredi: bu üretim ${fmtCredits(required)} kredi, bakiyeniz ${fmtCredits(balance)}. Kredi yükleyin.`,
      code: 'INSUFFICIENT_CREDITS',
      required,
      balance,
    },
    { status: 402 }
  )
}

export async function POST(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Krediler kuyruğa bırakmadan ÖNCE rezerve ediliyor. Araya hata girerse (ör. Cloud
  // Tasks reddi) rezervasyon pendingCredits'te asılı kalıyordu — kullanıcının kredisi
  // sessizce yanıyordu. Devri teslim edilemeyen tutar aşağıdaki catch'te iade edilir.
  let pendingRefund = 0
  let refundRef = 'enqueue-failed'

  try {
    const rl = await generationLimiter(user.id)
    if (!rl.allowed) {
      return Response.json({ error: 'Çok fazla üretim isteği. Lütfen biraz sonra tekrar deneyin.' }, { status: 429 })
    }

    const body = await request.json() as {
      type: string
      productName: string
      quality: string
      mannequinId?: string
      prompt?: string
      inputUrls?: string[]
      productImageBase64?: string
      backgroundImageBase64?: string | null
      // Madde 4 — rol-etiketli opsiyonel referanslar (data URI). Yoksa eski tek-görsel akışı bozulmaz.
      modelRefImage?: string | null
      sceneRefImage?: string | null
      selectedPoses?: string[]
      width?: number
      height?: number
      aspectRatio?: string
      language?: string
      styleType?: string
      background?: string
      selectedFrames?: string[]
      category?: string
      storageJobId?: string
      // E-ticaret seti: çoklu ürün görseli etiketleri (inputUrls ile aynı sırada),
      // yapılandırılmış model tarifi ve kare bazlı revize talimatı.
      productLabels?: string[]
      modelSpec?: unknown
      revisionInstruction?: string
      sourceImageUrl?: string
      revisionPrompt?: string
      sourceGenerationId?: string
      // Madde 15 — varyasyon: aynı girdiyle N alternatif (2-4). Madde 22 — flat lay çekim tipi.
      variations?: number
      shotType?: string
    }

    const {
      type,
      productName,
      quality,
      mannequinId,
      prompt,
      inputUrls = [],
      productImageBase64,
      backgroundImageBase64,
      modelRefImage,
      sceneRefImage,
      selectedPoses = [],
      width,
      height,
      aspectRatio,
      language = 'tr',
      styleType,
      background,
      selectedFrames,
      category,
      storageJobId,
      productLabels,
      modelSpec,
      revisionInstruction,
      sourceImageUrl,
      revisionPrompt,
      sourceGenerationId,
      variations,
      shotType,
    } = body

    // Arka plan kaldırma özelliği üründen kaldırıldı (gerçek kesim yoktu). Eski istemciler gelirse reddet.
    if (type === 'remove_bg') {
      return Response.json({ error: 'Bu özellik kaldırıldı.' }, { status: 400 })
    }

    // MALİYET SİGORTASI — günlük global görsel tavanı (DAILY_GENERATION_CAP, vars. 100).
    // Vertex faturası bu tavanın üstüne çıkamaz; kaçak döngü/kötüye kullanımı durdurur.
    const plannedImages =
      type === 'mannequin'
        ? Math.max(1, selectedPoses.length)
        : type === 'trendyol_set'
        ? (Array.isArray(selectedFrames) && selectedFrames.length ? Math.min(selectedFrames.length, 6) : 6)
        : type === 'quick_set' && typeof variations === 'number' && variations > 1
        ? Math.min(Math.max(2, Math.floor(variations)), 4)
        : 1
    const cap = await dailyImageCap(plannedImages)
    if (!cap.allowed) {
      console.warn('[api/generate] günlük tavan aşıldı', JSON.stringify({ userId: user.id, plannedImages }))
      return Response.json(
        {
          error: 'Günlük üretim tavanına ulaşıldı. Sistem koruması gereği üretim yarın tekrar açılacak.',
          code: 'DAILY_CAP_REACHED',
          resetAt: cap.resetAt,
        },
        { status: 429 }
      )
    }

    if (type === 'mannequin') {
      if (!mannequinId) return Response.json({ error: 'Manken gerekli' }, { status: 400 })
      if (!productImageBase64) return Response.json({ error: 'Ürün görseli gerekli' }, { status: 400 })
      if (!selectedPoses.length) return Response.json({ error: 'En az bir poz seçin' }, { status: 400 })

      const mannequin = await (async () => {
        try {
          return await prisma.mannequin.findUnique({ where: { id: mannequinId } })
        } catch (error) {
          if (isDatabaseUnavailable(error)) {
            const devMannequins = await getDevMannequins()
            return devMannequins.find((m) => m.id === mannequinId) ?? null
          }
          throw error
        }
      })()
      if (!mannequin) return Response.json({ error: 'Manken bulunamadı' }, { status: 404 })
      if (mannequin.userId !== user.id && !mannequin.isSystem) {
        return Response.json({ error: 'Bu mankene erişim yok' }, { status: 403 })
      }

      const baseCost = selectedPoses.length * 1.0
      let creditCost = baseCost
      if (quality === '2k') creditCost += CREDIT_COSTS.quality_2k
      if (quality === '4k') creditCost += CREDIT_COSTS.quality_4k

      if (process.env.SKIP_CREDIT_CHECK !== 'true') {
        const reserved = await reserveCredits(user.id, creditCost)
        if (!reserved) return insufficientCreditsResponse(user.id, creditCost)
        pendingRefund = creditCost
      }

      const jobId = crypto.randomUUID()
      refundRef = jobId

      const generationData = {
        userId: user.id,
        jobId,
        type: 'mannequin',
        creditCost,
        productName,
        prompt: mannequin.prompt,
        quality,
        inputUrls: [],
        mannequinId,
        outputUrls: [],
        status: 'pending',
        negPrompt: null,
        errorMsg: null,
        parentGenerationId: null,
      }

      try {
        const { parentGenerationId: _pid, ...prismaData } = generationData
        await prisma.generation.create({ data: prismaData })
      } catch (error) {
        if (isDatabaseUnavailable(error)) {
          await createDevGeneration(generationData as any)
        } else {
          throw error
        }
      }

      await generationQueue.add('mannequin', {
        jobId,
        userId: user.id,
        productName,
        quality,
        mannequinId,
        mannequinPrompt: mannequin.prompt,
        poseData: mannequin.poseData,
        selectedPoses,
        productImageBase64: stripDataUri(productImageBase64),
        backgroundImageBase64: stripDataUri(backgroundImageBase64),
        mannequinReferenceImageBase64: stripDataUri(mannequin.referencePhotoUrl),
        hasBackground: Boolean(backgroundImageBase64),
        creditCost,
        language,
      })
      pendingRefund = 0 // iş kuyrukta: iade/onay artık worker'ın sorumluluğunda

      return Response.json({ jobId })
    }

    if (type === 'quick_set_revision') {
      if (!revisionPrompt) return Response.json({ error: 'Revize açıklaması gerekli' }, { status: 400 })

      // Worker kaynağı GCS'ten indirir → sourceStoragePath (kaynak üretimin outputUrls[0]).
      let sourceStoragePath: string | null = null
      if (sourceGenerationId) {
        const src = await prisma.generation.findUnique({
          where: { id: sourceGenerationId }, select: { outputUrls: true, userId: true },
        }).catch(() => null)
        if (src && src.userId === user.id && src.outputUrls?.[0]) sourceStoragePath = src.outputUrls[0]
      }
      if (!sourceStoragePath && sourceImageUrl && !sourceImageUrl.startsWith('data:')) {
        sourceStoragePath = sourceImageUrl.replace(/^\/+/, '')
      }
      if (!sourceStoragePath) return Response.json({ error: 'Kaynak görsel bulunamadı' }, { status: 400 })

      let creditCost = CREDIT_COSTS.quick_set_revision ?? 0.1
      if (quality === '2k') creditCost = CREDIT_COSTS.quick_set_revision_2k ?? 0.3
      if (quality === '4k') creditCost = CREDIT_COSTS.quick_set_revision_4k ?? 0.5

      if (process.env.SKIP_CREDIT_CHECK !== 'true') {
        const reserved = await reserveCredits(user.id, creditCost)
        if (!reserved) return insufficientCreditsResponse(user.id, creditCost)
        pendingRefund = creditCost
      }

      const jobId = crypto.randomUUID()
      refundRef = jobId

      const generationData = {
        userId: user.id,
        jobId,
        type: 'quick_set_revision',
        creditCost,
        productName,
        prompt: revisionPrompt,
        quality,
        inputUrls: [sourceStoragePath],
        mannequinId: null,
        outputUrls: [],
        status: 'pending',
        negPrompt: null,
        errorMsg: null,
        parentGenerationId: sourceGenerationId ?? null,
      }

      try {
        const { parentGenerationId: _pid, ...prismaData } = generationData
        await prisma.generation.create({ data: prismaData })
      } catch (error) {
        if (isDatabaseUnavailable(error)) {
          await createDevGeneration(generationData as any)
        } else {
          throw error
        }
      }

      await generationQueue.add('quick_set_revision', {
        jobId,
        userId: user.id,
        productName,
        quality,
        revisionPrompt,
        sourceStoragePath,
        parentGenerationId: sourceGenerationId ?? null,
        creditCost,
        width: width ?? null,
        height: height ?? null,
        aspectRatio: aspectRatio ?? null,
        language,
      })
      pendingRefund = 0 // iş kuyrukta: iade/onay artık worker'ın sorumluluğunda

      return Response.json({ jobId })
    }

    // Madde 15 — Varyasyon: quick_set + variations>1 → N bağımsız üretim (kuyrukta paralel işlenir).
    // Her biri gerçek bir generation (revize edilebilir + geçmişte görünür). Toplam kredi tek seferde rezerve edilir;
    // her iş kendi payını (single) confirm/refund eder → muhasebe dengeli.
    if (type === 'quick_set' && typeof variations === 'number' && variations > 1) {
      const n = Math.min(Math.max(2, Math.floor(variations)), 4)
      const single = quality === 'draft'
        ? 0.05
        : quality === '4k'
        ? (CREDIT_COSTS.quick_set_4k ?? 0.5)
        : quality === '2k'
        ? (CREDIT_COSTS.quick_set_2k ?? 0.3)
        : (CREDIT_COSTS.quick_set ?? 0.1)
      const totalCost = Math.round(single * n * 100) / 100

      if (process.env.SKIP_CREDIT_CHECK !== 'true') {
        const reserved = await reserveCredits(user.id, totalCost)
        if (!reserved) return insufficientCreditsResponse(user.id, totalCost)
        pendingRefund = totalCost
      }

      const referenceImagesBase64: string[] = []
      for (const dataUri of inputUrls) {
        const b64 = stripDataUri(dataUri)
        if (b64) referenceImagesBase64.push(b64)
      }
      const modelRefBase64 = stripDataUri(modelRefImage)
      const sceneRefBase64 = stripDataUri(sceneRefImage)
      const temps = [0.45, 0.6, 0.75, 0.9] // her alternatif farklı temperature → çeşitlilik

      const jobIds: string[] = []
      for (let i = 0; i < n; i++) {
        const vJobId = crypto.randomUUID()
        const generationData = {
          userId: user.id, jobId: vJobId, type: 'quick_set', creditCost: single,
          productName, prompt: prompt ?? null, quality, inputUrls: [], mannequinId: null,
          outputUrls: [], status: 'pending', negPrompt: null, errorMsg: null, parentGenerationId: null,
        }
        try {
          const { parentGenerationId: _pid, ...prismaData } = generationData
          await prisma.generation.create({ data: prismaData })
        } catch (error) {
          if (isDatabaseUnavailable(error)) { await createDevGeneration(generationData as any) }
          else throw error
        }
        await generationQueue.add('quick_set', {
          jobId: vJobId, userId: user.id, productName, quality, prompt,
          referenceImagesBase64, modelRefBase64, sceneRefBase64,
          creditCost: single, width: width ?? null, height: height ?? null,
          aspectRatio: aspectRatio ?? null, language, styleType, background,
          shotType, temperature: temps[i % temps.length],
        })
        pendingRefund = Math.max(0, Math.round((pendingRefund - single) * 100) / 100)
        jobIds.push(vJobId)
      }
      return Response.json({ jobIds, jobId: jobIds[0], variations: n })
    }

    let creditCost: number
    if (type === 'quick_set') {
      creditCost = quality === 'draft'
        ? 0.05
        : quality === '4k'
        ? (CREDIT_COSTS.quick_set_4k ?? 0.5)
        : quality === '2k'
        ? (CREDIT_COSTS.quick_set_2k ?? 0.3)
        : (CREDIT_COSTS.quick_set ?? 0.1)
    } else if (type === 'trendyol_set') {
      // Set kredisi seçilen kare sayısına oranlı (6 kare = 1.2). Tek-kare yeniden üretim ≈ 0.2.
      const totalFrames = 6
      const frameCount = Array.isArray(selectedFrames) && selectedFrames.length ? Math.min(selectedFrames.length, totalFrames) : totalFrames
      const full = CREDIT_COSTS.trendyol_set ?? 1.2
      creditCost = Math.max(0.05, Math.round((full * frameCount / totalFrames) * 100) / 100)
    } else {
      creditCost = CREDIT_COSTS[type] ?? 1.0
      if (quality === '2k') creditCost += CREDIT_COSTS.quality_2k ?? 0
      if (quality === '4k') creditCost += CREDIT_COSTS.quality_4k ?? 0
    }

    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      const reserved = await reserveCredits(user.id, creditCost)
      if (!reserved) {
        return insufficientCreditsResponse(user.id, creditCost)
      }
      pendingRefund = creditCost
    }

    const jobId = crypto.randomUUID()
    refundRef = jobId

    // Referans görselleri base64 olarak (mime öneki soyulmuş) payload'a koy.
    const referenceImagesBase64: string[] = []
    for (const dataUri of inputUrls) {
      const b64 = stripDataUri(dataUri)
      if (b64) referenceImagesBase64.push(b64)
    }
    // Madde 4 — rol referansları (opsiyonel). Ürün = referenceImagesBase64[0] (mevcut sözleşme korunur).
    const modelRefBase64 = stripDataUri(modelRefImage)
    const sceneRefBase64 = stripDataUri(sceneRefImage)

    const generationData = {
      userId: user.id,
      jobId,
      type,
      creditCost,
      productName,
      prompt: prompt ?? null,
      quality,
      inputUrls: [],
      mannequinId: mannequinId ?? null,
      outputUrls: [],
      status: 'pending',
      negPrompt: null,
      errorMsg: null,
      // Kare revizesi: sürüm zinciri Geçmiş'te görünsün diye kaynak üretime bağlanır.
      parentGenerationId: sourceGenerationId ?? null,
    }

    try {
      const { parentGenerationId: pid, ...prismaData } = generationData
      if (pid) {
        // Eski şemalarda kolon olmayabilir; o durumda alanı düşürüp tekrar dene (üretim akışı bloklanmasın).
        await prisma.generation.create({ data: generationData }).catch(async (err) => {
          if (isDatabaseUnavailable(err)) throw err
          await prisma.generation.create({ data: prismaData })
        })
      } else {
        await prisma.generation.create({ data: prismaData })
      }
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        await createDevGeneration(generationData as any)
      } else {
        throw error
      }
    }

    await generationQueue.add(type, {
      jobId,
      userId: user.id,
      productName,
      quality,
      mannequinId,
      prompt,
      referenceImagesBase64,
      modelRefBase64,
      sceneRefBase64,
      creditCost,
      width: width ?? null,
      height: height ?? null,
      aspectRatio: aspectRatio ?? null,
      language,
      styleType,
      background,
      shotType,
      selectedFrames,
      category,
      storageJobId,
      productLabels,
      modelSpec,
      revisionInstruction,
    })
    pendingRefund = 0 // iş kuyrukta: iade/onay artık worker'ın sorumluluğunda

    return Response.json({ jobId })
  } catch (error) {
    // Teşhis: bu blok sessizce yutulduğu için 500'lerin gerçek nedeni loglara hiç
    // düşmüyordu (Cloud Tasks 1 MB limiti günlerce görünmez kaldı). Artık logla.
    const err = error as { code?: string; message?: string; stack?: string }
    console.error('[api/generate] failed', JSON.stringify({
      userId: user.id,
      code: err?.code ?? null,
      message: err?.message ?? String(error),
      refunded: pendingRefund,
    }))
    // Kuyruğa teslim edilemeyen rezervasyonu geri ver — aksi halde kredi
    // pendingCredits'te asılı kalıyor (kullanıcı hiçbir şey almadan ödüyor).
    if (pendingRefund > 0) {
      await refundCredits(user.id, pendingRefund, refundRef).catch((e) =>
        console.error('[api/generate] refund failed', String(e?.message ?? e))
      )
    }
    return Response.json(
      { error: getPublicErrorMessage(error, 'Görsel üretimi başlatılamadı') },
      { status: getErrorStatus(error) }
    )
  }
}
