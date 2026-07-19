import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signToken } from '@/lib/auth'
import { hashOtp, timingSafeEqualHex } from '@/lib/otp'
import { authLimiter, clientIp } from '@/lib/rate-limit'
import { isDatabaseUnavailable } from '@/lib/database'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// POST { email, code, name?, termsAccepted? } → kodu doğrula, oturum aç (mevcut {token,user} sözleşmesi).
// Yeni kullanıcı + yasal onay yoksa: kodu TÜKETMEDEN needTerms döner (UI checkbox gösterir, aynı kodla tekrar dener).
export async function POST(request: NextRequest) {
  try {
    const rl = await authLimiter(clientIp(request))
    if (!rl.allowed) {
      return Response.json({ error: 'Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.' }, { status: 429 })
    }

    const { email, code, name, termsAccepted } = await request.json() as {
      email?: string; code?: string; name?: string; termsAccepted?: boolean
    }
    const normEmail = (email || '').trim().toLowerCase()
    const normCode = (code || '').trim()
    if (!EMAIL_RE.test(normEmail) || !/^\d{6}$/.test(normCode)) {
      return Response.json({ error: 'Geçersiz e-posta veya kod' }, { status: 400 })
    }

    const rec = await prisma.loginCode.findFirst({
      where: { email: normEmail, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    }).catch((error) => { if (isDatabaseUnavailable(error)) return null; throw error })

    if (!rec) {
      return Response.json({ error: 'Kod bulunamadı veya süresi doldu. Yeni kod isteyin.' }, { status: 400 })
    }
    if (rec.expiresAt < new Date()) {
      await prisma.loginCode.update({ where: { id: rec.id }, data: { consumedAt: new Date() } }).catch(() => {})
      return Response.json({ error: 'Kodun süresi doldu. Yeni kod isteyin.' }, { status: 400 })
    }
    if (rec.attemptCount >= 5) {
      await prisma.loginCode.update({ where: { id: rec.id }, data: { consumedAt: new Date() } }).catch(() => {})
      return Response.json({ error: 'Çok fazla yanlış deneme. Yeni kod isteyin.' }, { status: 400 })
    }

    const match = timingSafeEqualHex(rec.codeHash, hashOtp(normCode, normEmail))
    if (!match) {
      const next = rec.attemptCount + 1
      await prisma.loginCode.update({
        where: { id: rec.id },
        data: { attemptCount: next, ...(next >= 5 ? { consumedAt: new Date() } : {}) },
      }).catch(() => {})
      return Response.json(
        { error: next >= 5 ? 'Çok fazla yanlış deneme. Kod iptal edildi, yeni kod isteyin.' : 'Kod hatalı. Tekrar deneyin.' },
        { status: 400 },
      )
    }

    // Kod doğru. Kullanıcı var mı?
    let user = await prisma.user.findUnique({ where: { email: normEmail } })

    // Yeni kullanıcı + yasal onay yok → kodu tüketmeden yasal onay iste (aynı kodla tekrar denenebilir).
    if (!user && !termsAccepted) {
      return Response.json({ needTerms: true, error: 'Devam etmek için Kullanım Koşulları ve KVKK Aydınlatma Metni’ni onaylayın.' }, { status: 200 })
    }

    // Başarı → kodu tek kullanımlık olarak tüket.
    await prisma.loginCode.update({ where: { id: rec.id }, data: { consumedAt: new Date() } }).catch(() => {})

    const ip = clientIp(request)
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: normEmail,
          name: (name || '').trim() || null,
          credits: 0,
          emailVerified: true,
          termsAcceptedAt: new Date(),
          lastLoginIp: ip,
          lastLoginAt: new Date(),
        } as any,
      })
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true, lastLoginAt: new Date(), lastLoginIp: ip },
      }).catch(() => {})
    }

    const token = signToken(user.id)
    return Response.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, credits: user.credits },
    })
  } catch {
    return Response.json({ error: 'Doğrulama başarısız. Lütfen tekrar deneyin.' }, { status: 500 })
  }
}
