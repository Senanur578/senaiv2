// MODEL TARİFİ — yapılandırılmış model tanımı (Bölüm B.2).
// Client-safe: UI seçenekleri ve worker prompt derlemesi aynı kaynaktan okur.
//
// Öncelik kuralı (çelişkide üstteki kazanır):
//   1) model referans görseli  >  2) bu tarif alanları  >  3) gelişmiş prompttaki serbest metin

export type ModelGender = 'FEMALE' | 'MALE'
export type ModelAge = '18-25' | '25-35' | '35-45' | '45+'
export type HairColor = 'BLONDE' | 'LIGHT_BROWN' | 'BRUNETTE' | 'RED' | 'GREY'
export type HairLength = 'SHORT' | 'SHOULDER' | 'LONG'
export type SkinTone = 'FAIR' | 'WHEAT' | 'OLIVE' | 'DARK'
export type BodyBuild = 'SLIM' | 'STANDARD' | 'ATHLETIC' | 'PLUS'

export interface ModelSpec {
  gender?: ModelGender
  age?: ModelAge
  hairColor?: HairColor
  hairLength?: HairLength
  skinTone?: SkinTone
  build?: BodyBuild
  /** Serbest ek tarif (tek satır) — ör. "gülümseyen, doğal makyaj" */
  note?: string
}

/* ── UI seçenekleri (Türkçe etiketler) ── */

export const GENDER_OPTIONS: { value: ModelGender; label: string }[] = [
  { value: 'FEMALE', label: 'Kadın' },
  { value: 'MALE', label: 'Erkek' },
]

export const AGE_OPTIONS: { value: ModelAge; label: string }[] = [
  { value: '18-25', label: '18-25' },
  { value: '25-35', label: '25-35' },
  { value: '35-45', label: '35-45' },
  { value: '45+', label: '45+' },
]

export const HAIR_COLOR_OPTIONS: { value: HairColor; label: string }[] = [
  { value: 'BLONDE', label: 'Sarışın' },
  { value: 'LIGHT_BROWN', label: 'Kumral' },
  { value: 'BRUNETTE', label: 'Esmer' },
  { value: 'RED', label: 'Kızıl' },
  { value: 'GREY', label: 'Gri' },
]

export const HAIR_LENGTH_OPTIONS: { value: HairLength; label: string }[] = [
  { value: 'SHORT', label: 'Kısa' },
  { value: 'SHOULDER', label: 'Omuz' },
  { value: 'LONG', label: 'Uzun' },
]

export const SKIN_TONE_OPTIONS: { value: SkinTone; label: string }[] = [
  { value: 'FAIR', label: 'Açık' },
  { value: 'WHEAT', label: 'Buğday' },
  { value: 'OLIVE', label: 'Esmer' },
  { value: 'DARK', label: 'Koyu' },
]

export const BUILD_OPTIONS: { value: BodyBuild; label: string }[] = [
  { value: 'SLIM', label: 'İnce' },
  { value: 'STANDARD', label: 'Standart' },
  { value: 'ATHLETIC', label: 'Atletik' },
  { value: 'PLUS', label: 'Büyük beden' },
]

/* ── İngilizce prompt karşılıkları ── */

const GENDER_EN: Record<ModelGender, string> = { FEMALE: 'female', MALE: 'male' }
const HAIR_COLOR_EN: Record<HairColor, string> = {
  BLONDE: 'blonde', LIGHT_BROWN: 'light brown', BRUNETTE: 'dark brown', RED: 'red', GREY: 'grey',
}
const HAIR_LENGTH_EN: Record<HairLength, string> = {
  SHORT: 'short', SHOULDER: 'shoulder-length', LONG: 'long',
}
const SKIN_TONE_EN: Record<SkinTone, string> = {
  FAIR: 'fair', WHEAT: 'light olive', OLIVE: 'olive', DARK: 'dark',
}
const BUILD_EN: Record<BodyBuild, string> = {
  SLIM: 'slim', STANDARD: 'standard', ATHLETIC: 'athletic', PLUS: 'plus-size',
}

/** Tarif alanlarından en az biri dolu mu? */
export function hasModelSpec(spec: ModelSpec | null | undefined): boolean {
  if (!spec) return false
  return Boolean(
    spec.gender || spec.age || spec.hairColor || spec.hairLength || spec.skinTone || spec.build ||
    (spec.note && spec.note.trim())
  )
}

/**
 * Tarif alanlarını İngilizce model tanımına çevirir. Boş alanlar NÖTR geçilir
 * (uydurma özellik eklenmez). TÜM ON_MODEL karelere aynı blok olarak girer.
 */
export function compileModelSpec(spec: ModelSpec | null | undefined): string {
  if (!hasModelSpec(spec)) return ''
  const s = spec as ModelSpec
  const parts: string[] = []

  const gender = s.gender ? GENDER_EN[s.gender] : ''
  const age = s.age ? (s.age === '45+' ? 'aged 45 or older' : `aged ${s.age}`) : ''
  parts.push(['ONE', gender, 'professional human model'].filter(Boolean).join(' ') + (age ? `, ${age}` : ''))

  if (s.hairColor || s.hairLength) {
    const hair = [
      s.hairLength ? HAIR_LENGTH_EN[s.hairLength] : '',
      s.hairColor ? HAIR_COLOR_EN[s.hairColor] : '',
      'hair',
    ].filter(Boolean).join(' ')
    parts.push(hair)
  }
  if (s.skinTone) parts.push(`${SKIN_TONE_EN[s.skinTone]} skin tone`)
  if (s.build) parts.push(`${BUILD_EN[s.build]} build`)
  if (s.note && s.note.trim()) parts.push(s.note.trim())

  return parts.join(', ')
}

/** Kullanıcı girdisini güvenli ModelSpec'e indirger (payload doğrulama). */
export function sanitizeModelSpec(input: unknown): ModelSpec | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as Record<string, unknown>
  const pick = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
    typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : undefined

  const spec: ModelSpec = {
    gender: pick(raw.gender, GENDER_OPTIONS.map((o) => o.value)),
    age: pick(raw.age, AGE_OPTIONS.map((o) => o.value)),
    hairColor: pick(raw.hairColor, HAIR_COLOR_OPTIONS.map((o) => o.value)),
    hairLength: pick(raw.hairLength, HAIR_LENGTH_OPTIONS.map((o) => o.value)),
    skinTone: pick(raw.skinTone, SKIN_TONE_OPTIONS.map((o) => o.value)),
    build: pick(raw.build, BUILD_OPTIONS.map((o) => o.value)),
    note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 200) : undefined,
  }
  return hasModelSpec(spec) ? spec : null
}
