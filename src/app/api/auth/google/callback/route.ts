import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'
import { signToken } from '@/lib/auth'
import { googleEnabled, exchangeCode, originFromRequest } from '@/lib/googleOauth'
import { clientIp } from '@/lib/rate-limit'

// GET (Google redirect) → kodu doğrula, hesabı eşleştir/oluştur, JWT üret, istemci köprü sayfasına yönlendir.
export async function GET(request: NextRequest) {
  const origin = originFromRequest(request) // proxy arkasında doğru host (x-forwarded-*)
  const fail = (reason: string) => NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(reason)}`)

  try {
    if (!googleEnabled()) return fail('google_unavailable')

    const url = new URL(request.url)
    const code = url.searchParams.get('code')
    const state = url.searchParams.get('state')
    const oauthErr = url.searchParams.get('error')
    if (oauthErr) return fail('google_cancelled')
    if (!code || !state) return fail('google_bad_response')

    const cookie = request.cookies.get('pm_goauth')?.value
    if (!cookie) return fail('google_state_missing')
    let parsed: { state: string; verifier: string; redirectUri: string }
    try {
      parsed = jwt.verify(cookie, process.env.JWT_SECRET!) as any
    } catch {
      return fail('google_state_invalid')
    }
    if (parsed.state !== state) return fail('google_state_mismatch')

    const profile = await exchangeCode({ code, redirectUri: parsed.redirectUri, verifier: parsed.verifier })
    if (!profile.emailVerified) return fail('google_email_unverified')

    // Hesap eşleştirme: googleId → email → yeni. Aynı e-posta varsa AYNI hesaba bağla (çift hesap yok).
    const ip = clientIp(request)
    let user = await prisma.user.findUnique({ where: { googleId: profile.sub } })
    if (!user) {
      const byEmail = await prisma.user.findUnique({ where: { email: profile.email } })
      if (byEmail) {
        user = await prisma.user.update({
          where: { id: byEmail.id },
          data: {
            googleId: profile.sub,
            emailVerified: true,
            name: byEmail.name ?? profile.name,
            avatarUrl: byEmail.avatarUrl ?? profile.picture,
            lastLoginAt: new Date(),
            lastLoginIp: ip,
          },
        })
      } else {
        user = await prisma.user.create({
          data: {
            email: profile.email,
            name: profile.name,
            googleId: profile.sub,
            avatarUrl: profile.picture,
            credits: 0,
            emailVerified: true,
            termsAcceptedAt: new Date(), // Google ile ilk giriş = onay (KVKK/koşullar akışta gösterilir)
            lastLoginAt: new Date(),
            lastLoginIp: ip,
          } as any,
        })
      }
    } else {
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), lastLoginIp: ip } }).catch(() => {})
    }

    const token = signToken(user.id)
    const u = { id: user.id, name: user.name, email: user.email, credits: user.credits }
    // Sunucu OAuth → istemci localStorage köprüsü. Token'ı fragment'ta (#) taşı (sunucu loglarına düşmez).
    const frag = `token=${encodeURIComponent(token)}&user=${encodeURIComponent(JSON.stringify(u))}`
    const res = NextResponse.redirect(`${origin}/auth/callback#${frag}`)
    res.cookies.set('pm_goauth', '', { path: '/', maxAge: 0 }) // handshake cookie temizle
    return res
  } catch {
    return fail('google_failed')
  }
}
