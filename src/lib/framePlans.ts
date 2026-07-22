// E-TİCARET ÇEKİMİ — kategori kare planları (9 kategori × 6 kare).
// Client-safe (server bağımlılığı YOK): UI çipleri + kategori tespiti, worker prompt derlemesi
// aynı kaynaktan okur. Kare tipi kilidi ve ürün referansı eşleme etiketi burada tanımlanır.
//
// SIFIRDAN YAZILDI: eski 4 kategorilik plan, giyimdeki modelsiz/ghost kareler ve kolaja izin
// veren "detay" tarifleri kaldırıldı. Giyimde 6/6 kare modelli, iç giyimde canlı model yok.

export type FrameType = 'ON_MODEL' | 'PRODUCT_ONLY' | 'GHOST_FORM' | 'CONTEXT'

export type Category =
  | 'GIYIM'
  | 'IC_GIYIM'
  | 'AYAKKABI'
  | 'CANTA'
  | 'TAKI'
  | 'KOZMETIK'
  | 'EV_TEKSTILI'
  | 'MOBILYA'
  | 'GENEL'

// Kullanıcının her ürün görseline verebildiği etiket. Kare üretilirken akıllı eşleme için kullanılır.
export type ProductLabel = 'AUTO' | 'ON' | 'ARKA' | 'YAN' | 'DETAY' | 'ETIKET'

export interface FrameSlot {
  /** 'NN-slug' — NN pozisyon (01..06), slug ascii [a-z-]. ZIP adı + storage yolu. */
  id: string
  /** UI çip etiketi (Türkçe) */
  label: string
  /** Çip tooltip'i — tek satır açıklama */
  tip: string
  frameType: FrameType
  /** Bu kare üretilirken birincil ürün referansı olarak tercih edilen etiket (yoksa ana görsel). */
  preferredLabel?: Exclude<ProductLabel, 'AUTO'>
  /** Katman 5 — kategori+kare kompozisyonu (İngilizce). Ürün adı enjekte edilir. */
  composition: (p: string) => string
}

export const CATEGORY_LABELS: Record<Category, string> = {
  GIYIM: 'Giyim',
  IC_GIYIM: 'İç Giyim',
  AYAKKABI: 'Ayakkabı',
  CANTA: 'Çanta',
  TAKI: 'Takı/Aksesuar',
  KOZMETIK: 'Kozmetik',
  EV_TEKSTILI: 'Ev Tekstili/Dekor',
  MOBILYA: 'Mobilya',
  GENEL: 'Genel',
}

export const ALL_CATEGORIES: Category[] = [
  'GIYIM', 'IC_GIYIM', 'AYAKKABI', 'CANTA', 'TAKI', 'KOZMETIK', 'EV_TEKSTILI', 'MOBILYA', 'GENEL',
]

export const CATEGORY_OPTIONS: { value: 'auto' | Category; label: string }[] = [
  { value: 'auto', label: 'Otomatik' },
  ...ALL_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
]

export const PRODUCT_LABEL_OPTIONS: { value: ProductLabel; label: string }[] = [
  { value: 'AUTO', label: 'Otomatik' },
  { value: 'ON', label: 'Ön' },
  { value: 'ARKA', label: 'Arka' },
  { value: 'YAN', label: 'Yan' },
  { value: 'DETAY', label: 'Detay' },
  { value: 'ETIKET', label: 'Etiket' },
]

// UI rozeti: kişi = modelli, kutu = yalnız ürün, ev = ortam.
export const FRAME_TYPE_BADGE: Record<FrameType, { icon: 'person' | 'box' | 'home'; label: string }> = {
  ON_MODEL: { icon: 'person', label: 'Modelli' },
  PRODUCT_ONLY: { icon: 'box', label: 'Yalnız ürün' },
  GHOST_FORM: { icon: 'box', label: 'Ghost form' },
  CONTEXT: { icon: 'home', label: 'Ortam' },
}

/* ────────────────────────────── KATEGORİ PLANLARI ────────────────────────────── */

