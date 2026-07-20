import fs from 'fs'
import { prisma } from '@/lib/prisma'
import { generateProductPose } from '@/lib/nanoBanana'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import { estimateVertexUsd, PRIMARY_IMAGE_MODEL } from '@/lib/costs'
import {
  HUMAN_REALISM_SUFFIX_TR,
  HUMAN_REALISM_SUFFIX_EN,
  getCompositionRule,
  GLOBAL_NEGATIVE_PROMPT,
  NEGATIVE_REALISM,
} from '@/lib/prompts'
import sharp from 'sharp'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration } from '@/lib/devStore'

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

export async function processQuickSetRevision(job: any) {
  const { jobId, userId, productName, revisionPrompt, sourceStoragePath, creditCost, } = job.data
  const language = job.data.language ?? 'tr'
  const targetWidth = job.data.width && job.data.width > 0 ? job.data.width : 1024
  const targetHeight = job.data.height && job.data.height > 0 ? job.data.height : 1536
  const targetAspectRatio = job.data.aspectRatio ?? '9:16'
  const jpegQuality = 90
  wlog(`Revision job ID: ${jobId}`)
  wlog(`Source storage path: ${sourceStoragePath}`)
  try {
    await markGeneration(jobId, { status: 'processing' })
  }
  catch {
    // Swallow devStore init errors
  }
  let sourceBase64
  try {
    const buf = await getStorage().downloadObject(sourceStoragePath)
    sourceBase64 = buf.toString('base64')
  }
  catch (err) {
    const msg = `Kaynak görsel okunamadı: ${err instanceof Error ? err.message : String(err)}`
    wlog(msg)
    await markGeneration(jobId, { status: 'failed', errorMsg: msg })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    return
  }
  const realismSuffix = language === 'tr' ? HUMAN_REALISM_SUFFIX_TR : HUMAN_REALISM_SUFFIX_EN
  const RATIOS: [string, number][] = [['1:1', 1], ['2:3', 2 / 3], ['3:2', 3 / 2], ['3:4', 3 / 4], ['4:3', 4 / 3], ['4:5', 4 / 5], ['5:4', 5 / 4], ['9:16', 9 / 16], ['16:9', 16 / 9], ['21:9', 21 / 9]]
  const wantedRatio = targetWidth / targetHeight
  const geminiAspect = RATIOS.reduce((best, cur) => Math.abs(cur[1] - wantedRatio) < Math.abs(best[1] - wantedRatio) ? cur : best)[0]
  const quality = job.data.quality ?? '1k'
  const geminiImageSize = quality === '4k' ? '4K' : quality === '2k' ? '2K' : '1K'
  const PRODUCT_LOCK = 'PRODUCT INTEGRITY — MANDATORY, OVERRIDES ANY CONFLICTING INSTRUCTION: '
    + 'Reproduce the product from the reference image exactly. Its colour, logo, brand marks, '
    + 'printed or embroidered text, pattern, print placement, texture, material, stitching, hardware '
    + 'and overall shape MUST NOT be altered. Do not add, remove, translate, redraw or restyle any '
    + 'text or logo. Do not change proportions or invent details that are not in the reference.'
  const GROUNDING = 'LIGHTING AND SHADOW: Light direction, colour temperature and intensity must match the scene. '
    + 'Cast a soft, physically plausible contact shadow where the product meets the surface, plus subtle '
    + 'ambient occlusion. Ground the product in the scene with correct perspective and, where the surface is '
    + 'reflective, a faint reflection. The product must NOT look pasted, cut out, or floating.'
  wlog(`Revision — aspect: ${geminiAspect} (target ${targetWidth}x${targetHeight}) | imageSize: ${geminiImageSize}`)
  const compositionRule = getCompositionRule(targetWidth, targetHeight)
  const finalPrompt = `Edit this reference image.\n` +
    `Apply the following revision: ${revisionPrompt}\n` +
    `Product: ${productName} — keep the product identical, same color, pattern, fabric, design.\n` +
    `Keep the same model identity and face if visible in reference.\n` +
    `Composition: ${compositionRule}\n` +
    `Output dimensions: ${targetWidth}x${targetHeight} pixels.\n` +
    `Professional e-commerce photography, clean background, soft studio lighting.\n` +
    `Ultra sharp, high quality, no noise, no blur, no distortion.\n` +
    `Product must be fully visible with no cropping.\n` +
    realismSuffix
  const finalNegative = `${GLOBAL_NEGATIVE_PROMPT}, ${NEGATIVE_REALISM}`
  wlog(`Revision prompt: ${finalPrompt.slice(0, 200)}...`)
  let outputBuf: Buffer | null = null
  try {
    outputBuf = await generateProductPose({
      productImageBase64: sourceBase64,
      posePrompt: `${finalPrompt}\n${GROUNDING}\n${PRODUCT_LOCK}`,
      aspectRatio: geminiAspect,
      imageSize: geminiImageSize,
    })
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
    outputBuf = await sharp(outputBuf)
      .resize(targetWidth, targetHeight, { fit: 'cover', position: 'centre', withoutEnlargement: false })
      .jpeg({ quality: jpegQuality })
      .toBuffer()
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
  // Tahmini Vertex maliyeti (USD) — tek revizyon karesi (kayıt alanı, akışı etkilemez).
  const costEstimate = estimateVertexUsd(PRIMARY_IMAGE_MODEL, job.data.quality, 1)
  const generation = await (async () => {
    try {
      return await prisma.generation.update({
        where: { jobId },
        data: { status: 'completed', outputUrls: [storagePath], completedAt: new Date(), costEstimate },
      })
    }
    catch (error) {
      if (isDatabaseUnavailable(error)) {
        return updateDevGeneration(jobId, (current) => ({ ...current, status: 'completed', outputUrls: [storagePath], completedAt: new Date(), costEstimate }))
      }
      throw error
    }
  })()
  if (process.env.SKIP_CREDIT_CHECK !== 'true') {
    await confirmUsage(userId, creditCost, generation.id)
  }
  wlog(`${jobId} completed — revision stored at: ${storagePath}`)
}
