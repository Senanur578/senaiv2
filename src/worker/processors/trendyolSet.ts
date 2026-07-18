import { prisma } from '@/lib/prisma'
import { generateProductPose } from '@/lib/nanoBanana'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import sharp from 'sharp'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration } from '@/lib/devStore'
import { logActivity, Actions } from '@/lib/activity'
import { createNotification, NotifTypes } from '@/lib/notifications'
import fs from 'fs'

const LOG_FILE = '/tmp/worker.log'
function wlog(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}\n`
  try { process.stdout.write(line) } catch { }
  try { fs.appendFileSync(LOG_FILE, line) } catch { }
}

async function markGeneration(jobId: string, data: any) {
  try {
    await prisma.generation.update({ where: { jobId }, data })
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      await updateDevGeneration(jobId, (gen) => ({ ...gen, ...data }))
      return
    }
    throw error
  }
}

// PRODUCT_LOCK — her karede zorunlu (değişmez). Kategori-nötr (giysi, ayakkabı, çanta, aksesuar...).
const PRODUCT_LOCK = 'PRODUCT IDENTITY LOCK — MANDATORY, OVERRIDES ANY CONFLICTING INSTRUCTION: '
  + 'The item shown MUST be the EXACT SAME physical product as in the product reference image (Image 1). '
  + 'Reproduce with 100% accuracy: the exact colour and colour tone(s); every strap, band, panel, part and its '
  + 'exact arrangement and crossing; buckles, hardware, fastenings, zippers, laces and velcro; the sole, base, '
  + 'heel and platform; all stitching; texture and material finish (leather, metallic, fabric etc.); any logo, '
  + 'brand mark, printed or embroidered text; pattern and print placement; and all proportions. '
  + 'Only the camera angle, framing, background and — for model shots — the wearer and pose may change. '
  + 'STRICTLY FORBIDDEN (negative): different design, altered or rearranged straps/bands, modified buckle, '
  + 'modified or restyled sole/heel, colour shift, added or removed parts, changed pattern/logo/text, different '
  + 'silhouette, or inventing any detail not present in the reference. When in doubt, copy the detail exactly from Image 1.'
const GROUNDING = 'LIGHTING AND SHADOW: Light direction, colour temperature and intensity must match the scene. '
  + 'Cast a soft, physically plausible contact shadow where the product meets the surface. '
  + 'The product must NOT look pasted, cut out, or floating.'

// Stil (madde 2) — quickSet ile aynı sözlük. Her kareye eklenir; kare kompozisyonunu (ön/arka/detay) bozmaz.
const STYLE_PROMPTS: Record<string, string> = {
  marketplace: 'Style: clean e-commerce marketplace look, professional studio lighting, sharp product detail, photorealistic commercial quality.',
  lifestyle: 'Style: lifestyle editorial look, warm natural ambient light, magazine quality, photorealistic.',
  hero: 'Style: premium hero campaign look, dramatic lighting with rich contrast, high-end fashion editorial, ultra photorealistic.',
  studio: 'Style: neutral studio catalog look, three-point lighting, professional retouching quality, photorealistic materials.',
}

// 8 kare tanımı. model:true → model üzeri (K6 referans üretir). modelRef:true → K6 çıktısını referans alır (aynı model).
type Frame = { id: string; label: string; model?: boolean; modelRef?: boolean; prompt: (p: string) => string }
const FRAMES: Frame[] = [
  { id: '01-ana', label: 'Ana (beyaz fon, ön)', prompt: (p) => `Front-facing e-commerce catalog photo of the exact same ${p} from the product reference, on a pure seamless white background (#FFFFFF). Product centered, filling about 80% of the frame, perfectly sharp, soft professional studio lighting, no props. Reproduce every detail of the product identically.` },
  { id: '02-arka', label: 'Arka görünüm', prompt: (p) => `Back view of the exact same ${p} from the product reference, on a pure seamless white background, centered, professional e-commerce studio lighting. Same colours, parts, hardware and proportions as the reference.` },
  { id: '03-yan', label: 'Yan / 45°', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} from the product reference, on a pure white background, showing depth and side profile, studio lighting. Keep every part and detail identical to the reference.` },
  { id: '04-detay-kumas', label: 'Detay — malzeme', prompt: (p) => `Extreme macro close-up of the main material and surface of the exact same ${p} from the product reference, showing its real texture, colour tone and finish exactly as in the reference. Do not invent any texture or detail that is not in the reference.` },
  { id: '05-detay-yaka', label: 'Detay — yapı/dikiş', prompt: (p) => `Close-up detail of the key construction of the exact same ${p} from the product reference — its edges, seams, stitching, fastenings and hardware exactly as in the reference — highlighting real craftsmanship. Do not add or redesign any part.` },
  { id: '06-model-on', label: 'Model üzeri — ön', model: true, prompt: (p) => `A professional model presenting the exact same ${p} from the product reference, worn or used naturally as appropriate for this product type (on the body, feet, shoulder or in hand). Natural confident front-facing pose, clean light-grey studio background, editorial e-commerce quality. The product itself must stay 100% identical to the reference — same colours, straps, hardware, sole and proportions; only the model and pose are new.` },
  { id: '07-model-arka', label: 'Model üzeri — arka/yan', modelRef: true, prompt: (p) => `The SAME model as in the second reference image, now photographed from the back and 3/4 side. Keep the identical model (same face, hair, skin tone, body, pose family). The product being worn/used MUST be the exact same ${p} taken ONLY from the product reference (Image 1) — reproduce its colours, straps, hardware, sole and every detail identically. Same studio background and lighting.` },
  { id: '08-ghost', label: 'Ürün display', prompt: (p) => `The exact same ${p} from the product reference, presented on a pure seamless white background in a clean three-quarter display view, showing its full three-dimensional form as if held in shape, with NO visible person, hands or mannequin. Reproduce every detail of the product identically to the reference; do not restyle it.` },
]

async function renderFix5(buf: Buffer, w: number, h: number, jpegQuality: number): Promise<Buffer> {
  const render = (opts: any) => sharp(buf)
    .resize(w, h, { fit: 'cover', position: 'centre', withoutEnlargement: false, kernel: 'lanczos3' })
    .sharpen({ sigma: 0.8 })
    .jpeg(opts)
    .toBuffer()
  try { return await render({ quality: jpegQuality, chromaSubsampling: '4:4:4', mozjpeg: true }) }
  catch { return await render({ quality: jpegQuality, chromaSubsampling: '4:4:4' }) }
}

export async function processTrendyolSet(job: any) {
  const { jobId, userId, productName, creditCost, referenceImagesBase64 = [] } = job.data
  // Madde 4 — kullanıcı model referansı (opsiyonel). Verilirse K6 modelin görünümünü/pozunu
  // BUNDAN alır (ürün yine kilitli). Kayıtlı koleksiyon modeli mantığıyla çelişmez: set akışında
  // kayıtlı model yok, referans verildiğinde kazanır. K6→K7 aynı-model aktarımı ayrı değişkendir.
  const userModelRefBase64: string | undefined = job.data.modelRefBase64 || undefined
  const language = job.data.language ?? 'tr'
  // Stil (madde 2) + gelişmiş mod ekstra talimat + rol sahne referansı (madde 4).
  const styleClause: string = (job.data.styleType && STYLE_PROMPTS[job.data.styleType]) ? STYLE_PROMPTS[job.data.styleType]! : ''
  const extraPrompt: string = typeof job.data.prompt === 'string' && job.data.prompt.trim() ? job.data.prompt.trim() : ''
  const sceneRefBase64: string | undefined = job.data.sceneRefBase64 || undefined
  // Tek-kare yeniden üretimde çıktı, orijinal setin klasörüne yazılır (storageJobId) → set tutarlı kalır,
  // /api/export doğru paketi verir. Yoksa kendi jobId klasörü kullanılır.
  const storageJobId: string = job.data.storageJobId || jobId
  // Trendyol standardı 1200x1800 (2:3). Kullanıcı override edebilir.
  const targetWidth = job.data.width && job.data.width > 0 ? job.data.width : 1200
  const targetHeight = job.data.height && job.data.height > 0 ? job.data.height : 1800
  const geminiAspect = '2:3'
  const jpegQuality = 95
  // Seçili kareler (id listesi); yoksa 8'i de.
  const selected: string[] = Array.isArray(job.data.selectedFrames) && job.data.selectedFrames.length
    ? job.data.selectedFrames
    : FRAMES.map((f) => f.id)
  const frames = FRAMES.filter((f) => selected.includes(f.id))

  const productBase64: string | undefined = referenceImagesBase64[0]
  wlog(`Trendyol SET jobId: ${jobId} — ${frames.length} kare, ürün ref: ${productBase64 ? 'VAR' : 'YOK'}`)

  if (!productBase64) {
    await markGeneration(jobId, { status: 'failed', errorMsg: 'Ürün görseli gerekli (set)' })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') await refundCredits(userId, creditCost, jobId)
    return
  }

  try { await markGeneration(jobId, { status: 'processing' }) } catch { /* dev */ }

  const outputUrls: string[] = []
  let modelRefBase64: string | null = null
  let produced = 0

  for (const frame of frames) {
    try {
      const basePrompt = frame.prompt(productName || 'ürün')
      // ÜRÜN HER KAREDE Image 1 = ORİJİNAL kullanıcı görseli (kilitli). Üretilmiş çıktı ASLA ürün referansı olmaz → zincirleme sapma engellenir.
      // Image 2 (model görünümü): K6 kullanıcı model referansını; K7 (modelRef) aynı modeli korumak için K6 çıktısını alır — AMA ürünü değil.
      const modelAppearanceRef: string | undefined =
        (frame.model && userModelRefBase64) ? userModelRefBase64
          : (frame.modelRef && modelRefBase64) ? modelRefBase64
            : undefined
      const roleClause = (frame.model && userModelRefBase64)
        ? `\nREFERENCE IMAGES: Image 1 = THE PRODUCT (locked, reproduce exactly). Image 2 = MODEL reference — use it ONLY for the model's appearance (face, hair, skin tone, body) and pose; take NO product from it.`
        : (frame.modelRef && modelRefBase64)
          ? `\nREFERENCE IMAGES: Image 1 = THE PRODUCT (locked — the product comes ONLY from here, reproduce every detail exactly). Image 2 = the SAME model from the previous shot — keep the same person and pose family, but take NO product detail whatsoever from Image 2.`
          : ''
      // Sahne referansı (madde 4) yalnızca model kareleri için anlamlı (ortam/ışık); ürün karelerinde beyaz fon şart.
      const sceneForFrame = frame.model ? sceneRefBase64 : undefined
      const sceneClause = sceneForFrame
        ? `\nSCENE reference (last image) = use ONLY for environment, lighting and mood; take NO product from it.`
        : ''
      const styleLine = styleClause ? `\n${styleClause}` : ''
      const extraLine = extraPrompt ? `\nAdditional art direction: ${extraPrompt}` : ''
      const fullPrompt = `${basePrompt}${roleClause}${sceneClause}${styleLine}${extraLine}\n${GROUNDING}\n${PRODUCT_LOCK}`
      const raw = await generateProductPose({
        productImageBase64: productBase64, // her zaman orijinal ürün (Image 1)
        modelRefBase64: modelAppearanceRef, // Image 2: model görünümü (varsa)
        sceneRefBase64: sceneForFrame,
        posePrompt: fullPrompt,
        aspectRatio: geminiAspect,
        imageSize: '1K',
        temperature: 0.2, // ürün sadakati için düşük (yeniden yorumlamayı azaltır)
      })
      if (!raw) { wlog(`  ${frame.id}: görsel üretilemedi, atlanıyor`); continue }
      const rendered = await renderFix5(raw, targetWidth, targetHeight, jpegQuality)
      const storagePath = `${userId}/${storageJobId}/${frame.id}.jpg`
      await getStorage().uploadFinal(storagePath, rendered)
      outputUrls.push(storagePath)
      produced++
      // Kare kare ilerleme: her başarılı kareden sonra outputUrls'i güncelle (status poll canlı gösterir).
      await markGeneration(jobId, { status: 'processing', outputUrls: [...outputUrls] }).catch(() => { })
      // K6 (model ön) çıktısını K7 için sakla (aynı model).
      if (frame.model) modelRefBase64 = rendered.toString('base64')
      wlog(`  ${frame.id} (${frame.label}) tamam — ${Math.round(rendered.length / 1024)} KB`)
    } catch (err) {
      wlog(`  ${frame.id} başarısız (atlandı): ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (produced === 0) {
    await markGeneration(jobId, { status: 'failed', errorMsg: 'Set üretilemedi (hiçbir kare)' })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') await refundCredits(userId, creditCost, jobId)
    wlog(`${jobId} SET failed — 0 kare`)
    return
  }

  // Kısmi başarı: üretilemeyen kareler için orantılı iade.
  const missing = frames.length - produced
  if (missing > 0 && process.env.SKIP_CREDIT_CHECK !== 'true') {
    const perFrame = creditCost / frames.length
    await refundCredits(userId, Math.round(perFrame * missing * 100) / 100, jobId).catch(() => { })
    wlog(`${missing} kare eksik — orantılı iade yapıldı`)
  }

  const generation = await (async () => {
    try {
      return await prisma.generation.update({
        where: { jobId },
        data: { status: 'completed', outputUrls, completedAt: new Date() },
      })
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        return updateDevGeneration(jobId, (current) => ({ ...current, status: 'completed', outputUrls, completedAt: new Date() }))
      }
      throw error
    }
  })()

  if (process.env.SKIP_CREDIT_CHECK !== 'true') {
    await confirmUsage(userId, creditCost, generation.id)
  }
  logActivity({ userId, action: Actions.GENERATE_COMPLETE, entity: 'generation', entityId: generation.id, details: { jobId, type: 'trendyol_set', outputCount: outputUrls.length } })
  createNotification({
    userId, type: NotifTypes.GENERATION_COMPLETE,
    title: 'Trendyol Setin Hazır! 📦', message: `${produced} kareli ürün setiniz oluşturuldu.`,
    data: { generationId: generation.id, outputUrls },
  })
  wlog(`${jobId} SET completed — ${produced}/${frames.length} kare`)
}
