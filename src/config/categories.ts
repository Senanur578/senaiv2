// /iletisim talep formu ürün kategorileri (dropdown). Form ve API aynı listeyi kullanır.
export const CONTACT_CATEGORIES = [
  'Giyim / Elbise',
  'Ayakkabı',
  'Çanta & Aksesuar',
  'İç Giyim & Mayo',
  'Takı & Saat',
  'Kozmetik & Kişisel Bakım',
  'Ev & Yaşam',
  'Elektronik',
  'Diğer',
] as const

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]