const GIYIM: FrameSlot[] = [
  {
    id: '01-ana-on', label: 'Ana — ön tam boy', tip: 'Model üzerinde, önden tam boy ana görsel.',
    frameType: 'ON_MODEL', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce catalog shot: ONE human model wearing the exact same ${p}, standing straight and facing the camera, FULL BODY from head to feet inside the frame, relaxed natural catalogue pose, arms at the sides, garment fully visible and uncreased, pure seamless white studio background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-arka', label: 'Arka tam boy', tip: 'Model arkası dönük; arka etiketli görselden birebir.',
    frameType: 'ON_MODEL', preferredLabel: 'ARKA',
    composition: (p) => `Back view: the SAME human model wearing the exact same ${p}, turned with the BACK fully towards the camera, full body from head to feet, showing the complete back of the garment (back panel, closure, seams, straps) exactly as in the product references, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '03-yan-45', label: 'Yan / 45°', tip: 'Modelin 45 derece dönük hâli, silüet ve düşüş.',
    frameType: 'ON_MODEL', preferredLabel: 'YAN',
    composition: (p) => `Three-quarter 45-degree view: the SAME human model wearing the exact same ${p}, body rotated 45 degrees to the camera, full body from head to feet, showing the side silhouette, drape and length of the garment, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '04-detay-kumas', label: 'Kumaş-dikiş yakın çekim', tip: 'Model üzerinde tek sahne yakın çekim (kolaj yok).',
    frameType: 'ON_MODEL', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous close-up photograph of the exact same ${p} WHILE IT IS WORN by the SAME human model: the camera moves in close on the fabric, weave, stitching and a construction detail (seam, cuff, collar, button or hem) of the garment on the body, part of the model's body visible and in frame, real fabric texture and colour exactly as in the product references, shallow depth of field, pure seamless white studio background, soft even studio lighting. This is ONE zoomed-in camera shot, NOT a composition of several detail views.`,
  },
  {
    id: '05-poz-varyasyon', label: 'Poz varyasyonu', tip: 'Aynı model, farklı doğal duruş.',
    frameType: 'ON_MODEL', preferredLabel: 'ON',
    composition: (p) => `Editorial pose variation: the SAME human model wearing the exact same ${p} in a different natural pose (slight step, weight on one leg, one hand relaxed), full body from head to feet, garment still fully readable, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '06-boy-kesim', label: 'Boy-kesim alternatif açı', tip: 'Kesim ve boy oranını gösteren alternatif açı.',
    frameType: 'ON_MODEL', preferredLabel: 'ON',
    composition: (p) => `Alternative camera angle showing fit and length: the SAME human model wearing the exact same ${p}, photographed from a slightly lower angle three-quarter front, full body from head to feet, emphasising the cut, the hem line and how the garment falls on the body, pure seamless white studio background, soft even studio lighting.`,
  },
]

const IC_GIYIM: FrameSlot[] = [
  {
    id: '01-ana-on', label: 'Ana — ön ghost form', tip: 'Görünmez form; canlı model yok.',
    frameType: 'GHOST_FORM', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p} shown from the FRONT, holding its natural worn three-dimensional body shape while completely hollow inside, centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-arka', label: 'Arka ghost form', tip: 'Arka görünüm, görünmez form.',
    frameType: 'GHOST_FORM', preferredLabel: 'ARKA',
    composition: (p) => `Back view of the exact same ${p}, hollow inside but holding its worn shape, showing the complete back construction (back band, closure, straps, seams) exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-makro-kumas', label: 'Dantel-kumaş makro', tip: 'Tek sahne makro doku çekimi.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous extreme macro photograph of the lace, mesh or fabric surface of the exact same ${p}, filling the frame, showing the real weave, transparency and colour exactly as in the product references, laid flat on a pure white surface, soft even studio lighting.`,
  },
  {
    id: '04-beden-yan', label: 'Beden formu — yan', tip: 'Yan profil, görünmez form.',
    frameType: 'GHOST_FORM', preferredLabel: 'YAN',
    composition: (p) => `Side profile of the exact same ${p}, hollow inside but holding its worn shape, showing the body shape, cup or panel structure and side seams, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '05-iscilik', label: 'Askı-lastik işçilik detayı', tip: 'Askı, lastik ve dikiş işçiliği yakın çekim.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous close-up photograph of the strap, elastic band, hook or trim workmanship of the exact same ${p}, showing the stitching and hardware exactly as in the product references, on a pure white surface, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero — açılı ghost form', tip: 'Açılı, premium ışıklı hero karesi.',
    frameType: 'GHOST_FORM',
    composition: (p) => `Hero beauty shot of the exact same ${p} floating at a dynamic three-quarter angle, hollow inside but holding its worn shape, premium studio lighting with soft gradient falloff, pure seamless white background.`,
  },
]

