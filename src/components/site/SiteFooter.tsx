import Link from 'next/link'
import { Camera } from 'lucide-react'

const WHATSAPP_HREF = `https://wa.me/905307240834?text=${encodeURIComponent('Merhaba, ürün çekimi için bilgi almak istiyorum')}`

function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-hi to-brand-lo shadow-[0_6px_18px_-6px_rgba(139,92,246,0.8)]"
      style={{ width: size, height: size }}
    >
      <Camera size={size * 0.58} color="white" strokeWidth={2} />
    </span>
  )
}

const SITE_LINKS = [
  { href: '/', label: 'Anasayfa' },
  { href: '/hakkimizda', label: 'Hakkımızda' },
  { href: '/iletisim', label: 'İletişim' },
]

const LEGAL_LINKS = [
  { href: '/legal/kvkk', label: 'KVKK Aydınlatma Metni' },
  { href: '/legal/gizlilik', label: 'Gizlilik Politikası' },
  { href: '/legal/kullanim-kosullari', label: 'Kullanım Koşulları' },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface/40">
      <div className="max-w-6xl mx-auto px-5 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {/* Marka */}
        <div className="lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <LogoMark size={26} />
            <span className="font-bold tracking-tight">Posemod</span>
          </div>
          <p className="mt-3 text-sm text-ink-faint max-w-xs leading-relaxed">
            E-ticaret ve pazaryeri satıcıları için ürün fotoğraflarınızı stüdyo kalitesinde görsellere dönüştürüyoruz.
          </p>
        </div>

        {/* Site */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">Site</p>
          <ul className="space-y-2 text-sm">
            {SITE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink-muted hover:text-ink transition">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Yasal */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">Yasal</p>
          <ul className="space-y-2 text-sm">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink-muted hover:text-ink transition">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* İletişim */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">İletişim</p>
          <ul className="space-y-2 text-sm">
            <li>
              <a href="mailto:info@posemod.com" className="text-ink-muted hover:text-ink transition">info@posemod.com</a>
            </li>
            <li>
              <a href="tel:+905307240834" className="text-ink-muted hover:text-ink transition">+90 530 724 08 34</a>
            </li>
            <li>
              <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className="text-ink-muted hover:text-ink transition">WhatsApp</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 py-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-faint">© 2026 Posemod</p>
          <p className="text-xs text-ink-faint">Senanur Aydın (şahıs işletmesi) · Bakırköy/İstanbul</p>
        </div>
      </div>
    </footer>
  )
}
