import fs from 'fs'
import { prisma } from '@/lib/prisma'
import { generateMannequinPose } from '@/lib/nanoBanana'
import { getStorage } from '@/lib/storage'
import { refundCredits, confirmUsage } from '@/lib/credits'
import { estimateVertexUsd, PRIMARY_IMAGE_MODEL } from '@/lib/costs'
import { isDatabaseUnavailable } from '@/lib/database'
import { updateDevGeneration, createDevGeneration } from '@/lib/devStore'
import { HUMAN_REALISM_SUFFIX_TR, HUMAN_REALISM_SUFFIX_EN } from '@/lib/prompts'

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

const POSE_NAMES: Record<string, string> = {
  front: 'Ön - Tam Boy Dik Duruş',
  back: 'Arka - Ürün Arkası',
  right: 'Yürüyüş - Sağdan',
  left: 'Yürüyüş - Soldan',
  angle45right: 'Detay - Üst',
  angle45left: 'Detay - Alt',
}

const DEFAULT_POSE_DATA: Record<string, string> = {
  front: 'model standing straight facing camera, full body, product clearly visible from front',
  back: 'model facing away from camera, back of the product clearly visible, hair pulled to side',
  right: 'model walking pose turned slightly to show right side of product, dynamic fashion pose',
  left: 'model walking pose turned slightly to show left side of product, dynamic fashion pose',
  angle45right: 'close-up shot of upper body, product detail visible, fabric texture clear',
  angle45left: 'close-up shot of lower body and waist area, product bottom detail visible',
}

async function analyzeProduct(base64: string): Promise<{ description: string; subjectDescription: string }> {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey)
    return { description: '', subjectDescription: '' }
  try {
    const prompt = 'Analyze this clothing product image in extreme detail. Return ONLY valid JSON:\n' +
      '{"type":"blazer/dress/shirt/pants/etc","color":"exact color with shade","pattern":"solid/striped/checked/plaid/etc",' +
      '"fabric":"wool/cotton/silk/etc","details":{"collar":"stand-up/notched/shawl/etc","buttons":"number color position",' +
      '"pockets":"number and type","length":"cropped/regular/long","sleeves":"long/short/3-4","fit":"slim/regular/oversized"},' +
      '"distinguishingFeatures":["unique detail 1","unique detail 2"]}'
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ inlineData: { mimeType: 'image/jpeg', data: base64 } }, { text: prompt }] }],
      }),
    })
    if (!res.ok)
      return { description: '', subjectDescription: '' }
    const data = await res.json() as any
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const match = text.match(/\{[\s\S]*\}/)
    if (!match)
      return { description: '', subjectDescription: '' }
    const p = JSON.parse(match[0])
    const details = [
      p.details.collar && `${p.details.collar} collar`,
      p.details.buttons && `${p.details.buttons}`,
      p.details.pockets && `${p.details.pockets}`,
      p.details.length && `${p.details.length} length`,
      p.details.sleeves && `${p.details.sleeves} sleeves`,
      p.details.fit && `${p.details.fit} fit`,
      ...(p.distinguishingFeatures ?? []),
    ].filter(Boolean).join(', ')
    const description = `${p.color} ${p.pattern !== 'solid' ? p.pattern + ' ' : ''}${p.fabric ? p.fabric + ' ' : ''}${p.type}${details ? ', ' + details : ''}`
    const subjectDescription = `${p.color} ${p.type} with ${details || 'exact design as shown'}`
    return { description, subjectDescription }
  }
  catch {
    return { description: '', subjectDescription: '' }
  }
}

