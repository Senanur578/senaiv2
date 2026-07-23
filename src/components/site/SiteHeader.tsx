'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Camera, Menu, X } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'

const WHATSAPP_HREF = `https://wa.me/905307240834?text=${encodeURIComponent('Merhaba, ürün çekimi için bilgi almak istiyorum')}`

const NAV_LINKS = [
  { href: '/#nasil', label: 'Nasıl çalışır' },
  { href: '/#hizmetler', label: 'Hizmetler' },
  { href: '/#ornekler', label: 'Örnekler' },
  { href: '/#sss', label: 'SSS' },
  { href: '/hakkimizda', label: 'Hakkımızda' },
]

// Küçük, bağımsız logo (DashboardLayout'a bağlı değil).
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-hi to-brand-lo shadow-[0_6px_18px_-6px_rgba(139,92,246,0.8)]"
      style={{ width: size, height: size }}
    >
      <Camera size={size * 0.58} color="white" strokeWidth={2} />
    </span>
  )
}

export function SiteHeader() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-xl border-b border-line">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0" onClick={() => setOpen(false)}>
          <LogoMark />
          <span className="font-bold text-lg tracking-tight">Posemod</span>
        </Link>

        {/* Masaüstü nav */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-ink-muted hover:text-ink transition">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:block">
            <ButtonLink href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
              WhatsApp
            </ButtonLink>
          </div>
          <ButtonLink href="/iletisim" variant="primary" size="sm">
            İletişim
          </ButtonLink>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg text-ink-muted hover:text-ink hover:bg-white/5 transition"
            aria-label="Menü"
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobil nav */}
      {open && (
        <nav className="md:hidden border-t border-line bg-canvas/95 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-5 py-3 flex flex-col">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2.5 text-sm text-ink-muted hover:text-ink transition"
              >
                {l.label}
              </Link>
            ))}
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="py-2.5 text-sm text-ink-muted hover:text-ink transition sm:hidden"
            >
              WhatsApp
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}
