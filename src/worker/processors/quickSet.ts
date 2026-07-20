import fs from 'fs'
import { prisma } from '@/lib/prisma'
import { generateProductPose } from '@/lib/nanoBanana'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import { estimateVertexUsd, PRIMARY_IMAGE_MODEL } from '@/lib/costs'
import {
  HUMAN_REALISM_SUFFIX_TR,
  HUMAN_REALISM_SUFFIX_EN,
  GLOBAL_NEGATIVE_PROMPT,
  NEGATIVE_REALISM,
  getCompositionRule,
} from '@/lib/prompts'
import sharp from 'sharp'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration, createDevGeneration } from '@/lib/devStore'
import { logActivity, Actions } from '@/lib/activity'
import { createNotification, NotifTypes } from '@/lib/notifications'
const LOG_FILE = '/tmp/worker.log'
function wlog(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}\n`
  try {
    process.stdout.write(line)
  }
  catch { }
  try {
    fs.appendFileSync(LOG_FILE, line)
  }
  catch { }
}
async function markGeneration(jobId: string, data: any) {
  try {
    await prisma.generation.update({ where: { jobId }, data })
  }
  catch (error) {
    if (isDatabaseUnavailable(error)) {
      await updateDevGeneration(jobId, (gen) => ({ ...gen, ...data }))
      return
    }
    throw error
  }
}
// Arka plan seçimi (madde 6). custom → kullanıcının kendi prompt'u kullanılır.
function backgroundClauseFor(bg: any): string {
  switch (bg) {
    case 'studio': return 'Background: neutral light-grey seamless studio backdrop with a soft gradient.'
    case 'home': return 'Background: a warm, tasteful home interior (living room / bedroom), realistic lifestyle setting.'
    case 'outdoor': return 'Background: a natural outdoor setting with soft daylight and shallow depth of field.'
    case 'custom': return ''
    case 'white':
    default: return 'Background: pure seamless white studio (#FFFFFF) with soft, even lighting.'
  }
}

export async function processQuickSet(job: any) {
  const { jobId, userId, productName, creditCost, referenceImagesBase64 = [] } = job.data
  // Madde 4 — rol-etiketli opsiyonel referanslar. Yoksa akış eskisiyle birebir aynı.
  const modelRefBase64: string | undefined = job.data.modelRefBase64 || undefined
  const sceneRefBase64: string | undefined = job.data.sceneRefBase64 || undefined
  const customPrompt = job.data.prompt
  const jobType = job.name
  const language = job.data.language ?? 'tr'
  const quality = job.data.quality ?? '1k'
  // Madde 15 — varyasyon: her alternatif farklı temperature ile üretilir (çeşitlilik). Verilmezse nanoBanana varsayılanı (0.4).
  const temperature: number | undefined = typeof job.data.temperature === 'number' ? job.data.temperature : undefined
  // Madde 22 — flat lay çekim tipi. PRODUCT_ONLY üstten kompozisyon (insan yok).
  const shotType: string = job.data.shotType || 'normal'
  const targetWidth = job.data.width && job.data.width > 0 ? job.data.width : 1024
  const targetHeight = job.data.height && job.data.height > 0 ? job.data.height : 1536
  const targetAspectRatio = job.data.aspectRatio ?? '9:16'
  const realismSuffix = language === 'tr' ? HUMAN_REALISM_SUFFIX_TR : HUMAN_REALISM_SUFFIX_EN
  const finalNegative = `${GLOBAL_NEGATIVE_PROMPT}, ${NEGATIVE_REALISM}` + ', altered logo, distorted brand text, misspelled text, gibberish lettering, changed product colour,' + ' different pattern, warped product shape, product cut out and pasted, floating product, missing shadow'
  // Taslak (madde 9): düşük çözünürlük + hızlı + ucuz önizleme.
  const isDraft = quality === 'draft'
  const jpegQuality = isDraft ? 82 : 95
  const outW = isDraft ? Math.max(256, Math.round(targetWidth * 0.5)) : targetWidth
  const outH = isDraft ? Math.max(256, Math.round(targetHeight * 0.5)) : targetHeight
  const bgClause = backgroundClauseFor(job.data.background)
  const PRODUCT_LOCK = 'PRODUCT INTEGRITY — MANDATORY, OVERRIDES ANY CONFLICTING INSTRUCTION: '
    + 'Reproduce the product from the reference image exactly. Its colour, logo, brand marks, '
    + 'printed or embroidered text, pattern, print placement, texture, material, stitching, hardware '
    + 'and overall shape MUST NOT be altered. Do not add, remove, translate, redraw or restyle any '
    + 'text or logo. Do not change proportions or invent details that are not in the reference.'
  const GROUNDING = 'LIGHTING AND SHADOW: Light direction, colour temperature and intensity must match the scene. '
    + 'Cast a soft, physically plausible contact shadow where the product meets the surface, plus subtle '
    + 'ambient occlusion. Ground the product in the scene with correct perspective and, where the surface is '
    + 'reflective, a faint reflection. The product must NOT look pasted, cut out, or floating.'
  const STYLE_PROMPTS: Record<string, string> = {
    marketplace: 'Product photography for an e-commerce marketplace listing. Clean seamless background, professional studio lighting from the upper left, sharp focus on product details, natural fabric texture, photorealistic commercial quality.',
    lifestyle: 'Lifestyle product photography. Natural setting with warm ambient light, realistic environment showing the product in use, editorial magazine quality, cinematic depth of field, photorealistic.',
    hero: 'Hero shot for a premium campaign. Dramatic lighting with strong contrast, luxurious high-end fashion editorial style, cinematic composition, rich colour grading, magazine cover quality, ultra photorealistic.',
    studio: 'Studio product photography. Neutral seamless backdrop, three-point lighting, sharp product focus, no distracting elements, catalog-ready, professional retouching quality, photorealistic materials and textures.',
  }
  const styleType = (job.data.styleType && STYLE_PROMPTS[job.data.styleType]) ? job.data.styleType : 'marketplace'
  const stylePrompt = STYLE_PROMPTS[styleType]
  const RATIOS: [string, number][] = [['1:1', 1], ['2:3', 2 / 3], ['3:2', 3 / 2], ['3:4', 3 / 4], ['4:3', 4 / 3], ['4:5', 4 / 5], ['5:4', 5 / 4], ['9:16', 9 / 16], ['16:9', 16 / 9], ['21:9', 21 / 9]]
  const wantedRatio = targetWidth / targetHeight
  const geminiAspect = RATIOS.reduce((best, cur) => Math.abs(cur[1] - wantedRatio) < Math.abs(best[1] - wantedRatio) ? cur : best)[0]
  const geminiImageSize = quality === '4k' ? '4K' : quality === '2k' ? '2K' : '1K'
  wlog(`Style: ${styleType} | aspect: ${geminiAspect} (target ${targetWidth}x${targetHeight}) | imageSize: ${geminiImageSize}`)
  wlog(`Job ID: ${jobId}`)
  wlog(`Type: ${jobType}`)
  try {
    await markGeneration(jobId, { status: 'processing' })
  }
  catch (error) {
    if (isDatabaseUnavailable(error)) {
      await createDevGeneration({
        userId,
        jobId,
        type: jobType,
        status: 'processing',
        creditCost,
        productName,
        prompt: customPrompt ?? null,
        negPrompt: null,
        quality: job.data.quality,
        inputUrls: [],
        outputUrls: [],
        mannequinId: null,
        errorMsg: null,
        parentGenerationId: null,
        previewPath: null,
        finalPath: null,
        model: null,
      })
    }
    else {
      throw error
    }
  }
  const hasRef = referenceImagesBase64.length > 0
  wlog(`Reference image: ${hasRef ? `YES (${referenceImagesBase64.length} images)` : 'NO'}`)
  // Madde 4 — rol lejantı. Görseller nanoBanana'ya SABİT sırayla eklenir: ürün → model → sahne.
  // Numaralandırma yalnızca VERİLEN roller üzerinden dinamik yapılır ki "Image N" göndermeleri hizalı kalsın.
  const roleLines: string[] = []
  let imgIdx = 0
  if (hasRef) {
    imgIdx++
    roleLines.push(`Image ${imgIdx} = THE PRODUCT. Reproduce it EXACTLY; it is locked (see PRODUCT INTEGRITY). This image is the single source of truth for the product.`)
  }
  if (modelRefBase64) {
    imgIdx++
    roleLines.push(`Image ${imgIdx} = MODEL reference. Use it ONLY for the model's appearance (face, hair, skin tone, body type) and pose. Do NOT take any garment, product, logo, text or background from it.`)
  }
  if (sceneRefBase64) {
    imgIdx++
    roleLines.push(`Image ${imgIdx} = SCENE reference. Use it ONLY for the environment, background, lighting, mood and composition. Do NOT take any product, garment or model identity from it — the product must stay exactly as the PRODUCT image.`)
  }
  const roleLegend = roleLines.length > 1
    ? `REFERENCE IMAGES — read each role strictly, do not mix roles:\n${roleLines.map((l) => `• ${l}`).join('\n')}`
    : ''
  if (modelRefBase64 || sceneRefBase64) {
    wlog(`Roles: product=${hasRef ? 'Y' : 'N'} model=${modelRefBase64 ? 'Y' : 'N'} scene=${sceneRefBase64 ? 'Y' : 'N'}`)
  }
  // Sahne referansı verilmişse ortamı O yönetir → sabit arka plan cümlesini bastır (çakışmayı önle).
  const effectiveBgClause = sceneRefBase64 ? '' : bgClause
  const compositionRule = getCompositionRule(targetWidth, targetHeight)
  // Madde 22 — flat lay: üstten (90°) düz kompozisyon, ürün-only, insan yok. Kare tipi kilidi (PRODUCT_ONLY) korunur.
  const flatLayClause = shotType === 'flatlay'
    ? '\nFLAT LAY — MANDATORY: top-down 90-degree overhead flat-lay composition; the product laid flat and neatly arranged on the surface, photographed straight from directly above. PRODUCT-ONLY still life — NO person, NO model, NO mannequin, NO hands, feet, legs or any body parts. Even soft overhead studio lighting with consistent, minimal shadows.'
    : ''
  // The web app bakes an aspect-ratio phrase into the prompt (e.g. "9:16 dikey oran") that can
  // disagree with the ratio we actually request from Gemini. Realign it with geminiAspect so the
  // model is not given two conflicting targets.
  const alignAspect = (t: any) => typeof t === 'string' ? t.replace(/\b\d{1,2}:\d{1,2}\b/g, geminiAspect) : t
  const alignedCustomPrompt = alignAspect(customPrompt)
  if (customPrompt && alignedCustomPrompt !== customPrompt) {
    wlog(`Prompt aspect realigned to ${geminiAspect}`)
  }
  const basePrompt = alignedCustomPrompt
    ? `${alignedCustomPrompt}\n` +
      (hasRef ? `Keep the exact product from the reference image: identical color, pattern, fabric, design and all details.\n` : '')
    : `Professional e-commerce product photography of ${productName}.\n` +
      (hasRef ? `Keep this exact product identical: same color, pattern, fabric, design, details.\n` : '') +
      `Pure white studio background, soft lighting.`
  const finalPrompt = `${basePrompt}
${roleLegend}
${stylePrompt}
${effectiveBgClause}
${GROUNDING}
Composition: ${compositionRule}${flatLayClause}
Ultra sharp, high quality, no noise, no blur, no distortion.
Product must be fully visible with no cropping.
${realismSuffix}
${hasRef ? PRODUCT_LOCK : ''}
Avoid: ${finalNegative}`
  wlog(`Prompt: ${finalPrompt}`)
  let outputBuf: Buffer | null = null
  try {
    if (hasRef && referenceImagesBase64[0]) {
      outputBuf = await generateProductPose({
        productImageBase64: referenceImagesBase64[0],
        modelRefBase64,
        sceneRefBase64,
        posePrompt: finalPrompt,
        aspectRatio: geminiAspect,
        imageSize: geminiImageSize,
        temperature,
      })
    }
    else {
      // Ürün görseli yoksa model/sahne referansları da anlamsızdır (koruyacak ürün yok) — yine de
      // sahne referansı verildiyse ortam için geçir; model referansı tek başına ürünsüz kullanılmaz.
      outputBuf = await generateProductPose({
        sceneRefBase64,
        posePrompt: finalPrompt,
        aspectRatio: geminiAspect,
        imageSize: geminiImageSize,
        temperature,
      })
    }
  }
  catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    wlog(`Generation failed: ${msg}`)
    await markGeneration(jobId, { status: 'failed', errorMsg: msg })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    return
  }
  if (!outputBuf) {
    await markGeneration(jobId, { status: 'failed', errorMsg: 'Görsel üretimi başarısız' })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    wlog(`${jobId} failed — no image produced`)
    return
  }
  try {
    const renderJpeg = (jpegOpts: any) => sharp(outputBuf!)
      .resize(outW, outH, { fit: 'cover', position: 'centre', withoutEnlargement: false, kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8 })
      .jpeg(jpegOpts)
      .toBuffer()
    let jpegMode = 'mozjpeg'
    let rendered
    try {
      rendered = await renderJpeg({ quality: jpegQuality, chromaSubsampling: '4:4:4', mozjpeg: true })
    }
    catch (mozErr) {
      // Some libvips builds ship without mozjpeg. Retry with plain libjpeg rather than
      // letting the outer catch fall back to the unresized source buffer.
      jpegMode = 'baseline'
      wlog(`mozjpeg unavailable (${mozErr instanceof Error ? mozErr.message : String(mozErr)}) — retrying without it`)
      rendered = await renderJpeg({ quality: jpegQuality, chromaSubsampling: '4:4:4' })
    }
    outputBuf = rendered
    wlog(`Resized to ${outW}x${outH}${isDraft ? ' (DRAFT)' : ''} (jpeg quality: ${jpegQuality}, chroma: 4:4:4, sharpen: 0.8, mode: ${jpegMode}, size: ${Math.round(outputBuf.length / 1024)} KB)`)
  }
  catch (err) {
    wlog(`Sharp resize failed (using original): ${err instanceof Error ? err.message : String(err)}`)
  }
  const storagePath = `${userId}/${jobId}/pose-1.jpg`
  try {
    await getStorage().uploadFinal(storagePath, outputBuf)
  }
  catch (err) {
    const msg = `Storage upload failed: ${err instanceof Error ? err.message : String(err)}`
    wlog(msg)
    await markGeneration(jobId, { status: 'failed', errorMsg: msg })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    return
  }
  const outputUrls = [storagePath]
  // Tahmini Vertex maliyeti (USD) — kayıt alanı, üretim akışını etkilemez.
  const costEstimate = estimateVertexUsd(PRIMARY_IMAGE_MODEL, job.data.quality, outputUrls.length)
  const generation = await (async () => {
    try {
      return await prisma.generation.update({
        where: { jobId },
        data: { status: 'completed', outputUrls, completedAt: new Date(), costEstimate },
      })
    }
    catch (error) {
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
    userId,
    action: Actions.GENERATE_COMPLETE,
    entity: 'generation',
    entityId: generation.id,
    details: { jobId, type: jobType, outputCount: outputUrls.length },
  })
  createNotification({
    userId,
    type: NotifTypes.GENERATION_COMPLETE,
    title: 'Görsel Hazır! ✨',
    message: `Ürün görseliniz başarıyla oluşturuldu. Hemen indirmek için tıklayın.`,
    data: { generationId: generation.id, outputUrls },
  })
  wlog(`${jobId} completed — image stored at: ${storagePath}`)
}
