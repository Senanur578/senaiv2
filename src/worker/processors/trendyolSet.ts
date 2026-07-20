import { prisma } from '@/lib/prisma'
import { generateProductPose } from '@/lib/nanoBanana'
import { FRAME_PLANS, guessCategoryFromName, type Category, type FrameSlot } from '@/lib/framePlans'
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

// SET CONSISTENCY — set içi tutarlılık kilidi. 6 kare TEK stüdyo çekiminden çıkmış gibi görünmeli:
// aynı beyaz zemin, aynı ışık sıcaklığı, aynı beyaz dengesi, aynı renk tonu. Sistem bloğudur —
// kullanıcının Gelişmiş mod metniyle çakışırsa BU öncelikli (fullPrompt'ta en sona eklenir + "OVERRIDES" ifadesi).
// Beyaz-zemin kareler (PRODUCT_ONLY / GHOST) için tam blok. Lifestyle stilinde zemin serbest bırakılır.
const SET_CONSISTENCY_WHITE = '\nSET CONSISTENCY — MANDATORY, OVERRIDES ANY CONFLICTING ART DIRECTION OR ADDITIONAL PROMPT: '
  + 'Identical studio setup across all frames: pure white seamless background (#FFFFFF, RGB kanalları eşit — nötr, tint yok), '
  + 'soft even studio lighting, aynı ışık sıcaklığı (nötr beyaz ~5500K hissi), aynı beyaz dengesi, gölgeler yumuşak ve tutarlı. '
  + "Ürünün renk tonu her karede referans görselle (Image 1) birebir aynı — renk kayması, sıcaklık farkı, doygunluk değişimi YASAK. "
  + 'FORBIDDEN (negative): cream/beige/off-white background, warm color cast, different lighting setup, color temperature shift.'
// Model kareleri (ON_MODEL) ve Lifestyle stili: ortam korunur, ama ışık sıcaklığı + beyaz dengesi + ürün renk tonu set genelinde tutarlı kalır.
const SET_CONSISTENCY_COLOR = '\nSET CONSISTENCY — MANDATORY, OVERRIDES ANY CONFLICTING COLOR TEMPERATURE OR WHITE BALANCE DIRECTION: '
  + 'keep the same light temperature (nötr beyaz ~5500K hissi) and the same white balance as the rest of the set. '
  + 'Ürünün renk tonu her karede referans görselle (Image 1) birebir aynı — renk kayması, sıcaklık farkı, '
  + 'doygunluk değişimi YASAK. FORBIDDEN (negative): warm color cast, color temperature shift, saturation change.'

// Stil (madde 2) — quickSet ile aynı sözlük. Her kareye eklenir; kare kompozisyonunu (ön/arka/detay) bozmaz.
const STYLE_PROMPTS: Record<string, string> = {
  marketplace: 'Style: clean e-commerce marketplace look, professional studio lighting, sharp product detail, photorealistic commercial quality.',
  lifestyle: 'Style: lifestyle editorial look, warm natural ambient light, magazine quality, photorealistic.',
  hero: 'Style: premium hero campaign look, dramatic lighting with rich contrast, high-end fashion editorial, ultra photorealistic.',
  studio: 'Style: neutral studio catalog look, three-point lighting, professional retouching quality, photorealistic materials.',
}

// SERT KURAL — kare tipi kilidi (kategoriden bağımsız). Kare içeriğinde insan olup olmayacağını belirler.
const FRAME_TYPE_CLAUSE: Record<FrameSlot['frameType'], string> = {
  PRODUCT_ONLY: '\nPRODUCT-ONLY SHOT — MANDATORY: Show ONLY the product itself as a standalone still-life, centered on a clean pure white studio background (#FFFFFF). There must be NO person, NO model, NO mannequin, NO human, NO body parts, NO hands, feet, legs, arms or skin anywhere in the image. The product is NOT worn and NOT held by anyone. FORBIDDEN: person, model, human, mannequin, body, worn, lifestyle scene, environment.',
  ON_MODEL: '\nON-MODEL SHOT: the product is worn or used naturally by a professional human model, as appropriate for this product type. The product itself stays 100% identical to the product reference (Image 1).',
  GHOST: '\nGHOST / INVISIBLE FORM: the product is shown holding its natural worn 3D shape with NO visible person, hands or mannequin (invisible support). Pure white background.',
}

