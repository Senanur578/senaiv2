import fs from 'fs'
import { GoogleAuth } from 'google-auth-library'

const PROJECT = process.env.GOOGLE_PROJECT_ID ?? 'pixmarj'
const LOCATION = process.env.GOOGLE_LOCATION ?? 'us-central1'
const LOG_FILE = '/tmp/worker.log'

const MODELS = [
  { name: 'Nano Banana Pro', id: 'gemini-3-pro-image', location: 'global' },
  { name: 'Nano Banana', id: 'gemini-2.5-flash-image', location: LOCATION },
]

function modelEndpoint(modelId: string, location?: string): string {
  const loc = location || LOCATION
  const host = loc === 'global' ? 'aiplatform.googleapis.com' : `${loc}-aiplatform.googleapis.com`
  return `https://${host}/v1/projects/${PROJECT}/locations/${loc}/publishers/google/models/${modelId}:generateContent`
}

export function wlog(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}\n`
  try { process.stdout.write(line) } catch {}
  try { fs.appendFileSync(LOG_FILE, line) } catch {}
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface NanoBananaParams {
  prompt: string
  productImageBase64?: string
  // Çoklu ürün referansı (1-4): aynı ürünün farklı açıları. Verilirse productImageBase64
  // yerine BU dizi sırayla eklenir (Image 1..N). Prompt derleyicisi aynı sırayı varsayar.
  productImagesBase64?: string[]
  mannequinImageBase64?: string
  // Madde 4 — rol-etiketli çoklu referans. Sırayla eklenir (ürün, manken, model, sahne).
  // Prompt bunları sıra numarasıyla (Image 1/2/3...) tarif ettiği için ekleme sırası SABİT olmalı.
  modelRefBase64?: string
  sceneRefBase64?: string
  aspectRatio?: string
  imageSize?: string
  // Düşük değer = referansa daha sadık (ürün korumada tercih edilir). Varsayılan 0.4.
  temperature?: number
}

export async function generateWithNanaBanana(
  params: NanoBananaParams,
): Promise<{ buffer: Buffer; modelName: string }> {
  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })
  const token = await auth.getAccessToken()
  if (!token) throw new Error('Failed to obtain ADC access token')

  const parts: unknown[] = []
  const productImages = params.productImagesBase64?.length
    ? params.productImagesBase64
    : params.productImageBase64 ? [params.productImageBase64] : []
  for (const img of productImages) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: img } })
  }
  if (params.mannequinImageBase64) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: params.mannequinImageBase64 } })
  }
  // Sıra: ürün → manken → model → sahne (yalnızca verilenler). Prompt'taki "Image N" göndermeleri
  // bu sırayla hizalanır. Boş roller atlanır, dolayısıyla numaralandırma prompt tarafında dinamik yapılır.
  if (params.modelRefBase64) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: params.modelRefBase64 } })
  }
  if (params.sceneRefBase64) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: params.sceneRefBase64 } })
  }
  parts.push({ text: params.prompt })

  const ALLOWED_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9']
  const ALLOWED_SIZES = ['1K', '2K', '4K']
  const imageConfig: { aspectRatio?: string; imageSize?: string } = {}
  if (params.aspectRatio && ALLOWED_RATIOS.includes(params.aspectRatio)) {
    imageConfig.aspectRatio = params.aspectRatio
  }
  if (params.imageSize && ALLOWED_SIZES.includes(params.imageSize)) {
    imageConfig.imageSize = params.imageSize
  }

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      responseModalities: ['IMAGE'],
      temperature: typeof params.temperature === 'number' ? params.temperature : 0.4,
      ...(Object.keys(imageConfig).length ? { imageConfig } : {}),
    },
  }

  wlog(`imageConfig: ${JSON.stringify(imageConfig)}`)

  for (let modelIdx = 0; modelIdx < MODELS.length; modelIdx++) {
    const model = MODELS[modelIdx]!
    const endpoint = modelEndpoint(model.id, model.location)
    wlog(`Model: ${model.name} (${model.id})`)

    let lastError: Error | null = null

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })

        const isFallbackError = res.status === 429 || res.status === 403 || res.status === 404
        if (isFallbackError) {
          const text = await res.text()
          const err = new Error(`${model.name} ${res.status}: ${text.slice(0, 200)}`)
          ;(err as Error & { status?: number }).status = res.status
          wlog(`API Response: error (status ${res.status}) — falling back to next model`)
          throw err
        }
        if (res.status >= 500) {
          const err = new Error(`${model.name} ${res.status}`)
          ;(err as Error & { status?: number }).status = res.status
          throw err
        }
        if (!res.ok) {
          const text = await res.text()
          throw new Error(`${model.name} ${res.status}: ${text.slice(0, 200)}`)
        }

        const data = await res.json() as {
          candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[]
        }
        const allParts = data.candidates?.[0]?.content?.parts ?? []
        const b64 = allParts.find((p) => p.inlineData?.data)?.inlineData?.data
        if (!b64) throw new Error(`${model.name} returned no image data`)

        wlog(`API Response: success`)
        const buffer = Buffer.from(b64, 'base64')
        wlog(`Generated image: YES (size: ${Math.round(buffer.length / 1024)} KB)`)
        return { buffer, modelName: model.name }
      } catch (err) {
        const error = err as Error & { status?: number }
        lastError = error
        const isFallbackTrigger =
          error.status === 429 || error.status === 403 || error.status === 404
        if (isFallbackTrigger) break
        const isLast = attempt === 3
        const isRetryable =
          (error.status !== undefined && error.status >= 500) ||
          /network|timeout|fetch failed|ECONNRESET/i.test(error.message)
        if (isLast || !isRetryable) break
        const delay = [1000, 2500, 5000][attempt] ?? 5000
        wlog(`${model.name} attempt ${attempt + 1} failed. Retrying in ${delay}ms...`)
        await sleep(delay)
      }
    }

    if (modelIdx < MODELS.length - 1) {
      wlog(`${model.name} failed (${lastError?.message ?? 'unknown'}), trying next model...`)
    }
  }

  wlog(`API Response: error — all models exhausted`)
  throw new Error('All models failed in generateWithNanaBanana')
}

export async function generateMannequinPose(params: {
  productImageBase64: string
  mannequinImageBase64?: string
  poseDescription: string
  productLabel?: string
  mannequinPrompt: string
  backgroundClause: string
  realismSuffix?: string
  aspectRatio?: string
  imageSize?: string
}): Promise<Buffer> {
  const { productImageBase64, mannequinImageBase64, poseDescription, mannequinPrompt, backgroundClause, realismSuffix } = params
  const promptAspect = params.aspectRatio || '9:16'
  const prompt =
    `Put the exact garment from the reference image on the model.\n` +
    `Product fidelity is critical: same color, pattern, fabric, buttons, collar, all details identical.\n` +
    `Model: ${mannequinPrompt}\n` +
    `Pose: ${poseDescription}\n` +
    `Background: ${backgroundClause}\n` +
    `Professional fashion photography, ${promptAspect} ratio, 8k quality.` +
    (realismSuffix ? `\n${realismSuffix}` : '')

  try {
    const { buffer } = await generateWithNanaBanana({
      prompt,
      productImageBase64,
      mannequinImageBase64,
      aspectRatio: params.aspectRatio || '9:16',
      imageSize: params.imageSize,
    })
    return buffer
  } catch (err) {
    wlog(`generateMannequinPose failed: ${(err as Error).message}`)
    throw err
  }
}

export async function generateProductPose(params: {
  productImageBase64?: string
  // Çoklu ürün referansı (aynı ürün, farklı açılar) — verilirse tekil alanın yerine geçer.
  productImagesBase64?: string[]
  // Madde 4 — opsiyonel rol referansları. Verilmezse davranış eskisiyle birebir aynı (tek görsel).
  modelRefBase64?: string
  sceneRefBase64?: string
  posePrompt: string
  aspectRatio?: string
  imageSize?: string
  temperature?: number
}): Promise<Buffer> {
  try {
    const { buffer } = await generateWithNanaBanana({
      prompt: params.posePrompt,
      productImageBase64: params.productImageBase64,
      productImagesBase64: params.productImagesBase64,
      modelRefBase64: params.modelRefBase64,
      sceneRefBase64: params.sceneRefBase64,
      aspectRatio: params.aspectRatio || '9:16',
      imageSize: params.imageSize,
      temperature: params.temperature,
    })
    return buffer
  } catch (err) {
    wlog(`generateProductPose failed: ${(err as Error).message}`)
    throw err
  }
}
