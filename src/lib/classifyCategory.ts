import { GoogleAuth } from 'google-auth-library'
import { ALL_CATEGORIES, type Category } from './framePlans'

// Server-only: ürün görselinden kategori tespiti (isim belirsizse fallback). Hafif, hata toleranslı.
const PROJECT = process.env.GOOGLE_PROJECT_ID ?? 'pixmarj'
const LOCATION = process.env.GOOGLE_LOCATION ?? 'us-central1'
const MODEL = 'gemini-2.5-flash'

// Sınıflandırıcıya verilen kategori tarifleri (9 kategori — kare planlarıyla birebir).
const CATEGORY_HINTS: Record<Category, string> = {
  GIYIM: 'outerwear and apparel worn on the body (dress, shirt, trousers, jacket, knitwear, swimwear)',
  IC_GIYIM: 'intimates and sleepwear (bra, briefs, lingerie, pyjamas, nightgown, thermal underwear)',
  AYAKKABI: 'footwear (shoes, boots, sandals, slippers, sneakers, heels)',
  CANTA: 'bags and luggage (handbag, backpack, wallet, clutch, suitcase)',
  TAKI: 'jewellery and worn accessories (necklace, earring, ring, bracelet, watch, belt, scarf, hat, sunglasses)',
  KOZMETIK: 'cosmetics and personal care products in packaging (lipstick, cream, serum, perfume, shampoo, makeup)',
  EV_TEKSTILI: 'home textiles and decor (bed linen, curtain, rug, towel, cushion, blanket)',
  MOBILYA: 'furniture (sofa, table, chair, cabinet, bed, shelf)',
  GENEL: 'anything that does not fit the categories above',
}

export async function classifyCategoryVision(
  productImageBase64: string,
  name?: string,
): Promise<Category> {
  try {
    const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })
    const token = await auth.getAccessToken()
    if (!token) return 'GENEL'
    const endpoint = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/${LOCATION}/publishers/google/models/${MODEL}:generateContent`
    const catalogue = ALL_CATEGORIES.map((c) => `${c} (${CATEGORY_HINTS[c]})`).join('; ')
    const prompt =
      `Classify this e-commerce product into EXACTLY ONE category. ` +
      `Product name: "${name ?? ''}". ` +
      `Categories: ${catalogue}. ` +
      `Answer with ONLY the single category keyword, uppercase, nothing else.`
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
      generationConfig: { temperature: 0, maxOutputTokens: 16 },
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return 'GENEL'
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').toUpperCase()
    // IC_GIYIM, GIYIM'in üst kümesi gibi eşleşmesin diye önce uzun anahtarlar denenir.
    const found = [...ALL_CATEGORIES].sort((a, b) => b.length - a.length).find((c) => text.includes(c))
    return found ?? 'GENEL'
  } catch {
    return 'GENEL'
  }
}
