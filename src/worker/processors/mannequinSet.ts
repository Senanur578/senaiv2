import fs from 'fs'
import { prisma } from '@/lib/prisma'
import { generateMannequinPose } from '@/lib/nanoBanana'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import { estimateVertexUsd, PRIMARY_IMAGE_MODEL } from '@/lib/costs'
import { MANNEQUIN_SET_POSES } from '@/lib/prompts'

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

function stripDataUriPrefix(dataUri: string | null | undefined): string | null {
  if (!dataUri)
    return null
  const match = dataUri.match(/^data:[^;]+;base64,(.+)$/)
  return match ? match[1] : dataUri
}

export async function processMannequinSet(job: any) {
  const { jobId, userId, productName, mannequinId, creditCost, referenceImagesBase64 = [] } = job.data
  wlog(`Job ID: ${jobId}`)
  wlog(`Type: mannequin_set`)
  await prisma.generation.update({
    where: { jobId },
    data: { status: 'processing' },
  })
  const mannequin = await prisma.mannequin.findUnique({ where: { id: mannequinId } })
  if (!mannequin) {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'failed', errorMsg: 'Manken bulunamadı' },
    })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    return
  }
  const productBase64 = referenceImagesBase64.length > 0 ? referenceImagesBase64[0] : null
  const mannequinPersonBase64 = stripDataUriPrefix(mannequin.referencePhotoUrl)
  wlog(`Reference image: ${productBase64 ? `YES (base64 length: ${productBase64.length})` : 'NO'}`)
  wlog(`Mannequin ref: ${mannequinPersonBase64 ? `YES (base64 length: ${mannequinPersonBase64.length})` : 'NO'}`)
  wlog(`Background ref: NO`)
  if (!productBase64) {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'failed', errorMsg: 'Ürün görseli bulunamadı' },
    })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    wlog(`${jobId} failed — no product reference image`)
    return
  }
  const backgroundClause = 'pure white studio'
  const results = await Promise.allSettled(MANNEQUIN_SET_POSES.map((pose, idx) => {
    const prompt = pose.build(mannequin.prompt, backgroundClause)
    wlog(`Pose ${idx + 1}/${MANNEQUIN_SET_POSES.length}: ${pose.name}`)
    wlog(`Prompt: ${prompt}`)
    return generateMannequinPose({
      productImageBase64: productBase64,
      mannequinImageBase64: mannequinPersonBase64 ?? undefined,
      poseDescription: pose.poseDesc,
      productLabel: productName,
      mannequinPrompt: mannequin.prompt,
      backgroundClause,
    }).then((buf) => [buf])
  }))
  const outputUrls: string[] = []
  for (let i = 0; i < results.length; i++) {
    const result = results[i]
    if (result.status === 'fulfilled' && result.value.length > 0) {
      const storagePath = `${userId}/${jobId}/pose-${i + 1}.jpg`
      try {
        await getStorage().uploadFinal(storagePath, result.value[0])
        outputUrls.push(storagePath)
      }
      catch (uploadErr: any) {
        wlog(`Pose ${i + 1} upload failed: ${uploadErr.message}`)
      }
    }
    else if (result.status === 'rejected') {
      wlog(`Pose ${i + 1} failed: ${result.reason?.message}`)
    }
  }
  if (outputUrls.length === 0) {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'failed', errorMsg: 'Tüm görsel üretimleri başarısız' },
    })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    wlog(`${jobId} failed — all poses failed`)
    return
  }
  // Tahmini Vertex maliyeti (USD) — kayıt alanı, üretim akışını etkilemez.
  const costEstimate = estimateVertexUsd(PRIMARY_IMAGE_MODEL, job.data.quality, outputUrls.length)
  const generation = await prisma.generation.update({
    where: { jobId },
    data: { status: 'completed', outputUrls, completedAt: new Date(), costEstimate },
  })
  if (process.env.SKIP_CREDIT_CHECK !== 'true') {
    await confirmUsage(userId, creditCost, generation.id)
  }
  wlog(`${jobId} completed — ${outputUrls.length} images`)
}
