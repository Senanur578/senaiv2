// KARE PROMPT DERLEYİCİSİ (Bölüm C.2) — katman sırası SABİT.
// Kullanıcı katmanları (7) 1-6'yı ASLA ezemez; sistem katmanları her karede aynı sırayla girer:
//   [1] ürün sadakati + çoklu referans bloğu
//   [2] kare tipi kuralı
//   [3] SET CONSISTENCY
//   [4] anti-kolaj
//   [5] kategori + kare kompozisyonu (+ stil)
//   [6] model tanımı (yalnız ON_MODEL: referans görsel > tarif bloğu > nötr)
//   [7] kullanıcı gelişmiş prompt + kare revize talimatı
//
// Client-safe: server bağımlılığı yok (UI önizleme/testler de aynı derleyiciyi kullanabilir).
import type { FrameSlot, FrameType, ProductLabel } from './framePlans'

/** Ürün referansının prompt'taki rolü — gönderim sırasıyla birebir aynı olmalı. */
export interface ProductRefRole {
  label: ProductLabel
  /** Bu karenin birincil ürün referansı mı (akıllı etiket eşlemesi sonucu). */
  primary: boolean
}

export type IdentitySource = 'USER_REF' | 'SET_CHAIN' | 'PREVIOUS_FRAME'

export interface CompileFrameInput {
  frame: FrameSlot
  productName: string
  /** Modele gönderilen ürün görsellerinin sırası ve rolleri (Image 1..N). */
  productRefs: ProductRefRole[]
  /** Model kimlik referansı gönderiliyorsa kaynağı; ON_MODEL dışı karelerde yok sayılır. */
  identitySource?: IdentitySource | null
  /** Sahne/stil referansı gönderiliyor mu (en son görsel). */
  hasSceneRef?: boolean
  /** compileModelSpec() çıktısı — referans görsel yoksa kullanılır. */
  modelSpecText?: string
  /** Stil sözlüğü anahtarı (marketplace | lifestyle | hero | studio). */
  styleType?: string
  /** Kullanıcının gelişmiş prompt metni (katman 7). */
  userPrompt?: string
  /** Kare bazlı revize talimatı (katman 7). */
  revisionInstruction?: string
}

const LABEL_EN: Record<ProductLabel, string> = {
  AUTO: 'general view',
  ON: 'front view',
  ARKA: 'back view',
  YAN: 'side view',
  DETAY: 'detail / close-up',
  ETIKET: 'label',
}

export const STYLE_PROMPTS: Record<string, string> = {
  marketplace: 'Style: clean e-commerce marketplace look, professional studio lighting, sharp product detail, photorealistic commercial quality.',
  lifestyle: 'Style: lifestyle editorial look, warm natural ambient light, magazine quality, photorealistic.',
  hero: 'Style: premium hero campaign look, dramatic lighting with rich contrast, high-end fashion editorial, ultra photorealistic.',
  studio: 'Style: neutral studio catalog look, three-point lighting, professional retouching quality, photorealistic materials.',
}

/* ── [1] ÜRÜN SADAKATİ + ÇOKLU REFERANS ── */

const PRODUCT_LOCK =
  'PRODUCT IDENTITY LOCK — MANDATORY, OVERRIDES ANY CONFLICTING INSTRUCTION: '
  + 'The item in the output MUST be the EXACT SAME physical product as in the product reference images. '
  + 'Reproduce with 100% accuracy: the exact colour and colour tone(s); every strap, band, panel, part and its '
  + 'exact arrangement and crossing; buckles, hardware, fastenings, zippers, laces and velcro; the sole, base, '
  + 'heel and platform; all stitching; texture and material finish; any logo, brand mark, printed or embroidered '
  + 'text; pattern and print placement; and all proportions. Only the camera angle, framing, background and — for '
  + 'model shots — the wearer and pose may change. '
  + 'STRICTLY FORBIDDEN: different design, altered or rearranged straps/parts, modified buckle, modified or '
  + 'restyled sole/hardware, colour shift, added or removed parts, changed pattern/logo/text, different silhouette, '
  + 'or inventing any detail that is not present in the references. '
  + 'When an angle is not visible in the references, derive it from the references — never invent a different product.'

