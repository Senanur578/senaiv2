'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import {
  LayoutDashboard,
  Sparkles,
  ShoppingBag,
  Clock,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Zap,
  Menu,
  X,
} from 'lucide-react'
import { Spinner } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, token, loading, logout, refreshCredits } = useAuth()
  const { language, setLanguage, t } = useLanguage()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  const NAV_ITEMS = [
    { label: t.nav.dashboard, href: '/dashboard', icon: LayoutDashboard },
    { label: t.nav.generator, href: '/studio', icon: Sparkles },
    { label: language === 'tr' ? 'E-Ticaret Çekimi' : 'E-Commerce Set', href: '/studio/ecommerce', icon: ShoppingBag },
    { label: t.nav.history, href: '/history', icon: Clock },
    { label: t.nav.mannequins, href: '/mannequins', icon: Users },
    { label: t.nav.pricing, href: '/pricing', icon: CreditCard },
    { label: t.nav.settings, href: '/settings', icon: Settings },
  ]

  useEffect(() => {
    if (!loading && !token) {
      router.push('/login')
    }
  }, [loading, token, router])

  useEffect(() => {
    if (!token) return
    refreshCredits()
    const id = setInterval(() => { refreshCredits() }, 15_000)
    const onFocus = () => refreshCredits()
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', onFocus)
    }
  }, [token, refreshCredits])

  // Rota değişince mobil menüyü kapat.
  useEffect(() => { setMobileOpen(false) }, [pathname])

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  const isActive = (href: string) =>
    href === '/studio'
      ? pathname === '/studio' || (pathname.startsWith('/studio/') && pathname !== '/studio/ecommerce')
      : pathname === href || pathname.startsWith(href + '/')

  const SidebarInner = (
    <>
      <div className="px-5 h-16 flex items-center border-b border-line-soft">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-bold text-ink text-lg tracking-tight">Posemod</span>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
          {language === 'tr' ? 'Menü' : 'Menu'}
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-brand/12 text-brand-hi border border-brand/20'
                  : 'text-ink-muted hover:text-ink hover:bg-white/5 border border-transparent',
              )}
            >
              <Icon size={18} className={active ? 'text-brand-hi' : ''} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-3 border-t border-line-soft space-y-3">
        <div className="flex gap-1 p-1 bg-elevated border border-line rounded-xl">
          {(['tr', 'en'] as const).map((lng) => (
            <button
              key={lng}
              onClick={() => setLanguage(lng)}
              className={cn(
                'flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                language === lng ? 'bg-brand text-white' : 'text-ink-muted hover:text-ink',
              )}
            >
              {lng === 'tr' ? '🇹🇷 TR' : '🇬🇧 EN'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-1 py-1.5">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-hi to-brand-lo flex items-center justify-center text-sm font-bold text-white shrink-0">
            {(user.name ?? user.email)[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-ink truncate">{user.name ?? user.email}</p>
            <p className="text-xs text-ink-faint truncate">{user.email}</p>
          </div>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-ink-muted hover:text-ink hover:bg-white/5 rounded-xl transition"
        >
          <LogOut size={16} />
          {t.common.logout}
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-screen bg-canvas overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 bg-surface border-r border-line flex-col flex-shrink-0">
        {SidebarInner}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-surface border-r border-line flex flex-col animate-[rise_0.25s_ease]">
            {SidebarInner}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-surface/80 backdrop-blur-md border-b border-line flex items-center justify-between px-4 sm:px-6 gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-ink-muted hover:text-ink hover:bg-white/5 transition"
            >
              <Menu size={20} />
            </button>
            <span className="lg:hidden flex items-center gap-2 font-bold text-ink">
              <LogoMark size={22} /> Posemod
            </span>
          </div>

          <Link
            href="/pricing"
            className="flex items-center gap-1.5 bg-warn/10 text-warn border border-warn/20 px-3.5 py-2 rounded-full text-sm font-semibold hover:bg-warn/20 transition"
          >
            <Zap size={14} />
            {user.credits.toFixed(1)} {t.common.credits}
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full animate-[fade-in_0.35s_ease]">{children}</div>
        </main>
      </div>
    </div>
  )
}

// Rafine kamera logo işareti (gradient rozet).
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-hi to-brand-lo shadow-[0_6px_18px_-6px_rgba(139,92,246,0.8)]"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
    </span>
  )
}
