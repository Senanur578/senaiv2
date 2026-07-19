import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { generateOtp, hashOtp } from '@/lib/otp'
import { mailEnabled, sendOtpEmail } from '@/lib/mail'
import { isDatabaseUnavailable } from '@/lib/database'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// POST { email } → e-postaya tek kullanımlık 6 haneli kod gönderir.
// Var olmayan e-postaya da gönderilir (doğrulamada hesap oluşur); varlık sızdırılmaz.
export async function POST(request: NextRequest) {
  try {
    if (!mailEnabled()) {
      return Response.json({ error: 'E-posta ile kod gönderimi şu an kullanılamıyor.', code: 'MAIL_DISABLED' }, { status: 503 })
    }
    const { email } = await request.json() as { email?: string }
    const normEmail = (email || '').trim().toLowerCase()
    if (!EMAIL_RE.test(normEmail)) {
      return Response.json({ error: 'Geçerli bir e-posta adresi girin' }, { status: 400 })
    }

    // Rate limit: aynı e-posta 60 sn'de 1, saatte 5; ayrıca IP başına saatte 20.
    const perMin = await rateLimit(`otp:min:${normEmail}`, 1, 60)
    if (!perMin.allowed) {
      return Response.json({ error: 'Çok sık kod istediniz. Lütfen biraz bekleyin.', code: 'RATE_LIMIT' }, { status: 429 })
    }
    const perHour = await rateLimit(`otp:hour:${normEmail}`, 5, 3600)
    if (!perHour.allowed) {
      return Response.json({ error: 'Saatlik kod isteği limitine ulaşıldı. Daha sonra tekrar deneyin.', code: 'RATE_LIMIT' }, { status: 429 })
    }
    const perIp = await rateLimit(`otp:ip:${clientIp(request)}`, 20, 3600)
    if (!perIp.allowed) {
      return Response.json({ error: 'Çok fazla istek. Lütfen daha sonra tekrar deneyin.', code: 'RATE_LIMIT' }, { status: 429 })
    }

    const code = generateOtp()
    const codeHash = hashOtp(code, normEmail)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    try {
      const user = await prisma.user.findUnique({ where: { email: normEmail }, select: { id: true } }).catch(() => null)
      // Önceki aktif kodları iptal et → aynı anda tek geçerli kod.
      await prisma.loginCode.updateMany({ where: { email: normEmail, consumedAt: null }, data: { consumedAt: new Date() } })
      await prisma.loginCode.create({ data: { email: normEmail, userId: user?.id ?? null, codeHash, expiresAt } })
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error
      return Response.json({ error: 'Servis geçici olarak kullanılamıyor.' }, { status: 503 })
    }

    await sendOtpEmail(normEmail, code) // kod ASLA loglanmaz

    return Response.json({ ok: true, expiresInSec: 600 })
  } catch {
    return Response.json({ error: 'Kod gönderilemedi. Lütfen tekrar deneyin.' }, { status: 500 })
  }
}
