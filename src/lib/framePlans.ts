// Kategoriye göre 6-kare planları + kare tipi kilidi. Client-safe (server bağımlılığı YOK).
// Worker prompt üretiminde, UI ise çip etiketleri + kategori tespiti için kullanır.

export type FrameType = 'PRODUCT_ONLY' | 'ON_MODEL' | 'GHOST'
export type Category = 'GIYIM' | 'AYAKKABI' | 'CANTA' | 'GENEL'

export interface FrameSlot {
  id: string // 'NN-slug' — NN pozisyon (01..06), slug ascii [a-z-] (ZIP adı + storage yolu)
  label: string // UI çip etiketi (Türkçe)
  frameType: FrameType
  model?: boolean // ON_MODEL birincil kare — çıktısı sonraki model karesine referans (aynı model)
  modelRef?: boolean // önceki model karesinin çıktısını (aynı model) referans alır
  prompt: (p: string) => string // ne/hangi açı — ürün kilidi + tip kilidi worker'da eklenir
}

export const CATEGORY_LABELS: Record<Category, string> = {
  GIYIM: 'Giyim',
  AYAKKABI: 'Ayakkabı',
  CANTA: 'Çanta/Aksesuar',
  GENEL: 'Genel',
}

export const CATEGORY_OPTIONS: { value: 'auto' | Category; label: string }[] = [
  { value: 'auto', label: 'Otomatik' },
  { value: 'GIYIM', label: 'Giyim' },
  { value: 'AYAKKABI', label: 'Ayakkabı' },
  { value: 'CANTA', label: 'Çanta/Aksesuar' },
  { value: 'GENEL', label: 'Genel' },
]

