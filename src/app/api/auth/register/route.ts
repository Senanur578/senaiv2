import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, signToken } from '@/lib/auth'
import { isDatabaseUnavailable } from '@/lib/database'
import { createDevUser, getDevUserByEmail } from '@/lib/devStore'

// Güvenlik yamaları:
// - Yeni kayıt 0 kredi alır (ücretsiz kredi istismarı önlenir).
// - E-posta format kontrolü + şifre minimum uzunluk.
// - Kayıt rate limit: aynı IP'den son 1 saatte en fazla N kayıt (DB tabanlı, Redis'siz).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REGISTER_MAX_PER_IP_PER_HOUR = 3

function clientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, termsAccepted } = await request.json() as {
      name: string
      email: string
      password: string
      termsAccepted?: boolean
    }
    const normEmail = (email || '').trim().toLowerCase()

    if (!normEmail || !password) {
      return Response.json({ error: 'Email ve şifre zorunludur' }, { status: 400 })
    }
    if (!termsAccepted) {
      return Response.json({ error: 'Kullanım Koşulları ve KVKK Aydınlatma Metni’ni onaylamalısınız' }, { status: 400 })
    }
    if (!EMAIL_RE.test(normEmail)) {
      return Response.json({ error: 'Geçerli bir e-posta adresi girin' }, { status: 400 })
    }
    if (password.length < 8) {
      return Response.json({ error: 'Şifre en az 8 karakter olmalıdır' }, { status: 400 })
    }

    const ip = clientIp(request)

    // Kayıt rate limit (DB tabanlı, Redis bağımsız).
    try {
      const since = new Date(Date.now() - 60 * 60 * 1000)
      const recent = await prisma.user.count({ where: { createdAt: { gte: since }, lastLoginIp: ip } })
      if (ip !== 'unknown' && recent >= REGISTER_MAX_PER_IP_PER_HOUR) {
        return Response.json({ error: 'Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin.' }, { status: 429 })
      }
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error
    }

    let existing = null
    try {
      existing = await prisma.user.findUnique({ where: { email: normEmail } })
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        existing = await getDevUserByEmail(normEmail)
      } else {
        throw error
      }
    }
    if (existing) {
      return Response.json({ error: 'Bu email zaten kayıtlı' }, { status: 409 })
    }

    const passwordHash = await hashPassword(password)
    const user = await (async () => {
      try {
        return await prisma.user.create({
          data: { name, email: normEmail, passwordHash, credits: 0, lastLoginIp: ip, termsAcceptedAt: new Date() } as any,
        })
      } catch (error) {
        if (isDatabaseUnavailable(error)) {
          return createDevUser({ name, email: normEmail, passwordHash, credits: 0 })
        }
        throw error
      }
    })()

    const token = signToken(user.id)
    return Response.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, credits: user.credits },
    })
  } catch {
    return Response.json({ error: 'Sunucu hatası' }, { status: 500 })
  }
}
