import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Kamu tanıtım sitesi (posemod-web): self-servis SaaS kapalı. Aşağıdaki uygulama
// route'ları anasayfaya yönlenir (auth/kredi backend kodu SİLİNMEZ, yalnız kamuda
// erişilemez). LOCAL_MODE'da (iki Mac lokal üretim) hepsi açıktır.
const PROTECTED = [
  '/login',
  '/register',
  '/dashboard',
  '/studio',
  '/pricing',
  '/history',
  '/mannequins',
  '/settings',
  '/payment',
  '/talepler',
]

export function middleware(req: NextRequest) {
  // LOCAL_MODE: tüm stüdyo sayfaları açık — yönlendirme yok.
  if (process.env.NEXT_PUBLIC_LOCAL_MODE === 'true' || process.env.LOCAL_MODE === 'true') {
    return NextResponse.next()
  }

  const { pathname } = req.nextUrl
  const blocked = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))
  if (blocked) {
    const url = req.nextUrl.clone()
    url.pathname = '/'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/login/:path*',
    '/register/:path*',
    '/dashboard/:path*',
    '/studio/:path*',
    '/pricing/:path*',
    '/history/:path*',
    '/mannequins/:path*',
    '/settings/:path*',
    '/payment/:path*',
    '/talepler/:path*',
  ],
}
