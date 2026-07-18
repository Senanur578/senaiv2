// Kategoriye göre 8-kare planları + kare tipi kilidi. Client-safe (server bağımlılığı YOK).
// Worker prompt üretiminde, UI ise çip etiketleri + kategori tespiti için kullanır.

export type FrameType = 'PRODUCT_ONLY' | 'ON_MODEL' | 'GHOST'
export type Category = 'GIYIM' | 'AYAKKABI' | 'CANTA' | 'GENEL'

export interface FrameSlot {
  id: string // 'NN-slug' — NN pozisyon (01..08), slug ascii [a-z-] (ZIP adı + storage yolu)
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

export const FRAME_PLANS: Record<Category, FrameSlot[]> = {
  GIYIM: [
    { id: '01-ana', label: 'Ana (ön, beyaz fon)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce catalog photo of the exact same ${p}, centered on a pure seamless white background (#FFFFFF), filling about 80% of the frame, soft professional studio lighting, no props.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p}, centered on a pure seamless white background, professional e-commerce studio lighting.` },
    { id: '03-yan', label: 'Yan / 45°', frameType: 'PRODUCT_ONLY', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} on a pure white background, showing depth and side profile, studio lighting.` },
    { id: '04-detay-kumas', label: 'Detay — kumaş', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the main material and surface of the exact same ${p} on a pure white background, showing its real texture, colour tone and finish exactly as in the reference (no invented texture).` },
    { id: '05-detay-dikis', label: 'Detay — dikiş/yaka', frameType: 'PRODUCT_ONLY', prompt: (p) => `Close-up detail of the key construction of the exact same ${p} on a pure white background — its edges, seams, stitching and fastenings exactly as in the reference (do not add or redesign any part).` },
    { id: '06-model-on', label: 'Model üzeri — ön', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model wearing the exact same ${p}, natural confident front-facing pose, clean light-grey studio background, editorial e-commerce quality. The product stays 100% identical to the reference; only the model and pose are new.` },
    { id: '07-model-arka', label: 'Model üzeri — arka/yan', frameType: 'ON_MODEL', modelRef: true, prompt: (p) => `The SAME model from the second reference image, from the back and 3/4 side, wearing the exact same ${p} taken ONLY from the product reference. Same studio background and lighting.` },
    { id: '08-ghost', label: 'Ghost mannequin', frameType: 'GHOST', prompt: (p) => `The exact same ${p} on a pure white background in a three-quarter view, holding its worn 3D shape.` },
  ],
  AYAKKABI: [
    { id: '01-ana', label: 'Ana (çift, ön-açılı)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front three-quarter angled e-commerce photo of the PAIR of the exact same ${p}, both shoes side by side, on a pure seamless white background (#FFFFFF), soft studio lighting.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back/heel view of the PAIR of the exact same ${p} on a pure white background, showing the heel and back construction, studio lighting.` },
    { id: '03-yan', label: 'Yan profil (tek)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Exact side profile of a SINGLE unit of the exact same ${p} on a pure white background, showing the full side silhouette, sole and heel height, studio lighting.` },
    { id: '04-taban', label: 'Taban (alttan)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Bottom/sole view of the exact same ${p} on a pure white background, clearly showing the outsole tread and base exactly as in the reference.` },
    { id: '05-ustten', label: 'Üstten görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Top-down (overhead) view of the PAIR of the exact same ${p} on a pure white background, showing the footbed, straps and upper layout from above.` },
    { id: '06-detay-malzeme', label: 'Detay — malzeme/toka', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the material, straps, buckle and hardware of the exact same ${p} on a pure white background, showing real texture and finish exactly as in the reference.` },
    { id: '07-model-on', label: 'Model üzeri (ayakta)', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model wearing the exact same ${p} on their feet, standing, photographed with the lower legs and feet in focus, clean light-grey studio background, editorial e-commerce quality. The footwear stays 100% identical to the reference; only the model and pose are new.` },
    { id: '08-hero', label: 'Hero açı (tek)', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of a SINGLE unit of the exact same ${p} on a pure white background, dynamic three-quarter low angle, premium studio lighting.` },
  ],
  CANTA: [
    { id: '01-ana', label: 'Ana (ön)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce photo of the exact same ${p}, standing upright and centered on a pure seamless white background (#FFFFFF), soft studio lighting.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p} on a pure white background, showing the back panel and any pockets, studio lighting.` },
    { id: '03-ic', label: 'İç görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Interior view of the exact same ${p} on a pure white background, opened to show the inner lining and compartments; the exterior material and colour stay identical to the reference.` },
    { id: '04-detay', label: 'Detay — donanım/fermuar', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the hardware, zippers, buckles and material texture of the exact same ${p} on a pure white background, exactly as in the reference.` },
    { id: '05-yan-alt', label: 'Yan / alt', frameType: 'PRODUCT_ONLY', prompt: (p) => `Side and bottom three-quarter view of the exact same ${p} on a pure white background, showing depth, gusset and base, studio lighting.` },
    { id: '06-model-tasima', label: 'Model üzeri (taşıma)', frameType: 'ON_MODEL', model: true, prompt: (p) => `A professional model carrying/wearing the exact same ${p} naturally (on the shoulder, in hand or crossbody as appropriate), clean light-grey studio background, editorial e-commerce quality. The bag stays 100% identical to the reference; only the model and pose are new.` },
    { id: '07-boyut', label: 'Boyut / oran', frameType: 'PRODUCT_ONLY', prompt: (p) => `Clean product shot of the exact same ${p} on a pure white background presented to convey its real size and proportions, three-quarter angle, studio lighting.` },
    { id: '08-hero', label: 'Hero açı', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of the exact same ${p} on a pure white background, premium studio lighting, dynamic three-quarter angle.` },
  ],
  GENEL: [
    { id: '01-ana', label: 'Ana (ön)', frameType: 'PRODUCT_ONLY', prompt: (p) => `Front-facing e-commerce catalog photo of the exact same ${p}, centered on a pure seamless white background (#FFFFFF), soft professional studio lighting, no props.` },
    { id: '02-arka', label: 'Arka görünüm', frameType: 'PRODUCT_ONLY', prompt: (p) => `Back view of the exact same ${p} on a pure seamless white background, studio lighting.` },
    { id: '03-yan', label: 'Yan / 45°', frameType: 'PRODUCT_ONLY', prompt: (p) => `Three-quarter 45-degree angle view of the exact same ${p} on a pure white background, showing depth, studio lighting.` },
    { id: '04-detay', label: 'Detay 1', frameType: 'PRODUCT_ONLY', prompt: (p) => `Extreme macro close-up of the main material and surface of the exact same ${p} on a pure white background, real texture and finish exactly as in the reference.` },
    { id: '05-detay-alt', label: 'Detay 2', frameType: 'PRODUCT_ONLY', prompt: (p) => `Close-up detail of a key feature of the exact same ${p} on a pure white background — its construction, edges and any hardware exactly as in the reference.` },
    { id: '06-kullanim', label: 'Kullanım / bağlam', frameType: 'ON_MODEL', model: true, prompt: (p) => `The exact same ${p} shown in natural use by a person as appropriate for this product type, clean light-grey studio background, editorial e-commerce quality. The product stays 100% identical to the reference; only the person and pose are new.` },
    { id: '07-hero', label: 'Hero açı', frameType: 'PRODUCT_ONLY', prompt: (p) => `A dramatic hero-angle beauty shot of the exact same ${p} on a pure white background, premium studio lighting.` },
    { id: '08-alternatif', label: 'Alternatif açı', frameType: 'PRODUCT_ONLY', prompt: (p) => `An alternative angle product shot of the exact same ${p} on a pure white background, studio lighting, showing a different perspective than the main image.` },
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
