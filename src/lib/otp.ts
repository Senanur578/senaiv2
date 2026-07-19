import crypto from 'crypto'

// Düz OTP kodu ASLA saklanmaz — yalnız hash. Pepper = JWT_SECRET (sunucu sırrı).
const PEPPER = process.env.JWT_SECRET || 'dev-pepper-change-me'

// 6 haneli kriptografik kod (000000–999999).
export function generateOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0')
}

export function hashOtp(code: string, email: string): string {
  return crypto.createHash('sha256').update(`${code}:${email.toLowerCase()}:${PEPPER}`).digest('hex')
}

// Zamanlama-güvenli hex karşılaştırma (timing attack'a karşı).
export function timingSafeEqualHex(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a, 'hex')
    const bb = Buffer.from(b, 'hex')
    if (ab.length !== bb.length) return false
    return crypto.timingSafeEqual(ab, bb)
  } catch {
    return false
  }
}