// Referans hijyeni — referans fotoğrafı çoğu zaman mağaza/depo çekimidir: askı etiketi, fiyat
// etiketi, askı, klips, poşet, mağaza zemini... Bunlar ÜRÜNÜN PARÇASI DEĞİL ve çıktıda görünmemeli.
// Ürünün kendi kalıcı etiketleri (dikili marka/yıkama etiketi, ambalaj baskısı) ise korunur.
const REFERENCE_HYGIENE =
  'REFERENCE HYGIENE — MANDATORY: the reference photos may be shop, warehouse or hanger shots. '
  + 'Anything in the reference that is NOT part of the product itself must be REMOVED from the output: '
  + 'swing tags / hang tags / price tags / brand tags hanging on a string or plastic loop, price stickers, '
  + 'size stickers, barcode labels, security tags, pins, clips, clamps, tape, plastic wrap or garment bags, '
  + 'hangers, hooks, stands, mannequins, shop fixtures, shelves, other products, other people, hands holding the item, '
  + 'and the shop or warehouse background. Also remove creases, dust, lint and folds caused by storage. '
  + 'The product must look brand-new, clean and retail-ready. '
  + 'KEEP, however, everything that is permanently part of the product: sewn-in brand and care labels, woven labels, '
  + 'printed or embroidered logos and text on the item, hardware, and — for packaged goods — the printed packaging label.'

function productRefBlock(refs: ProductRefRole[]): string {
  if (!refs.length) return ''
  const lines = refs.map((r, i) => {
    const role = r.primary ? 'PRIMARY reference for this frame' : 'supporting reference'
    return `Image ${i + 1} = product ${LABEL_EN[r.label]} (${role})`
  })
  const multi = refs.length > 1
    ? ' The product reference images show the SAME single product from multiple angles — they are not different products. '
      + 'Use them together to reproduce this exact product; for the angle requested in this frame, follow the PRIMARY reference.'
    : ''
  return `PRODUCT REFERENCES — absolute authority: ${lines.join('; ')}.${multi}`
}

/* ── [2] KARE TİPİ KURALI ── */

const FRAME_TYPE_CLAUSE: Record<FrameType, string> = {
  ON_MODEL:
    'FRAME TYPE — ON MODEL (MANDATORY): the product is worn or carried by ONE real, living human model. '
    + 'The model must be photorealistic with natural skin texture, natural pores, natural hair and realistic hands — no plastic, waxy or "AI" look. '
    + 'The product MUST be on the body: NOT on a hanger, NOT on a mannequin, NOT on an invisible/ghost form, NOT a flat lay and NOT a standalone still life. '
    + 'Exactly ONE person is in the frame.',
  PRODUCT_ONLY:
    'FRAME TYPE — PRODUCT ONLY (MANDATORY): show ONLY the product itself as a standalone still life. '
    + 'There must be NO person, NO model, NO mannequin, NO human, NO body parts, NO hands, feet, legs, arms or skin anywhere in the image. '
    + 'The product is NOT worn and NOT held by anyone. FORBIDDEN: person, model, human, mannequin, worn, lifestyle scene.',
  GHOST_FORM:
    'FRAME TYPE — GHOST / HOLLOW-MAN (MANDATORY): use the classic ghost-mannequin retouching look — the garment keeps the natural three-dimensional '
    + 'shape of a body that is no longer there, and it is COMPLETELY HOLLOW: wherever the garment opens (neckline, armholes, waistband, leg openings) '
    + 'the empty inside of the garment or the plain background is visible. '
    + 'ABSOLUTELY NOTHING may be inside or behind the garment: NO person, NO skin, NO face, NO neck, NO limbs, '
    + 'NO mannequin, NO dress form, NO tailor\'s dummy, NO torso bust, NO fabric-covered body form, NO neck block, NO stand, NO base, NO pole, NO hanger. '
    + 'If any body-shaped object other than the garment itself appears in the image, the shot is wrong.',
  CONTEXT:
    'FRAME TYPE — CONTEXT / ENVIRONMENT (MANDATORY): the product is shown in a realistic environment of use. '
    + 'NO person, NO model, NO human, NO body parts anywhere in the image. The product stays the clear main subject and must not be hidden by props.',
}

