// Kamu tanıtım sitesi /iletisim talep formu. DOSYA YÜKLEME YOK.
// Kayıt: ContactRequest (Neon) + Resend ile info@posemod.com bildirimi.
// Spam koruması: honeypot alanı + IP başına oran sınırı.
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sendContactNotification } from '@/lib/mail'
import { CONTACT_CATEGORIES } from '@/config/categories'

export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function clip(s: unknown, max: number): string {
  return typeof s === 'string' ? s.trim().slice(0, max) : ''
}

export async function POST(request: Request) {
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }

  // Honeypot: botlar gizli `website` alanını doldurur. Doldurulmuşsa başarı taklidi
  // yap (bota ipucu verme), hiçbir şey kaydetme.
  if (typeof body?.website === 'string' && body.website.trim() !== '') {
    return NextResponse.json({ ok: true })
  }

  const ip = clientIp(request)
  const rl = await rateLimit(`contact:${ip}`, 5, 10 * 60) // 5 talep / 10 dk / IP
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Çok fazla talep gönderdiniz. Lütfen biraz sonra tekrar deneyin.' },
      { status: 429 },
    )
  }

  const name = clip(body?.name, 120)
  const phone = clip(body?.phone, 40)
  const email = clip(body?.email, 160)
  const company = clip(body?.company, 160)
  const category = clip(body?.category, 80)
  const message = clip(body?.message, 4000)

  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Lütfen ad soyad girin.' }, { status: 400 })
  }
  if (!phone || phone.replace(/\D/g, '').length < 7) {
    return NextResponse.json({ error: 'Lütfen geçerli bir telefon numarası girin.' }, { status: 400 })
  }
  if (!message || message.length < 5) {
    return NextResponse.json({ error: 'Lütfen kısa bir mesaj yazın.' }, { status: 400 })
  }
  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'E-posta adresi geçersiz.' }, { status: 400 })
  }
  const cat = category && (CONTACT_CATEGORIES as readonly string[]).includes(category) ? category : (category || null)

  try {
    await prisma.contactRequest.create({
      data: {
        name,
        phone,
        email: email || null,
        company: company || null,
        category: cat,
        message,
        ipAddress: ip,
        userAgent: clip(request.headers.get('user-agent'), 300) || null,
        source: 'web',
      },
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[iletisim] DB kayıt hatası:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Talep kaydedilemedi. Lütfen WhatsApp\'tan yazın.' }, { status: 500 })
  }

  // E-posta bildirimi best-effort: başarısız olsa da DB kaydı durur.
  try {
    await sendContactNotification({ name, phone, email, company, category: cat, message })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[iletisim] bildirim e-postası hatası:', err instanceof Error ? err.message : err)
  }

  return NextResponse.json({ ok: true })
}