// 6-kare planları. Kare tipi (PRODUCT_ONLY/ON_MODEL/GHOST) atamaları korunur.
// Model kareleri model:true (çıktısı sonraki model karesine referans olabilir) — 6'lı planlarda
// tek model karesi kaldı, dolayısıyla modelRef zinciri kullanılmıyor (kayan indeks bug'ı yok).
export const FRAME_PLANS: Record<Category, FrameSlot[]> = {
  GIYIM: [
    { id: '01-ana', label: 'Ana (ön, beyaz fon)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce catalog photo of the exact same ${p}, centered on a pure seamless white background (#FFFFFF), filling about 80% of the frame, soft professional studio lighting, no props.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p}, centered on a pure seamless white background, professional e-commerce studio lighting.` },
    { id: '03-yan', label: 'Yan / 45°', frameType: 'PRODUCT_ONLY', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} on a pure white background, showing depth and side profile, studio lighting.` },
    { id: '04-detay-kumas', label: 'Detay — kumaş', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the main material and surface of the exact same ${p} on a pure white background, showing its real texture, colour tone and finish exactly as in the reference (no invented texture).` },
    { id: '05-model-on', label: 'Model üzeri — ön', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model wearing the exact same ${p}, natural confident front-facing pose, clean light-grey studio background, editorial e-commerce quality. The product stays 100% identical to the reference; only the model and pose are new.` },
    { id: '06-ghost', label: 'Ghost mannequin', frameType: 'GHOST', prompt: (p) => `The exact same ${p} on a pure white background in a three-quarter view, holding its worn 3D shape.` },
  ],
  AYAKKABI: [
    { id: '01-ana', label: 'Ana (çift, ön-açılı)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front three-quarter angled e-commerce photo of the PAIR of the exact same ${p}, both shoes side by side, on a pure seamless white background (#FFFFFF), soft studio lighting.` },
    { id: '02-arka', label: 'Arka / topuk', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back/heel view of the PAIR of the exact same ${p} on a pure white background, showing the heel and back construction, studio lighting.` },
    { id: '03-yan', label: 'Yan profil (tek)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Exact side profile of a SINGLE unit of the exact same ${p} on a pure white background, showing the full side silhouette, sole and heel height, studio lighting.` },
    { id: '04-taban', label: 'Taban (alttan)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Bottom/sole view of the exact same ${p} on a pure white background, clearly showing the outsole tread and base exactly as in the reference.` },
    { id: '05-model-on', label: 'Model üzeri (ayakta)', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model wearing the exact same ${p} on their feet, standing, photographed with the lower legs and feet in focus, clean light-grey studio background, editorial e-commerce quality. The footwear stays 100% identical to the reference; only the model and pose are new.` },
    { id: '06-hero', label: 'Hero açı (tek)', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of a SINGLE unit of the exact same ${p} on a pure white background, dynamic three-quarter low angle, premium studio lighting.` },
  ],
  CANTA: [
    { id: '01-ana', label: 'Ana (ön)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce photo of the exact same ${p}, standing upright and centered on a pure seamless white background (#FFFFFF), soft studio lighting.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p} on a pure white background, showing the back panel and any pockets, studio lighting.` },
    { id: '03-ic', label: 'İç görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Interior view of the exact same ${p} on a pure white background, opened to show the inner lining and compartments; the exterior material and colour stay identical to the reference.` },
    { id: '04-detay', label: 'Detay — donanım/fermuar', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the hardware, zippers, buckles and material texture of the exact same ${p} on a pure white background, exactly as in the reference.` },
    { id: '05-model-tasima', label: 'Model üzeri (taşıma)', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model carrying/wearing the exact same ${p} naturally (on the shoulder, in hand or crossbody as appropriate), clean light-grey studio background, editorial e-commerce quality. The bag stays 100% identical to the reference; only the model and pose are new.` },
    { id: '06-hero', label: 'Hero açı', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of the exact same ${p} on a pure white background, premium studio lighting, dynamic three-quarter angle.` },
  ],
  GENEL: [
    { id: '01-ana', label: 'Ana (ön)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce catalog photo of the exact same ${p}, centered on a pure seamless white background (#FFFFFF), soft professional studio lighting, no props.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p} on a pure seamless white background, studio lighting.` },
    { id: '03-yan', label: 'Yan / 45°', frameType: 'PRODUCT_ONLY', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} on a pure white background, showing depth, studio lighting.` },
    { id: '04-detay', label: 'Detay', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the main material and surface of the exact same ${p} on a pure white background, real texture and finish exactly as in the reference.` },
    { id: '05-kullanim', label: 'Kullanım / bağlam', frameType: 'ON_MODEL', model: true, prompt: (p) => `The exact same ${p} shown in natural use by a person as appropriate for this product type, clean light-grey studio background, editorial e-commerce quality. The product stays 100% identical to the reference; only the person and pose are new.` },
    { id: '06-hero', label: 'Hero açı', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of the exact same ${p} on a pure white background, premium studio lighting.` },
  ],
}

// Ürün adından kategori tahmini (Türkçe pazaryeri adları — client + worker fallback).
const KW: { cat: Category; words: string[] }[] = [
  { cat: 'AYAKKABI', words: ['terlik', 'sandalet', 'ayakkab', 'bot', 'çizme', 'cizme', 'topuk', 'sneaker', 'babet', 'loafer', 'stiletto', 'espadril', 'spor ayakkab', 'makosen', 'oxford', 'çarık'] },
  { cat: 'CANTA', words: ['çanta', 'canta', 'cüzdan', 'cuzdan', 'clutch', 'portföy', 'portfoy', 'valiz', 'sırt çant', 'bel çant', 'omuz çant', 'el çant'] },
  { cat: 'GIYIM', words: ['elbise', 'gömlek', 'gomlek', 'pantolon', 'etek', 'ceket', 'tişört', 'tisort', 't-shirt', 'bluz', 'kazak', 'hırka', 'hirka', 'mont', 'şort', 'sort', 'tulum', 'takım', 'takim', 'sweat', 'hoodie', 'jean', 'kot', 'yelek', 'mayo', 'bikini', 'pijama', 'eşofman', 'esofman', 'kaban', 'trençkot', 'kimono', 'body', 'atlet', 'sütyen', 'sutyen', 'iç giyim'] },
]

export function guessCategoryFromName(name: string | undefined | null): Category | null {
  if (!name) return null
  const n = name.toLocaleLowerCase('tr')
  for (const { cat, words } of KW) {
    if (words.some((w) => n.includes(w))) return cat
  }
  return null // eşleşme yok → belirsiz (çağıran GENEL'e düşer)
}