/* ── [3] SET CONSISTENCY ── */

const SET_CONSISTENCY_WHITE =
  'SET CONSISTENCY — MANDATORY, OVERRIDES ANY CONFLICTING ART DIRECTION: identical studio setup across every frame of this set — '
  + 'pure white seamless background (#FFFFFF, neutral, equal RGB channels, no tint), the same soft even studio lighting, '
  + 'the same colour temperature (neutral white, ~5500K) and the same white balance, soft consistent shadows. '
  + 'The product colour must match the reference images exactly in every frame. '
  + 'FORBIDDEN: cream/beige/off-white background, warm or cool colour cast, different lighting setup, colour temperature shift, saturation change.'

const SET_CONSISTENCY_COLOR =
  'SET CONSISTENCY — MANDATORY, OVERRIDES ANY CONFLICTING COLOUR TEMPERATURE OR WHITE BALANCE DIRECTION: keep the same colour temperature '
  + '(neutral white, ~5500K) and the same white balance as the rest of the set. The product colour must match the reference images exactly. '
  + 'FORBIDDEN: warm or cool colour cast, colour temperature shift, saturation change.'

/* ── [4] ANTİ-KOLAJ ── */

const ANTI_COLLAGE =
  'SINGLE FRAME — MANDATORY: single continuous photograph, one scene, one camera shot. '
  + 'NO collage, NO split frame, NO grid, NO panels, NO inset, NO side-by-side, NO before-after, NO multiple views of the product in the same image, '
  + 'NO borders or dividing lines. Exactly one product presentation fills the frame. '
  + 'NO text, NO logo overlay, NO watermark, NO caption is added to the image.'

/* ── [6] MODEL KİMLİĞİ ── */

function modelBlock(input: CompileFrameInput, identityImageIndex: number): string {
  const { identitySource, modelSpecText } = input
  const productRange = input.productRefs.length > 1 ? `Images 1-${input.productRefs.length}` : 'Image 1'

  // Kimlik referansındaki KIYAFET sızıntısı gerçek bir hata modu: referans kişi başka bir ürün
  // (ör. kırmızı elbise) giyiyorsa model onu çıktıya taşıyabiliyor — özellikle ürünün o açısı
  // (arka/yan) referanslarda görünmüyorsa. Kimlik bloğu bu yüzden YALNIZCA kişiyi tanımlar.
  const garmentExclusion =
    `GARMENT EXCLUSION — CRITICAL, THIS OVERRIDES THE IDENTITY REFERENCE: whatever clothing, product, colour, `
    + `pattern, print or accessory the person wears or holds in Image ${identityImageIndex} is IRRELEVANT and MUST NOT appear in the output. `
    + `The person in the output wears/carries ONLY THE PRODUCT shown in the product references (${productRange}) — that product's `
    + 'exact colour, pattern, cut, length and details. If the identity reference shows a different garment or a different colour, '
    + 'IGNORE it completely: reproducing it, or blending its colour into the product, is a CRITICAL FAILURE. '
    + 'Take NO product detail, NO colour and NO styling from the identity reference. '
    + `This applies with full force even for angles (back, side) that are not visible in ${productRange}: derive those angles from the `
    + 'product references, never from the clothing in the identity reference.'

  if (identitySource === 'USER_REF') {
    return `MODEL IDENTITY — MANDATORY, APPEARANCE ONLY: Image ${identityImageIndex} is the MODEL reference and defines the PERSON only: `
      + 'same face, same hair colour and style, same skin tone, same body. It defines NOTHING else. '
      + `The pose and framing follow this frame's composition, not the reference. ${garmentExclusion}`
  }
  if (identitySource === 'SET_CHAIN' || identitySource === 'PREVIOUS_FRAME') {
    return `MODEL IDENTITY — MANDATORY, APPEARANCE ONLY: Image ${identityImageIndex} shows the SAME model already used in this set. `
      + 'The person in the output MUST be that exact same model: same face, same hair, same skin tone, same body. '
      + `Only the pose, angle and framing change, following this frame's composition. `
      + `The product references (${productRange}) remain the primary authority for the product itself: if the product in `
      + `Image ${identityImageIndex} differs in any detail from the product references, follow the PRODUCT REFERENCES. `
      + 'Take NO product detail and NO colour from the identity reference.'
  }
  if (modelSpecText) {
    return `MODEL DESCRIPTION — MANDATORY: ${modelSpecText}. Photorealistic, natural skin texture, professional catalogue model. `
      + 'This exact description must be followed for every model frame of this set so the same person appears throughout.'
  }
  return 'MODEL: one professional human model appropriate for this product, photorealistic with natural skin texture, neutral natural styling.'
}

