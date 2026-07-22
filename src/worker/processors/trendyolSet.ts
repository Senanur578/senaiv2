import { prisma } from '@/lib/prisma'
import { generateProductPose } from '@/lib/nanoBanana'
import {
  FRAME_PLANS, guessCategoryFromName, isCategory, framePosition,
  type Category, type FrameSlot, type ProductLabel,
} from '@/lib/framePlans'
import { compileFramePrompt, type IdentitySource, type ProductRefRole } from '@/lib/framePrompt'
import { sanitizeModelSpec, compileModelSpec } from '@/lib/modelSpec'
import { classifyCategoryVision } from '@/lib/classifyCategory'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import { estimateVertexUsd, PRIMARY_IMAGE_MODEL } from '@/lib/costs'
import sharp from 'sharp'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration } from '@/lib/devStore'
import { logActivity, Actions } from '@/lib/activity'
import { createNotification, NotifTypes } from '@/lib/notifications'
import fs from 'fs'

// E-TİCARET ÇEKİMİ SETİ — çoklu ürün görseli + model tarifi/referansı + kare bazlı revize.
// Prompt derlemesi src/lib/framePrompt.ts'te (7 katman, sabit sıra); bu dosya orkestrasyon yapar:
// kategori tespiti → kare seçimi → akıllı ürün referansı eşleme → model kimliği zinciri → render/upload.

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

const MAX_PRODUCT_REFS = 4

interface ProductImage { base64: string; label: ProductLabel }

/** Payload'daki görsel dizisi + etiket dizisini eşleyerek ürün referanslarını kurar. */
function readProductImages(data: any): ProductImage[] {
  const images: string[] = Array.isArray(data.referenceImagesBase64) ? data.referenceImagesBase64.filter(Boolean) : []
  const labels: unknown[] = Array.isArray(data.productLabels) ? data.productLabels : []
  const valid: ProductLabel[] = ['AUTO', 'ON', 'ARKA', 'YAN', 'DETAY', 'ETIKET']
  return images.slice(0, MAX_PRODUCT_REFS).map((base64, i) => {
    const raw = labels[i]
    const label = typeof raw === 'string' && (valid as string[]).includes(raw) ? (raw as ProductLabel) : 'AUTO'
    return { base64, label }
  })
}

/**
 * AKILLI ÜRÜN REFERANSI EŞLEME — kare, tercih ettiği etikete sahip görseli BİRİNCİL referans alır
 * (ör. arka karesi "Arka" etiketli görseli). Ana görsel (index 0) HER karede listede kalır.
 */
function orderProductRefs(frame: FrameSlot, images: ProductImage[]): { ordered: ProductImage[]; roles: ProductRefRole[] } {
  const main = images[0]
  if (!main) return { ordered: [], roles: [] }
  const preferredIdx = frame.preferredLabel
    ? images.findIndex((img, i) => i > 0 && img.label === frame.preferredLabel)
    : -1
  const ordered = preferredIdx > 0
    ? [images[preferredIdx]!, main, ...images.filter((_, i) => i !== 0 && i !== preferredIdx)]
    : [...images]
  const roles: ProductRefRole[] = ordered.map((img, i) => ({ label: img.label, primary: i === 0 }))
  return { ordered: ordered.slice(0, MAX_PRODUCT_REFS), roles: roles.slice(0, MAX_PRODUCT_REFS) }
}

// İsimden → görselden kategori çöz. Manuel seçim varsa (auto değil) o kazanır.
async function resolveCategory(manual: string | undefined, name: string, productBase64: string): Promise<{ category: Category; source: string }> {
  if (manual && manual !== 'auto' && isCategory(manual)) return { category: manual, source: 'manuel' }
  const byName = guessCategoryFromName(name)
  if (byName) return { category: byName, source: 'isim' }
  const byVision = await classifyCategoryVision(productBase64, name)
  return { category: byVision, source: 'görsel' }
}

async function renderFix5(buf: Buffer, w: number, h: number, jpegQuality: number): Promise<Buffer> {
  const render = (opts: any) => sharp(buf)
    .resize(w, h, { fit: 'cover', position: 'centre', withoutEnlargement: false, kernel: 'lanczos3' })
    .sharpen({ sigma: 0.8 })
    .jpeg(opts)
    .toBuffer()
  try { return await render({ quality: jpegQuality, chromaSubsampling: '4:4:4', mozjpeg: true }) }
  catch { return await render({ quality: jpegQuality, chromaSubsampling: '4:4:4' }) }
}

