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

// PRODUCT_LOCK — her karede zorunlu (değişmez).
const PRODUCT_LOCK = 'PRODUCT INTEGRITY — MANDATORY, OVERRIDES ANY CONFLICTING INSTRUCTION: '
  + 'Reproduce the product from the reference image exactly. Its colour, logo, brand marks, '
  + 'printed or embroidered text, pattern, print placement, texture, material, stitching, hardware '
  + 'and overall shape MUST NOT be altered. Do not add, remove, translate, redraw or restyle any '
  + 'text or logo. Do not change proportions or invent details that are not in the reference.'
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
  { id: '01-ana', label: 'Ana (beyaz fon, ön)', prompt: (p) => `Front-facing e-commerce product photo of the ${p} on a pure seamless white background (#FFFFFF). Product centered, filling about 80% of the frame, perfectly sharp, soft professional studio lighting, no props.` },
  { id: '02-arka', label: 'Arka görünüm', prompt: (p) => `Back view of the exact same ${p} on a pure seamless white background, centered, professional e-commerce studio lighting.` },
  { id: '03-yan', label: 'Yan / 45°', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} on a pure white background, showing depth and side profile, studio lighting.` },
  { id: '04-detay-kumas', label: 'Detay — kumaş', prompt: (p) => `Extreme macro close-up of the fabric and material texture of the ${p}, showing weave, knit and surface detail in sharp focus, soft even lighting.` },
  { id: '05-detay-yaka', label: 'Detay — yaka/dikiş', prompt: (p) => `Close-up detail shot of the collar, seams, buttons and stitching of the ${p}, highlighting craftsmanship and construction quality.` },
  { id: '06-model-on', label: 'Model üzeri — ön', model: true, prompt: (p) => `A professional fashion model wearing the ${p}, natural confident front-facing pose, clean light-grey studio background, full outfit visible, editorial e-commerce quality.` },
  { id: '07-model-arka', label: 'Model üzeri — arka/yan', modelRef: true, prompt: (p) => `The SAME fashion model and the SAME ${p} from the reference image, now photographed from the back and side. Keep the identical model (same face, hair, skin tone, body) and the identical garment. Natural pose, same studio background and lighting.` },
  { id: '08-ghost', label: 'Ghost mannequin', prompt: (p) => `Ghost mannequin (invisible mannequin) effect of the ${p} on a pure white background: the garment holds its worn 3D shape as if worn by an invisible person, hollow neckline visible, professional e-commerce style.` },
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
      // K6'da kullanıcı model referansı varsa: rol lejantını ekle (Image 1 = ürün kilitli, Image 2 = model görünümü).
      const useUserModel = !!frame.model && !!userModelRefBase64
      const roleClause = useUserModel
        ? `\nREFERENCE IMAGES: Image 1 = THE PRODUCT (locked, reproduce exactly). Image 2 = MODEL reference — use it ONLY for the model's appearance (face, hair, skin tone, body) and pose; take NO garment/product from it.`
        : ''
      // Sahne referansı (madde 4) yalnızca model kareleri için anlamlı (ortam/ışık); ürün karelerinde beyaz fon şart.
      const sceneForFrame = frame.model ? sceneRefBase64 : undefined
      const sceneClause = sceneForFrame
        ? `\nSCENE reference (last image) = use ONLY for environment, lighting and mood; take NO product or garment from it.`
        : ''
      const styleLine = styleClause ? `\n${styleClause}` : ''
      const extraLine = extraPrompt ? `\nAdditional art direction: ${extraPrompt}` : ''
      const fullPrompt = `${basePrompt}${roleClause}${sceneClause}${styleLine}${extraLine}\n${GROUNDING}\n${PRODUCT_LOCK}`
      // K7 aynı modeli korumak için K6 çıktısını referans alır; diğerleri ürün referansı.
      const refImage = frame.modelRef && modelRefBase64 ? modelRefBase64 : productBase64
      const raw = await generateProductPose({
        productImageBase64: refImage,
        modelRefBase64: useUserModel ? userModelRefBase64 : undefined,
        sceneRefBase64: sceneForFrame,
        posePrompt: fullPrompt,
        aspectRatio: geminiAspect,
        imageSize: '1K',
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
