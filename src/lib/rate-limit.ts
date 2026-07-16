import { prisma } from './prisma'

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
}

// Sabit-pencere (fixed-window) sayaç — DB tabanlı, Redis YOK.
// Her (key, pencere) için tek satır; atomik increment (upsert).
export async function rateLimit(key: string, limit: number, windowSecs: number): Promise<RateLimitResult> {
  const windowMs = windowSecs * 1000
  const windowStartMs = Math.floor(Date.now() / windowMs) * windowMs
  const windowStart = new Date(windowStartMs)
  const resetAt = new Date(windowStartMs + windowMs)
  try {
    const rec = await prisma.rateLimitWindow.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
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
    return { allowed: true, remaining: limit - 1, resetAt }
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

/** İstek başlıklarından istemci IP'si. */
export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}