const AYAKKABI: FrameSlot[] = [
  {
    id: '01-ana-cift', label: 'Ana — çift, ön-açılı', tip: 'İki teki birlikte, ön 3/4 açı.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the PAIR of the exact same ${p}, both shoes together in a front three-quarter angle, centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-yan-profil', label: 'Yan profil (tek)', tip: 'Tek tekin tam yan silüeti.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'YAN',
    composition: (p) => `Exact side profile of a SINGLE unit of the exact same ${p}, showing the full side silhouette, heel height and sole thickness, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-taban', label: 'Taban — kaydırmazlık/logo', tip: 'Alttan taban deseni ve logo.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `Bottom view of the exact same ${p} photographed from directly underneath, the OUTSOLE facing the camera and filling the frame, showing the tread pattern, anti-slip grooves and any sole logo exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '04-ustten', label: 'Üstten — bağcık/iç kısım', tip: 'Kuşbakışı; bağcık, astar, iç taban.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `Top-down bird's-eye view of the exact same ${p} photographed from directly above, showing the opening, laces or straps, the inner lining and the insole exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '05-model-ayak', label: 'Model üzeri — ayak/bacak', tip: 'Modelin ayağında, bacak alt kısmı kadrajda.',
    frameType: 'ON_MODEL',
    composition: (p) => `ONE human model wearing the exact same ${p} on their feet, standing naturally, the camera framed on the lower legs and feet so the footwear is the clear subject, real skin texture, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero — açılı 3D', tip: 'Dinamik açı, premium hero.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of a SINGLE unit of the exact same ${p}, dynamic low three-quarter angle giving a strong sense of three-dimensional form, premium studio lighting, pure seamless white background.`,
  },
]

const CANTA: FrameSlot[] = [
  {
    id: '01-ana-on', label: 'Ana — ön', tip: 'Dik duran, önden ana görsel.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p}, standing upright and facing the camera, handles or straps arranged naturally, centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-arka', label: 'Arka görünüm', tip: 'Arka panel ve cepler.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ARKA',
    composition: (p) => `Back view of the exact same ${p}, showing the back panel, any back pocket and the strap attachment exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-ic-hacim', label: 'İç hacim — bölmeler', tip: 'Kapak açık; astar ve bölmeler görünür.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `The exact same ${p} with its flap or zipper OPEN, photographed from a high angle so the camera looks INSIDE the bag: the inner lining, compartments and pockets are clearly visible while the exterior material, colour and hardware stay identical to the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '04-donanim', label: 'Donanım-fermuar detayı', tip: 'Tek sahne makro: fermuar, toka, dikiş.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous macro photograph of the hardware of the exact same ${p} — zipper pull, buckle, clasp or ring together with the surrounding stitching and material grain — filling the frame exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '05-model-tasima', label: 'Modelde taşıma', tip: 'Model çantayı doğal biçimde taşıyor.',
    frameType: 'ON_MODEL',
    composition: (p) => `ONE human model carrying the exact same ${p} naturally — on the shoulder, in the hand or crossbody as suits this bag type — framed from the upper body down so the bag is the clear subject, real skin texture, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero + boyut hissi', tip: 'Açılı hero, boyut algısı veren kadraj.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p} at a dynamic three-quarter angle that conveys its real size and volume, premium studio lighting, pure seamless white background.`,
  },
]

