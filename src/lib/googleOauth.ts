import crypto from 'crypto'

// Google OAuth (Authorization Code + PKCE). NextAuth yok — elle, mevcut JWT oturumuyla uyumlu.
// Anahtar yoksa devre dışı (buton gizli, endpoint /login'e yönlendirir). Uygulama çökmez.

export function googleEnabled(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

function b64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function randomToken(bytes = 32): string {
  return b64url(crypto.randomBytes(bytes))
}

// PKCE: verifier (gizli) + challenge (S256). Verifier httpOnly cookie'de saklanır.
export function pkcePair(): { verifier: string; challenge: string } {
  const verifier = randomToken(32)
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest())
  return { verifier, challenge }
}

// İsteğin geldiği origin (proxy arkasında x-forwarded-*). Redirect URI Google console'da kayıtlı olmalı.
export function originFromRequest(request: Request): string {
  const h = request.headers
  const proto = h.get('x-forwarded-proto') || 'https'
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000'
  return `${proto}://${host}`
}

export function redirectUriFor(request: Request): string {
  return `${originFromRequest(request)}/api/auth/google/callback`
}

export function buildAuthUrl(params: { state: string; challenge: string; redirectUri: string }): string {
  const u = new URL(AUTH_URL)
  u.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID!)
  u.searchParams.set('redirect_uri', params.redirectUri)
  u.searchParams.set('response_type', 'code')
  u.searchParams.set('scope', 'openid email profile')
  u.searchParams.set('state', params.state)
  u.searchParams.set('code_challenge', params.challenge)
  u.searchParams.set('code_challenge_method', 'S256')
  u.searchParams.set('access_type', 'online')
  u.searchParams.set('prompt', 'select_account')
  return u.toString()
}

export interface GoogleProfile { sub: string; email: string; emailVerified: boolean; name: string | null; picture: string | null }

// Kodu token'a çevir + id_token'dan profil çıkar (Google'dan TLS + client_secret ile alındığı için güvenilir).
export async function exchangeCode(params: { code: string; redirectUri: string; verifier: string }): Promise<GoogleProfile> {
  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    code: params.code,
    grant_type: 'authorization_code',
    redirect_uri: params.redirectUri,
    code_verifier: params.verifier,
  })
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })
  if (!res.ok) {
    const txt = await res.text().catch(() => '')
    throw new Error(`google_token_${res.status}: ${txt.slice(0, 160)}`)
  }
  const data = await res.json() as { id_token?: string; access_token?: string }
  if (!data.id_token) throw new Error('google_no_id_token')
  const payloadPart = data.id_token.split('.')[1]
  if (!payloadPart) throw new Error('google_bad_id_token')
  const payload = JSON.parse(Buffer.from(payloadPart, 'base64').toString('utf8')) as {
    sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string
  }
  if (!payload.email) throw new Error('google_no_email')
  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: payload.email_verified !== false,
    name: payload.name ?? null,
    picture: payload.picture ?? null,
  }
}
