'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { ButtonLink } from '@/components/ui/Button'
import { LogoMark } from '@/components/layout/DashboardLayout'
import { cn } from '@/lib/cn'

// Public üst menü (landing için).
export function Navbar({
  links,
  loggedIn,
  labels,
}: {
  links: readonly { readonly href: string; readonly label: string }[]
  loggedIn: boolean
  labels: { login: string; signup: string; dashboard: string }
}) {
  const { language, setLanguage } = useLanguage()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-200 border-b',
        scrolled ? 'bg-canvas/80 backdrop-blur-xl border-line' : 'bg-transparent border-transparent',
      )}
    >
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-bold text-lg tracking-tight text-ink">Posemod</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-sm text-ink-muted hover:text-ink transition">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex gap-1 p-1 bg-white/5 border border-line rounded-lg">
            {(['tr', 'en'] as const).map((lng) => (
              <button
                key={lng}
                onClick={() => setLanguage(lng)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition',
                  language === lng ? 'bg-brand text-white' : 'text-ink-muted hover:text-ink',
                )}
              >
                {lng === 'tr' ? '🇹🇷 TR' : '🇬🇧 EN'}
              </button>
            ))}
          </div>

          {loggedIn ? (
            <ButtonLink href="/dashboard" size="sm">
              {labels.dashboard}
            </ButtonLink>
          ) : (
            <>
              <Link href="/login" className="hidden sm:inline text-sm text-ink-muted hover:text-ink transition px-2">
                {labels.login}
              </Link>
              <ButtonLink href="/register" size="sm">
                {labels.signup}
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