const TAKI: FrameSlot[] = [
  {
    id: '01-ana', label: 'Ana — yalın', tip: 'Parlama kontrollü, temiz ana görsel.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p}, arranged cleanly and centered on a pure seamless white background (#FFFFFF), controlled soft reflections with NO blown-out highlights on the metal or stones, soft even studio lighting.`,
  },
  {
    id: '02-makro', label: 'Makro işçilik-taş', tip: 'Tek sahne makro: taş, kesim, kaplama.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous extreme macro photograph of the exact same ${p}, filling the frame, showing the stone setting, engraving, links and metal finish exactly as in the product references, controlled reflections, pure seamless white background.`,
  },
  {
    id: '03-aci', label: 'Farklı açı', tip: 'Formu açan ikinci açı.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'YAN',
    composition: (p) => `The exact same ${p} photographed from a different angle (rotated and slightly tilted) that reveals its depth, thickness and clasp, pure seamless white background, controlled soft reflections.`,
  },
  {
    id: '04-model-kullanim', label: 'Modelde kullanım', tip: 'Ürüne göre kulak/boyun/bilek yakın çekimi.',
    frameType: 'ON_MODEL',
    composition: (p) => `ONE human model wearing the exact same ${p} on the correct body part for this jewellery type (ear for earrings, neck for a necklace, wrist for a bracelet or watch, finger for a ring), framed as a close crop on that body part so the piece is the clear subject, real skin texture, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '05-olcek', label: 'Ölçek', tip: 'Gerçek boyut algısı veren kadraj.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `The exact same ${p} photographed so its real physical scale is readable — shown at a natural viewing distance with correct proportions on a pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero', tip: 'Premium ışıklı hero karesi.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p}, elegant dynamic angle, premium jewellery lighting with soft controlled sparkle, pure seamless white background.`,
  },
]

const KOZMETIK: FrameSlot[] = [
  {
    id: '01-ana-ambalaj', label: 'Ana — ambalaj ön', tip: 'Ambalajın önü, etiket okunur.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p} packaging standing upright and facing the camera, the front label perfectly readable and identical to the product references, centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-arka-etiket', label: 'Arka etiket', tip: 'Referanstaki etiket birebir; yeni metin üretilmez.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ETIKET',
    composition: (p) => `Back label view of the exact same ${p}: rotate the package so its BACK faces the camera. Reproduce the back label EXACTLY as it appears in the product references — same text, same layout, same typography, same icons. Do NOT invent, translate, rewrite or add any text or symbol that is not visible in the references; if part of the label is not visible in the references, keep that area plain rather than inventing content. Pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-doku-swatch', label: 'Doku / swatch', tip: 'Tek sahne ürün dokusu (krem/ruj swatch).',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous macro photograph of the actual product texture of the exact same ${p} — a single smooth swatch, stroke or dollop of the formula — its colour and finish exactly matching the product as shown in the references, on a pure white surface, soft even studio lighting. ONE swatch only, not a row or chart of swatches.`,
  },
  {
    id: '04-elde-olcek', label: 'Elde — ölçek', tip: 'Modelin elinde; gerçek boyut hissi.',
    frameType: 'ON_MODEL',
    composition: (p) => `A human model's HAND holding the exact same ${p}, framed as a close crop on the hand and the product so its real size is readable, natural skin texture and neat natural nails, pure seamless white studio background, soft even studio lighting.`,
  },
  {
    id: '05-aci-hero', label: 'Açılı hero', tip: 'Dinamik açı, premium ışık.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p} at a dynamic three-quarter angle, premium cosmetic lighting with a soft reflection on the packaging, pure seamless white background.`,
  },
  {
    id: '06-kapak-aplikator', label: 'Kapak / aplikatör', tip: 'Kapak açık, aplikatör görünür.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `The exact same ${p} with its cap OPEN, showing the applicator, brush, pump or bullet exactly as in the product references, the cap resting beside the body of the product, pure seamless white background, soft even studio lighting.`,
  },
]

const EV_TEKSTILI: FrameSlot[] = [
  {
    id: '01-ana', label: 'Ana — yalın', tip: 'Ürün yalın, beyaz zeminde.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p} presented neatly (folded or laid out as suits the product), centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-ortam', label: 'Ortam sahnesi', tip: 'Gerçek kullanım ortamı, insan yok.',
    frameType: 'CONTEXT',
    composition: (p) => `The exact same ${p} in its real interior setting of use (bedding on a made bed, curtain on a window, rug on a floor, towel in a bathroom as appropriate), a calm well-lit modern room, natural daylight, the product clearly the main subject of the frame and occupying the centre of the composition.`,
  },
  {
    id: '03-doku-makro', label: 'Doku makro', tip: 'Tek sahne kumaş dokusu makro.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous extreme macro photograph of the fabric surface of the exact same ${p}, filling the frame, showing the real weave, pile and colour exactly as in the product references, soft even studio lighting.`,
  },
  {
    id: '04-farkli-aci', label: 'Farklı açı', tip: 'İkinci açı; kalınlık ve düşüş.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'YAN',
    composition: (p) => `The exact same ${p} photographed from a different three-quarter angle that shows its thickness, drape and edge, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '05-dikis-kenar', label: 'Dikiş / kenar detayı', tip: 'Kenar biyesi, dikiş ve nakış detayı.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous close-up photograph of the hem, border, piping or embroidery of the exact same ${p}, showing the stitching quality exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero', tip: 'Premium ışıklı hero karesi.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p}, elegant arrangement with a soft fold catching the light, premium studio lighting, pure seamless white background.`,
  },
]

