import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { googleEnabled, pkcePair, randomToken, buildAuthUrl, redirectUriFor, originFromRequest } from '@/lib/googleOauth'

// GET → Google onay ekranına yönlendirir. state + PKCE verifier httpOnly cookie'de saklanır (10 dk).
export async function GET(request: NextRequest) {
  const origin = originFromRequest(request) // proxy arkasında doğru host (x-forwarded-*)
  if (!googleEnabled()) {
    return NextResponse.redirect(`${origin}/login?error=google_unavailable`)
  }
  const state = randomToken(24)
  const { verifier, challenge } = pkcePair()
  const redirectUri = redirectUriFor(request)

  const authUrl = buildAuthUrl({ state, challenge, redirectUri })
  const res = NextResponse.redirect(authUrl)
  // state + verifier'ı imzalı, httpOnly cookie'de tut (verifier ASLA URL'ye konmaz).
  const cookieVal = jwt.sign({ state, verifier, redirectUri }, process.env.JWT_SECRET!, { expiresIn: '10m' })
  res.cookies.set('pm_goauth', cookieVal, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  })
  return res
}