export async function processMannequin(job: any) {
  const { jobId, userId, productName, quality, mannequinPrompt, poseData, selectedPoses, productImageBase64, backgroundImageBase64, mannequinReferenceImageBase64, hasBackground, creditCost, } = job.data
  const language = job.data.language ?? 'tr'
  const realismSuffix = language === 'tr' ? HUMAN_REALISM_SUFFIX_TR : HUMAN_REALISM_SUFFIX_EN
  wlog(`Job ID: ${jobId}`)
  wlog(`Type: mannequin`)
  try {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'processing' },
    })
  }
  catch (error) {
    if (isDatabaseUnavailable(error)) {
      try {
        await updateDevGeneration(jobId, (gen) => ({ ...gen, status: 'processing' }))
      }
      catch {
        await createDevGeneration({
          userId,
          jobId,
          type: 'mannequin',
          status: 'processing',
          creditCost,
          productName,
          prompt: mannequinPrompt,
          negPrompt: null,
          quality,
          inputUrls: [],
          outputUrls: [],
          mannequinId: job.data.mannequinId,
          errorMsg: null,
          parentGenerationId: null,
          previewPath: null,
          finalPath: null,
          model: null,
        })
      }
    }
    else {
      throw error
    }
  }
  if (!productImageBase64) {
    await prisma.generation.update({
      where: { jobId },
      data: { status: 'failed', errorMsg: 'Ürün görseli bulunamadı' },
    }).catch(async (e) => {
      if (isDatabaseUnavailable(e)) {
        await updateDevGeneration(jobId, (gen) => ({ ...gen, status: 'failed', errorMsg: 'Ürün görseli bulunamadı' })).catch(() => { })
      }
    })
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    wlog(`${jobId} failed — productImageBase64 missing`)
    return
  }
  wlog(`Reference image: YES (base64 length: ${productImageBase64.length})`)
  wlog(`Mannequin ref: ${mannequinReferenceImageBase64 ? `YES (base64 length: ${mannequinReferenceImageBase64.length})` : 'NO'}`)
  wlog(`Background ref: ${backgroundImageBase64 ? 'YES' : 'NO'}`)
  const { description: productDescription } = await analyzeProduct(productImageBase64)
  const productLabel = productDescription || productName
  const activePoseData = { ...DEFAULT_POSE_DATA, ...(poseData ?? {}) }
  const results = await Promise.allSettled(selectedPoses.map((poseId: string, idx: number) => {
    const poseDescription = activePoseData[poseId] ?? DEFAULT_POSE_DATA[poseId] ?? poseId
    const backgroundClause = hasBackground && backgroundImageBase64
      ? 'studio background as shown in the scene'
      : 'pure white studio background'
    wlog(`Pose ${idx + 1}/${selectedPoses.length}: ${poseId} — "${productLabel}"`)
    return generateMannequinPose({
      productImageBase64,
      mannequinImageBase64: mannequinReferenceImageBase64 ?? undefined,
      poseDescription,
      productLabel,
      mannequinPrompt,
      backgroundClause,
      realismSuffix,
    }).then((buf) => [buf])
  }))
  const outputUrls: string[] = []
  const outputPoseNames: string[] = []
  for (let i = 0; i < results.length; i++) {
    const result = results[i]
    const poseId = selectedPoses[i]
    if (result.status === 'fulfilled' && result.value.length > 0) {
      const storagePath = `${userId}/${jobId}/pose-${i + 1}.jpg`
      try {
        await getStorage().uploadFinal(storagePath, result.value[0])
        outputUrls.push(storagePath)
        outputPoseNames.push(POSE_NAMES[poseId] ?? poseId)
      }
      catch (uploadErr) {
        wlog(`Pose ${i + 1} upload failed: ${(uploadErr as any).message}`)
      }
    }
    else if (result.status === 'rejected') {
      wlog(`Pose ${i + 1} failed: ${result.reason?.message}`)
    }
    await job.updateProgress(Math.round(((i + 1) / results.length) * 100))
  }
  if (outputUrls.length === 0) {
    try {
      await prisma.generation.update({
        where: { jobId },
        data: { status: 'failed', errorMsg: 'Tüm görsel üretimleri başarısız' },
      })
    }
    catch (error) {
      if (isDatabaseUnavailable(error)) {
        await updateDevGeneration(jobId, (gen) => ({ ...gen, status: 'failed', errorMsg: 'Tüm görsel üretimleri başarısız' })).catch(() => { })
      }
    }
    if (process.env.SKIP_CREDIT_CHECK !== 'true') {
      await refundCredits(userId, creditCost, jobId)
    }
    wlog(`${jobId} failed — all poses failed`)
    return
  }
  // Tahmini Vertex maliyeti (USD) — kayıt alanı, üretim akışını etkilemez.
  const costEstimate = estimateVertexUsd(PRIMARY_IMAGE_MODEL, quality, outputUrls.length)
  const generation = await (async () => {
    try {
      return await prisma.generation.update({
        where: { jobId },
        data: { status: 'completed', outputUrls, completedAt: new Date(), costEstimate },
      })
    }
    catch (error) {
      if (isDatabaseUnavailable(error)) {
        return updateDevGeneration(jobId, (gen) => ({ ...gen, status: 'completed', outputUrls, completedAt: new Date(), costEstimate }))
      }
      throw error
    }
  })()
  if (process.env.SKIP_CREDIT_CHECK !== 'true') {
    await confirmUsage(userId, creditCost, generation.id)
  }
  wlog(`${jobId} completed — ${outputUrls.length} images`)
  return { imageUrls: outputUrls, poseNames: outputPoseNames }
}