const MOBILYA: FrameSlot[] = [
  {
    id: '01-ana-on', label: 'Ana — ön', tip: 'Önden düz, tam ürün.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce shot of the exact same ${p} photographed straight from the front, the whole piece inside the frame, centered on a pure seamless white background (#FFFFFF), soft even studio lighting.`,
  },
  {
    id: '02-aci-3d', label: 'Açılı 3D', tip: 'Derinliği gösteren 3/4 açı.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'YAN',
    composition: (p) => `Three-quarter 45-degree view of the exact same ${p} showing its depth and side profile, the whole piece inside the frame, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-oda-baglami', label: 'Oda bağlamı', tip: 'Gerçekçi oda sahnesi, insan yok.',
    frameType: 'CONTEXT',
    composition: (p) => `The exact same ${p} placed in a realistic, tastefully furnished modern room that suits this furniture type, natural daylight from a window, correct scale against the room, the product clearly the main subject in the centre of the composition.`,
  },
  {
    id: '04-malzeme-doku', label: 'Malzeme doku makro', tip: 'Tek sahne malzeme yüzeyi makro.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous extreme macro photograph of the surface material of the exact same ${p} — the fabric weave, wood grain, veneer or lacquer — filling the frame with the real texture and colour exactly as in the product references, soft even studio lighting.`,
  },
  {
    id: '05-mekanizma', label: 'Ayak / kulp / mekanizma', tip: 'Ayak, kulp veya mekanizma yakın çekim.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous close-up photograph of a functional detail of the exact same ${p} — the leg, handle, hinge or mechanism — exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '06-hero', label: 'Hero', tip: 'Premium ışıklı hero karesi.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p} at a dynamic three-quarter angle, premium studio lighting with a soft gradient and a grounded contact shadow, pure seamless white background.`,
  },
]

const GENEL: FrameSlot[] = [
  {
    id: '01-ana', label: 'Ana', tip: 'Önden ana ürün görseli.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ON',
    composition: (p) => `Main e-commerce catalog shot of the exact same ${p} facing the camera, centered on a pure seamless white background (#FFFFFF), soft even studio lighting, no props.`,
  },
  {
    id: '02-arka', label: 'Arka', tip: 'Arka görünüm.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'ARKA',
    composition: (p) => `Back view of the exact same ${p}, showing the back surface exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '03-yan', label: 'Yan / 45°', tip: 'Derinlik veren 3/4 açı.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'YAN',
    composition: (p) => `Three-quarter 45-degree view of the exact same ${p} showing its depth and side profile, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '04-detay', label: 'Detay', tip: 'Tek sahne malzeme/yüzey makro.',
    frameType: 'PRODUCT_ONLY', preferredLabel: 'DETAY',
    composition: (p) => `ONE single continuous extreme macro photograph of the main material and surface of the exact same ${p}, filling the frame with the real texture and finish exactly as in the product references, pure seamless white background, soft even studio lighting.`,
  },
  {
    id: '05-kullanim', label: 'Kullanım / bağlam', tip: 'Gerçekçi kullanım ortamı, insan yok.',
    frameType: 'CONTEXT',
    composition: (p) => `The exact same ${p} shown in a realistic environment where it is actually used, natural believable lighting, correct scale, the product clearly the main subject in the centre of the composition.`,
  },
  {
    id: '06-hero', label: 'Hero', tip: 'Premium ışıklı hero karesi.',
    frameType: 'PRODUCT_ONLY',
    composition: (p) => `Hero beauty shot of the exact same ${p} at a dynamic three-quarter angle, premium studio lighting, pure seamless white background.`,
  },
]

export const FRAME_PLANS: Record<Category, FrameSlot[]> = {
  GIYIM, IC_GIYIM, AYAKKABI, CANTA, TAKI, KOZMETIK, EV_TEKSTILI, MOBILYA, GENEL,
}

export const TOTAL_FRAMES = 6

/* ────────────────────────── OTOMATİK KATEGORİ TESPİTİ ────────────────────────── */

