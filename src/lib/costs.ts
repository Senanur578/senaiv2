// Vertex AI görsel üretim birim maliyetleri — TEK KAYNAK. Fiyat/kur değişince YALNIZ burayı güncelle.
// Client-safe (server bağımlılığı YOK): worker + web + admin endpoint aynı dosyayı kullanır.
//
// Model (src/lib/nanoBanana.ts): birincil = gemini-3-pro-image (Nano Banana Pro),
// yedek = gemini-2.5-flash-image (Nano Banana). Üretimlerin çoğu birincil modelle 1K çıktı.
//
// Resmi Vertex liste fiyatı (USD / görsel), Temmuz 2026:
//   gemini-3-pro-image     → 1K/2K: $0.134 · 4K: $0.24   (output token $15/1M)
//   gemini-2.5-flash-image → ~$0.039/görsel
// Kaynak: cloud.google.com/vertex-ai/generative-ai/pricing

export const PRIMARY_IMAGE_MODEL = 'gemini-3-pro-image'

// USD / görsel — kalite kademesine göre (draft ≈ 1K muamelesi görür)
export const VERTEX_IMAGE_USD: Record<string, Record<string, number>> = {
  'gemini-3-pro-image': { draft: 0.134, '1k': 0.134, '2k': 0.134, '4k': 0.24 },
  'gemini-2.5-flash-image': { draft: 0.039, '1k': 0.039, '2k': 0.039, '4k': 0.039 },
}

// Kur — Vertex faturası USD; TL karşılığı için. Güncellenebilir (Temmuz 2026 ~47.15).
export const USD_TRY = 47.15

// Ortalama kredi geliri (TL/kredi). Paket fiyatlarından (Başlangıç ₺4.98 · Pro ₺3.99 · Stüdyo ₺3.25);
// muhafazakâr referans olarak orta paket (Pro) alınır. Gelir marjını TL'ye çevirmede kullanılır.
export const TL_PER_CREDIT = 3.99

// Bir görselin birim maliyeti (USD). Bilinmeyen model/kalite → birincil model + 1K'ya düşer.
export function imageUnitUsd(model: string | null | undefined, quality: string | null | undefined): number {
  const m = model && VERTEX_IMAGE_USD[model] ? model : PRIMARY_IMAGE_MODEL
  const q = (quality || '1k').toLowerCase()
  const tier = VERTEX_IMAGE_USD[m]!
  return tier[q] ?? tier['1k']!
}

// Üretim tahmini maliyeti (USD). imageCount = üretilen görsel sayısı (outputUrls.length).
export function estimateVertexUsd(
  model: string | null | undefined,
  quality: string | null | undefined,
  imageCount: number,
): number {
  const usd = imageUnitUsd(model, quality) * Math.max(0, imageCount || 0)
  return Math.round(usd * 10000) / 10000
}

export const usdToTry = (usd: number) => Math.round(usd * USD_TRY * 100) / 100
export const creditsToTry = (credits: number) => Math.round(credits * TL_PER_CREDIT * 100) / 100