// İsimden → görselden kategori çöz. Manuel seçim varsa (auto değil) onu kullan.
async function resolveCategory(manual: string | undefined, name: string, productBase64: string): Promise<{ category: Category; source: string }> {
  const CATS: Category[] = ['GIYIM', 'AYAKKABI', 'CANTA', 'GENEL']
  if (manual && manual !== 'auto' && (CATS as string[]).includes(manual)) {
    return { category: manual as Category, source: 'manuel' }
  }
  const byName = guessCategoryFromName(name)
  if (byName) return { category: byName, source: 'isim' }
  // İsim belirsiz → görselden hafif sınıflandırma (hata olursa GENEL).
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

export async function processTrendyolSet(job: any) {
  const { jobId, userId, productName, creditCost, referenceImagesBase64 = [] } = job.data
  // Madde 4 — kullanıcı model referansı (opsiyonel). Verilirse model karesi (model:true) görünümünü/
  // pozunu BUNDAN alır (ürün yine kilitli). Kayıtlı koleksiyon modeli mantığıyla çelişmez: set akışında
  // kayıtlı model yok, referans verildiğinde kazanır. Model karesi çıktısı, plan içinde sonraki bir
  // model karesi (modelRef) olursa aynı modeli korumak için ona aktarılır — 6'lı planlarda tek model karesi var.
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
  const productBase64: string | undefined = referenceImagesBase64[0]

  if (!productBase64) {
    await markGeneration(jobId, { status: 'failed', errorMsg: 'Ürün görseli gerekli (set)' })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') await refundCredits(userId, creditCost, jobId)
    return
  }

  // Kategori tespiti (manuel > isim > görsel). Kare planı buna göre seçilir.
  const { category, source } = await resolveCategory(job.data.category, productName || '', productBase64)
  const plan = FRAME_PLANS[category]
  // Seçim NN pozisyon önekiyle eşleşir (auto tespitte UI planından farklı slug'lar olsa da doğru çalışır).
  const wantedNN: Set<string> | null = Array.isArray(job.data.selectedFrames) && job.data.selectedFrames.length
    ? new Set(job.data.selectedFrames.map((s: string) => String(s).slice(0, 2)))
    : null
  const frames = wantedNN ? plan.filter((f) => wantedNN.has(f.id.slice(0, 2))) : plan
  wlog(`Trendyol SET jobId: ${jobId} — kategori: ${category} (${source}) — ${frames.length} kare, ürün ref: VAR`)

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
      // SERT kare tipi kilidi — PRODUCT_ONLY karelerde insan yok, ON_MODEL'de model serbest, GHOST insansız form.
      const frameTypeClause = FRAME_TYPE_CLAUSE[frame.frameType]
      // SET CONSISTENCY (madde 1/3) — beyaz-zemin kareler tam blok; model/lifestyle yalnız renk-ışık dengesi.
      // Lifestyle stilinde ürün karelerinde de zemin serbest kalır (madde 2). Blok en sona eklenir → Gelişmiş mod metnini geçersiz kılar (madde 3).
      const isLifestyle = job.data.styleType === 'lifestyle'
      const whiteBgFrame = frame.frameType === 'PRODUCT_ONLY' || frame.frameType === 'GHOST'
      const setConsistencyClause = (whiteBgFrame && !isLifestyle) ? SET_CONSISTENCY_WHITE : SET_CONSISTENCY_COLOR
      const fullPrompt = `${basePrompt}${roleClause}${sceneClause}${frameTypeClause}${styleLine}${extraLine}\n${GROUNDING}\n${PRODUCT_LOCK}${setConsistencyClause}`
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
      // Model karesi çıktısını sonraki model karesi (modelRef) için sakla (aynı model).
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

  // Tahmini Vertex maliyeti (USD) — üretilen görsel sayısı × birim fiyat (kayıt alanı, akışı etkilemez).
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
  logActivity({ userId, action: Actions.GENERATE_COMPLETE, entity: 'generation', entityId: generation.id, details: { jobId, type: 'trendyol_set', outputCount: outputUrls.length } })
  createNotification({
    userId, type: NotifTypes.GENERATION_COMPLETE,
    title: 'Trendyol Setin Hazır! 📦', message: `${produced} kareli ürün setiniz oluşturuldu.`,
    data: { generationId: generation.id, outputUrls },
  })
  wlog(`${jobId} SET completed — ${produced}/${frames.length} kare`)
}