// Ürün adından kategori tahmini (TR pazaryeri sözlüğü). Sıra önemli: daha spesifik
// kategoriler (iç giyim, ayakkabı) genel giyimden ÖNCE denenir.
const KW: { cat: Category; words: string[] }[] = [
  { cat: 'IC_GIYIM', words: ['sütyen', 'sutyen', 'külot', 'kulot', 'pijama', 'gecelik', 'iç giyim', 'ic giyim', 'boxer', 'külotlu çorap', 'jartiyer', 'korse', 'body slip', 'sabahlık', 'sabahlik', 'iç çamaşır', 'ic camasir', 'atlet fanila', 'fanila', 'string', 'bralet'] },
  { cat: 'AYAKKABI', words: ['ayakkab', 'terlik', 'sandalet', 'bot', 'çizme', 'cizme', 'sneaker', 'babet', 'loafer', 'stiletto', 'espadril', 'makosen', 'oxford', 'çarık', 'topuklu', 'spor ayakkab', 'postal'] },
  { cat: 'CANTA', words: ['çanta', 'canta', 'cüzdan', 'cuzdan', 'clutch', 'portföy', 'portfoy', 'valiz', 'bavul', 'sırt çant', 'bel çant', 'omuz çant', 'el çant', 'makyaj çant'] },
  { cat: 'TAKI', words: ['kolye', 'küpe', 'kupe', 'yüzük', 'yuzuk', 'bileklik', 'bilezik', 'saat', 'halhal', 'broş', 'bros', 'takı', 'taki', 'piercing', 'zincir kolye', 'gözlük', 'gozluk', 'kemer', 'şal', 'sal', 'atkı', 'atki', 'bere', 'şapka', 'sapka'] },
  { cat: 'KOZMETIK', words: ['ruj', 'serum', 'krem', 'parfüm', 'parfum', 'şampuan', 'sampuan', 'maskara', 'fondöten', 'fondoten', 'far', 'oje', 'losyon', 'tonik', 'maske', 'temizleyici', 'güneş kremi', 'gunes kremi', 'deodorant', 'saç bakım', 'sac bakim', 'allık', 'allik', 'kapatıcı', 'kapatici', 'yağı', 'peeling'] },
  { cat: 'EV_TEKSTILI', words: ['nevresim', 'perde', 'halı', 'hali', 'havlu', 'yastık', 'yastik', 'çarşaf', 'carsaf', 'battaniye', 'kilim', 'pike', 'yorgan', 'masa örtü', 'runner', 'paspas', 'kırlent', 'kirlent', 'bornoz', 'tül', 'tul'] },
  { cat: 'MOBILYA', words: ['koltuk', 'masa', 'sehpa', 'dolap', 'sandalye', 'kanepe', 'berjer', 'komodin', 'gardırop', 'gardirop', 'kitaplık', 'kitaplik', 'raf', 'yatak baz', 'puf', 'tv ünite', 'tv unite', 'vitrin', 'konsol', 'şifonyer', 'sifonyer'] },
  { cat: 'GIYIM', words: ['elbise', 'gömlek', 'gomlek', 'pantolon', 'etek', 'ceket', 'tişört', 'tisort', 't-shirt', 'bluz', 'kazak', 'hırka', 'hirka', 'mont', 'şort', 'sort', 'tulum', 'takım', 'takim', 'sweat', 'hoodie', 'jean', 'kot', 'yelek', 'mayo', 'bikini', 'eşofman', 'esofman', 'kaban', 'trençkot', 'trenckot', 'kimono', 'body', 'atlet', 'abiye', 'tunik', 'kaftan', 'ferace', 'pardösü', 'pardosu', 'crop', 'büstiyer', 'bustiyer'] },
]

export function guessCategoryFromName(name: string | undefined | null): Category | null {
  if (!name) return null
  const n = name.toLocaleLowerCase('tr')
  for (const { cat, words } of KW) {
    if (words.some((w) => n.includes(w))) return cat
  }
  return null // eşleşme yok → belirsiz (çağıran görsel sınıflandırmaya / GENEL'e düşer)
}

/** Gelen değer geçerli bir kategori mi (manuel seçim / payload doğrulama). */
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (ALL_CATEGORIES as string[]).includes(value)
}

/** Kare id'sini NN pozisyon önekine indirger — kategori değişse de kare eşleşmesi bozulmaz. */
export const framePosition = (id: string): string => id.slice(0, 2)
