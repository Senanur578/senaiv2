'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { LogoMark } from '@/components/layout/DashboardLayout'

// Auth sayfaları için split layout: sol form, sağ marka/görsel panel.
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  const { language } = useLanguage()
  const bullets =
    language === 'tr'
      ? ['Satışa hazır 6 kareli ürün seti', 'Ürün rengi ve deseni korunur', 'Manken, model ve stüdyo çekimleri']
      : ['Ready-to-sell 6-frame product set', 'Product color & pattern preserved', 'Mannequin, model and studio shots']

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-canvas">
      {/* Sol: form */}
      <div className="flex flex-col justify-center px-6 sm:px-12 py-12">
        <div className="w-full max-w-sm mx-auto animate-[rise_0.4s_ease]">
          <Link href="/" className="flex items-center gap-2.5 mb-10">
            <LogoMark />
            <span className="text-xl font-bold tracking-tight text-ink">Posemod</span>
          </Link>
          <h1 className="text-2xl font-bold text-ink mb-1.5 tracking-tight">{title}</h1>
          <p className="text-ink-muted text-sm mb-7">{subtitle}</p>
          {children}
        </div>
      </div>

      {/* Sağ: marka paneli (mobilde gizli) */}
      <div className="hidden lg:flex relative overflow-hidden border-l border-line bg-surface items-center justify-center p-12">
        <div className="absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[520px] h-[520px] bg-brand/20 rounded-full blur-[130px]" />
        <div className="relative max-w-md">
          <div className="grid grid-cols-3 gap-3 mb-10">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] rounded-xl border border-line bg-gradient-to-br from-elevated to-overlay"
                style={{
                  backgroundImage: `radial-gradient(90px 120px at 50% 30%, rgba(139,92,246,${0.15 + (i % 3) * 0.06}), transparent 70%)`,
                }}
              />
            ))}
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            {language === 'tr' ? 'Ürün fotoğrafçılığını dakikalar içinde çözün.' : 'Solve product photography in minutes.'}
          </h2>
          <ul className="mt-6 space-y-3">
            {bullets.map((b) => (
              <li key={b} className="flex items-center gap-2.5 text-sm text-ink-muted">
                <span className="w-5 h-5 rounded-full bg-brand/15 border border-brand/25 flex items-center justify-center shrink-0">
                  <Check size={12} className="text-brand-hi" />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