/**
 * Tek-kare revize/yenilemede model kimliğini korumak için sette daha önce üretilmiş bir kareyi
 * depodan indirir: önce aynı karenin önceki sürümü (poz ailesi de korunur), yoksa planın ilk
 * ON_MODEL karesi. Bulunamazsa null → tarif bloğuna düşülür.
 */
async function loadIdentityFromSet(
  userId: string, storageJobId: string, plan: FrameSlot[], frame: FrameSlot,
): Promise<{ base64: string; source: IdentitySource } | null> {
  const storage = getStorage()
  const tryPath = async (id: string) => {
    try {
      const buf = await storage.downloadObject(`${userId}/${storageJobId}/${id}.jpg`)
      return buf.toString('base64')
    } catch { return null }
  }
  if (frame.frameType === 'ON_MODEL') {
    const own = await tryPath(frame.id)
    if (own) return { base64: own, source: 'PREVIOUS_FRAME' }
  }
  for (const candidate of plan.filter((f) => f.frameType === 'ON_MODEL' && f.id !== frame.id)) {
    const b64 = await tryPath(candidate.id)
    if (b64) return { base64: b64, source: 'SET_CHAIN' }
  }
  return null
}

export async function processTrendyolSet(job: any) {
  const { jobId, userId, productName, creditCost } = job.data
  const productImages = readProductImages(job.data)
  const userModelRefBase64: string | undefined = job.data.modelRefBase64 || undefined
  const sceneRefBase64: string | undefined = job.data.sceneRefBase64 || undefined
  const modelSpec = sanitizeModelSpec(job.data.modelSpec)
  const modelSpecText = compileModelSpec(modelSpec)
  const styleType: string | undefined = job.data.styleType
  const userPrompt: string = typeof job.data.prompt === 'string' ? job.data.prompt.trim() : ''
  const revisionInstruction: string = typeof job.data.revisionInstruction === 'string' ? job.data.revisionInstruction.trim() : ''
  // Tek-kare yeniden üretimde çıktı, orijinal setin klasörüne yazılır (storageJobId) → set + ZIP tutarlı.
  const storageJobId: string = job.data.storageJobId || jobId
  const isSingleFrameJob = Boolean(job.data.storageJobId)
  // Pazaryeri standardı 1200x1800 (2:3).
  const targetWidth = job.data.width && job.data.width > 0 ? job.data.width : 1200
  const targetHeight = job.data.height && job.data.height > 0 ? job.data.height : 1800
  const geminiAspect = '2:3'
  const jpegQuality = 95

  if (!productImages.length) {
    await markGeneration(jobId, { status: 'failed', errorMsg: 'Ürün görseli gerekli (set)' })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') await refundCredits(userId, creditCost, jobId)
    return
  }

  const { category, source } = await resolveCategory(job.data.category, productName || '', productImages[0]!.base64)
  const plan = FRAME_PLANS[category]
  // Seçim NN pozisyon önekiyle eşleşir (auto tespitte UI planından farklı slug'lar olsa da doğru çalışır).
  const wantedNN: Set<string> | null = Array.isArray(job.data.selectedFrames) && job.data.selectedFrames.length
    ? new Set(job.data.selectedFrames.map((s: string) => framePosition(String(s))))
    : null
  const frames = wantedNN ? plan.filter((f) => wantedNN.has(framePosition(f.id))) : plan

  wlog(`E-ticaret SET ${jobId} — kategori: ${category} (${source}) — ${frames.length} kare — `
    + `ürün ref: ${productImages.length} (${productImages.map((p) => p.label).join(',')}) — `
    + `model: ${userModelRefBase64 ? 'referans' : modelSpecText ? 'tarif' : 'nötr'}${revisionInstruction ? ' — REVİZE' : ''}`)

  try { await markGeneration(jobId, { status: 'processing' }) } catch { /* dev */ }

  const outputUrls: string[] = []
  let produced = 0

  // MODEL KİMLİĞİ ZİNCİRİ: referans görsel varsa tüm ON_MODEL karelerde o kullanılır; yoksa
  // ilk ON_MODEL kare tarif bloğuyla üretilir ve ÇIKTISI sonraki ON_MODEL karelere kimlik referansı olur.
  let chainIdentityBase64: string | null = null
  // Tek-kare işlerde (revize / hızlı yenile) kimlik, sette daha önce üretilmiş kareden gelir.
  if (isSingleFrameJob && !userModelRefBase64 && frames.some((f) => f.frameType === 'ON_MODEL')) {
    const anchor = await loadIdentityFromSet(userId, storageJobId, plan, frames.find((f) => f.frameType === 'ON_MODEL')!)
    if (anchor) {
      chainIdentityBase64 = anchor.base64
      wlog(`  kimlik referansı sette bulundu (${anchor.source})`)
    }
  }

  for (const frame of frames) {
    try {
      const { ordered, roles } = orderProductRefs(frame, productImages)
      const isOnModel = frame.frameType === 'ON_MODEL'

      // Kimlik referansı: kullanıcı referansı > set zinciri > (yok → tarif bloğu)
      let identitySource: IdentitySource | null = null
      let identityBase64: string | undefined
      if (isOnModel) {
        if (userModelRefBase64) {
          identitySource = 'USER_REF'
          identityBase64 = userModelRefBase64
        } else if (chainIdentityBase64) {
          identitySource = isSingleFrameJob ? 'PREVIOUS_FRAME' : 'SET_CHAIN'
          identityBase64 = chainIdentityBase64
        }
      }
      // Sahne referansı yalnız ortam anlamlı olan karelerde (model / bağlam).
      const sceneForFrame = (isOnModel || frame.frameType === 'CONTEXT') ? sceneRefBase64 : undefined

      const fullPrompt = compileFramePrompt({
        frame,
        productName: productName || 'ürün',
        productRefs: roles,
        identitySource,
        hasSceneRef: Boolean(sceneForFrame),
        modelSpecText,
        styleType,
        userPrompt,
        revisionInstruction,
      })

      const raw = await generateProductPose({
        productImagesBase64: ordered.map((p) => p.base64),
        modelRefBase64: identityBase64,
        sceneRefBase64: sceneForFrame,
        posePrompt: fullPrompt,
        aspectRatio: geminiAspect,
        imageSize: '1K',
        temperature: 0.2, // ürün sadakati için düşük
      })
      if (!raw) { wlog(`  ${frame.id}: görsel üretilemedi, atlanıyor`); continue }

      const rendered = await renderFix5(raw, targetWidth, targetHeight, jpegQuality)
      const storagePath = `${userId}/${storageJobId}/${frame.id}.jpg`
      await getStorage().uploadFinal(storagePath, rendered)
      outputUrls.push(storagePath)
      produced++
      // Kare kare ilerleme: her başarılı kareden sonra outputUrls güncellenir (poll canlı gösterir).
      await markGeneration(jobId, { status: 'processing', outputUrls: [...outputUrls] }).catch(() => { })

      // Set boyunca TEK model: ilk üretilen ON_MODEL karesi kimlik çıpası olur.
      if (isOnModel && !userModelRefBase64 && !chainIdentityBase64) {
        chainIdentityBase64 = rendered.toString('base64')
      }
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

  const costEstimate = estimateVertexUsd(PRIMARY_IMAGE_MODEL, job.data.quality, outputUrls.length)
  const generation = await (async () => {
    try {
      return await prisma.generation.update({
        where: { jobId },
        data: { status: 'completed', outputUrls, completedAt: new Date(), costEstimate },
      })
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        return updateDevGeneration(jobId, (current) => ({ ...current, status: 'completed', outputUrls, completedAt: new Date(), costEstimate }))
      }
      throw error
    }
  })()

  if (process.env.SKIP_CREDIT_CHECK !== 'true') {
    await confirmUsage(userId, creditCost, generation.id)
  }
  logActivity({
    userId, action: Actions.GENERATE_COMPLETE, entity: 'generation', entityId: generation.id,
    details: { jobId, type: 'trendyol_set', category, outputCount: outputUrls.length, revision: Boolean(revisionInstruction) },
  })
  if (!isSingleFrameJob) {
    createNotification({
      userId, type: NotifTypes.GENERATION_COMPLETE,
      title: 'E-Ticaret Setin Hazır! 📦', message: `${produced} kareli ürün setiniz oluşturuldu.`,
      data: { generationId: generation.id, outputUrls },
    })
  }
  wlog(`${jobId} SET completed — ${produced}/${frames.length} kare`)
}
