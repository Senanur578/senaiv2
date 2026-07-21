// KÖK NEDEN: Cloud Tasks görev gövdesi 1 MB ile sınırlı. Referans görselleri base64
// olarak task payload'una gömdüğümüz için ~1 MB'ı aşan her üretim isteği createTask
// aşamasında "INVALID_ARGUMENT: Task size too large" ile patlıyor, /api/generate 500
// dönüyor, kullanıcı "Görsel üretimi başlatılamadı" görüyordu.
//
// ÇÖZÜM: Görseller GCS'e (finals bucket, `task-inputs/` öneki) yazılır; payload'da
// yalnızca depolama yolu taşınır. Worker teslim aldığında yolları geri indirir, yani
// processor'lar aynı `*Base64` alanlarını görmeye devam eder — davranış değişmez.
//
// Geri uyumluluk: hydrate hem yeni (yol) hem eski (base64 gömülü) payload'u kabul eder,
// böylece web/worker sırayla deploy edilirken kuyrukta bekleyen eski işler bozulmaz.
import { getStorage } from './storage'

// Payload'da görsel taşıyan tekil alanlar (dizi olan referenceImagesBase64 ayrıca ele alınır).
const SCALAR_IMAGE_FIELDS = [
  'productImageBase64',
  'backgroundImageBase64',
  'mannequinReferenceImageBase64',
  'modelRefBase64',
  'sceneRefBase64',
] as const

export const TASK_INPUT_PREFIX = 'task-inputs'

const pathKey = (field: string) => `${field.replace(/Base64$/, '')}StoragePath`

// Yalnızca gerçekten base64 görsel olan alanlar taşınır. Bu alanlara bazen base64
// yerine URL/dosya yolu düşebiliyor (ör. mannequin.referencePhotoUrl); onları
// decode/encode turundan geçirmek içeriği bozardı — oldukları gibi bırakılırlar.
// Kısa değerler zaten boyut sorunu değil, dokunmaya gerek yok.
const OFFLOAD_MIN_LENGTH = 4 * 1024
const isOffloadableBase64 = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= OFFLOAD_MIN_LENGTH && /^[A-Za-z0-9+/=]+$/.test(value)

/** Task payload'undaki base64 görselleri GCS'e taşır, yerlerine depolama yolu koyar. */
export async function offloadTaskImages(data: any): Promise<any> {
  const userId = data?.userId
  const jobId = data?.jobId
  if (!userId || !jobId) return data // yol üretemiyorsak eski davranış (gömülü base64)

  const storage = getStorage()
  const out: any = { ...data }

  const put = async (name: string, base64: string): Promise<string> => {
    const path = `${TASK_INPUT_PREFIX}/${userId}/${jobId}/${name}`
    await storage.uploadFinal(path, Buffer.from(base64, 'base64'))
    return path
  }

  // Referans dizisi ya tümüyle taşınır ya hiç: sıra ve indeksler korunmalı.
  const refs: unknown[] = Array.isArray(data.referenceImagesBase64) ? data.referenceImagesBase64 : []
  if (refs.length && refs.every(isOffloadableBase64)) {
    out.referenceImageStoragePaths = await Promise.all(
      (refs as string[]).map((b64, i) => put(`ref-${i}`, b64))
    )
    delete out.referenceImagesBase64
  }

  for (const field of SCALAR_IMAGE_FIELDS) {
    const value = data[field]
    if (isOffloadableBase64(value)) {
      out[pathKey(field)] = await put(field.replace(/Base64$/, ''), value)
      delete out[field]
    }
  }

  return out
}

/** Worker tarafı: depolama yollarını tekrar base64 alanlarına çevirir. */
export async function hydrateTaskImages(data: any): Promise<any> {
  if (!data) return data
  const storage = getStorage()
  const out: any = { ...data }
  const get = async (path: string) => (await storage.downloadObject(path)).toString('base64')

  if (Array.isArray(data.referenceImageStoragePaths) && data.referenceImageStoragePaths.length) {
    out.referenceImagesBase64 = await Promise.all(data.referenceImageStoragePaths.map(get))
    delete out.referenceImageStoragePaths
  }

  for (const field of SCALAR_IMAGE_FIELDS) {
    const path = data[pathKey(field)]
    if (typeof path === 'string' && path.length > 0) {
      out[field] = await get(path)
      delete out[pathKey(field)]
    }
  }

  return out
}
