import { GoogleAuth } from 'google-auth-library'
import type { Category } from './framePlans'

// Server-only: ürün görselinden kategori tespiti (isim belirsizse fallback). Hafif, hata toleranslı.
const PROJECT = process.env.GOOGLE_PROJECT_ID ?? 'pixmarj'
const LOCATION = process.env.GOOGLE_LOCATION ?? 'us-central1'
const MODEL = 'gemini-2.5-flash'

const VALID: Category[] = ['GIYIM', 'AYAKKABI', 'CANTA', 'GENEL']

export async function classifyCategoryVision(
  productImageBase64: string,
  name?: string,
): Promise<Category> {
  try {
    const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })
    const token = await auth.getAccessToken()
    if (!token) return 'GENEL'
    const endpoint = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/${LOCATION}/publishers/google/models/${MODEL}:generateContent`
    const prompt =
      `Classify this e-commerce product into EXACTLY ONE category. ` +
      `Product name: "${name ?? ''}". ` +
      `Categories: GIYIM (clothing/apparel), AYAKKABI (footwear/shoes), CANTA (bags/wallets/accessories), GENEL (anything else). ` +
      `Answer with ONLY the single category word, uppercase, nothing else.`
    const body = {
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: productImageBase64 } },
            { text: prompt },
          ],
        },
      ],
      generationConfig: { temperature: 0, maxOutputTokens: 8 },
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return 'GENEL'
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').toUpperCase()
    const found = VALID.find((c) => text.includes(c))
    return found ?? 'GENEL'
  } catch {
    return 'GENEL'
  }
}
