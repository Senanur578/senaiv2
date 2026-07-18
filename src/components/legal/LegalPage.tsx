'use client'

import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'
import { LogoMark } from '@/components/layout/DashboardLayout'
import { PaymentBar } from '@/components/legal/PaymentBar'

export interface LegalSection {
  id: string
  heading: string
  paragraphs: string[]
}

// Tüm yasal sayfalar için ortak düzen: başlık, içindekiler menüsü, okunur tipografi.
// [KÖŞELİ PARANTEZ] içindeki placeholder'lar otomatik vurgulanır (sonradan doldurulacak).
export function LegalPage({
  title,
  subtitle,
  updated,
  sections,
}: {
  title: string
  subtitle?: string
  updated: string
  sections: LegalSection[]
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Üst bar */}
      <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-xl border-b border-line">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-bold text-lg tracking-tight">Posemod</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition">
            <ArrowLeft size={15} /> Ana sayfa
          </Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 py-12">
        <div className="flex items-center gap-2 text-sm text-ink-faint mb-4">
          <FileText size={15} /> Yasal
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-3 text-ink-muted max-w-2xl">{subtitle}</p>}
        <p className="mt-2 text-xs text-ink-faint">Son güncelleme: {updated}</p>

        <div className="mt-10 grid lg:grid-cols-[220px_1fr] gap-10 items-start">
          {/* İçindekiler */}
          <nav className="hidden lg:block sticky top-24">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">İçindekiler</p>
            <ul className="space-y-1.5">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block text-sm text-ink-muted hover:text-brand-hi transition leading-snug">
                    {i + 1}. {s.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* İçerik */}
          <div className="min-w-0 space-y-9">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="text-lg font-semibold text-ink mb-3">
                  {i + 1}. {s.heading}
                </h2>
                <div className="space-y-3">
                  {s.paragraphs.map((p, j) => (
                    <p key={j} className="text-sm text-ink-muted leading-relaxed">
                      {renderWithPlaceholders(p)}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-line flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
          <Link href="/hakkimizda" className="hover:text-ink transition">Hakkımızda</Link>
          <Link href="/legal/kvkk" className="hover:text-ink transition">KVKK Aydınlatma Metni</Link>
          <Link href="/legal/gizlilik" className="hover:text-ink transition">Gizlilik Politikası</Link>
          <Link href="/legal/kullanim-kosullari" className="hover:text-ink transition">Kullanım Koşulları</Link>
          <Link href="/legal/mesafeli-satis" className="hover:text-ink transition">Mesafeli Satış Sözleşmesi</Link>
          <Link href="/legal/teslimat-iade" className="hover:text-ink transition">Teslimat ve İade</Link>
        </div>

        <div className="mt-8">
          <PaymentBar className="items-start" />
        </div>
      </div>
    </div>
  )
}

// [PLACEHOLDER] kalıplarını vurgula.
function renderWithPlaceholders(text: string): React.ReactNode {
  const parts = text.split(/(\[[^\]]+\])/g)
  return parts.map((part, i) =>
    /^\[[^\]]+\]$/.test(part) ? (
      <span key={i} className="inline-block px-1.5 py-0.5 rounded bg-warn/10 text-warn font-medium text-xs align-baseline">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}
