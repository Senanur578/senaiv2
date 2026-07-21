import { prisma } from './prisma'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
}

// Sabit-pencere (fixed-window) sayaç — DB tabanlı, Redis YOK.
// Her (key, pencere) için tek satır; atomik increment (upsert).
export async function rateLimit(
  key: string,
  limit: number,
  windowSecs: number,
  increment = 1
): Promise<RateLimitResult> {
  const windowMs = windowSecs * 1000
  const windowStartMs = Math.floor(Date.now() / windowMs) * windowMs
  const windowStart = new Date(windowStartMs)
  const resetAt = new Date(windowStartMs + windowMs)
  try {
    const rec = await prisma.rateLimitWindow.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: increment },
      update: { count: { increment } },
    })
    // Fırsatçı temizlik: tabloyu şişirmemek için ara sıra eski pencereleri sil.
    if (Math.random() < 0.01) {
      await prisma.rateLimitWindow
        .deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } })
        .catch(() => {})
    }
    return { allowed: rec.count <= limit, remaining: Math.max(0, limit - rec.count), resetAt }
  } catch {
    // DB erişilemezse fail-open (istek geçer).
    return { allowed: true, remaining: limit - increment, resetAt }
  }
}

/** 60 istek / dakika / IP */
export function apiLimiter(ip: string) {
  return rateLimit(`api:${ip}`, 60, 60)
}
/** 10 giriş denemesi / dakika / IP */
export function authLimiter(ip: string) {
  return rateLimit(`auth:${ip}`, 10, 60)
}
/** 30 üretim / dakika / kullanıcı */
export function generationLimiter(userId: string) {
  return rateLimit(`gen:${userId}`, 30, 60)
}

/**
 * Günlük GLOBAL görsel tavanı — maliyet sigortası. Vertex harcaması bu tavanla
 * sınırlı kalır (kaçak döngü / kötüye kullanım senaryosu). DAILY_GENERATION_CAP
 * env'i ile ayarlanır, varsayılan 100 görsel/gün. Sayaç istek değil GÖRSEL sayar:
 * 6 kareli set 6 birim düşer.
 */
export function dailyImageCap(images: number) {
  const cap = Number(process.env.DAILY_GENERATION_CAP ?? 100)
  return rateLimit('gencap:global', cap, 24 * 60 * 60, Math.max(1, images))
}

/** İstek başlıklarından istemci IP'si. */
export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}