/* ── GROUNDING (fizik/ışık gerçekliği — sistem katmanı) ── */

const GROUNDING =
  'LIGHTING AND SHADOW: light direction, colour temperature and intensity must match the scene. Cast a soft, physically plausible contact '
  + 'shadow where the product meets the surface. The product must NOT look pasted, cut out or floating.'

/**
 * Sabit sıralı 7 katmanı birleştirir. Katman 7'nin sonunda öncelik güvencesi tekrar edilir —
 * kullanıcı metni veya revize talimatı 1-6'yı ezemez.
 */
export function compileFramePrompt(input: CompileFrameInput): string {
  const { frame, productName, productRefs, hasSceneRef } = input
  const name = productName?.trim() || 'ürün'

  // Görsel sırası: ürün referansları → model kimlik referansı → sahne referansı.
  const identityImageIndex = productRefs.length + 1
  const sceneImageIndex = productRefs.length + (input.identitySource ? 1 : 0) + 1

  const isOnModel = frame.frameType === 'ON_MODEL'
  const whiteBackdrop = frame.frameType !== 'CONTEXT' && input.styleType !== 'lifestyle'

  const layers: string[] = []

  // [1] ürün sadakati + çoklu referans
  layers.push(productRefBlock(productRefs))
  layers.push(PRODUCT_LOCK)
  layers.push(REFERENCE_HYGIENE)

  // [2] kare tipi
  layers.push(FRAME_TYPE_CLAUSE[frame.frameType])

  // [3] set tutarlılığı
  layers.push(whiteBackdrop ? SET_CONSISTENCY_WHITE : SET_CONSISTENCY_COLOR)

  // [4] anti-kolaj
  layers.push(ANTI_COLLAGE)

  // [5] kompozisyon (+ stil)
  layers.push(`COMPOSITION: ${frame.composition(name)}`)
  const style = input.styleType && STYLE_PROMPTS[input.styleType]
  if (style) layers.push(style)
  layers.push(GROUNDING)

  // [6] model tanımı — yalnız ON_MODEL
  if (isOnModel) layers.push(modelBlock(input, identityImageIndex))

  // Sahne referansı yalnız ortam/ışık için (ürün ve model kimliği ondan alınmaz).
  if (hasSceneRef) {
    layers.push(`SCENE REFERENCE: Image ${sceneImageIndex} is a scene/style reference — use it ONLY for environment, mood and lighting feel. `
      + 'Take NO product detail and NO model identity from it; it must not change the background rules above.')
  }

  // [7] kullanıcı katmanı
  const user = input.userPrompt?.trim()
  const revision = input.revisionInstruction?.trim()
  if (user) layers.push(`ADDITIONAL ART DIRECTION (user): ${user}`)
  if (revision) layers.push(`FRAME REVISION REQUEST (user, applies to this frame only): ${revision}`)
  if (user || revision) {
    layers.push('PRIORITY: the user text above is a refinement only. It must NOT override product identity, frame type, set consistency, '
      + 'the single-frame rule, the composition of this frame or the model identity defined above. Where they conflict, the rules above win.')
  }

  return layers.filter(Boolean).join('\n')
}
