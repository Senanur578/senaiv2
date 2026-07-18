'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Zap, Sparkles, Users, Image as ImageIcon, Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'

interface Generation {
  id: string
  jobId: string
  type: string
  status: string
  productName: string | null
  outputUrls: string[]
  createdAt: string
}

export default function DashboardPage() {
  const { user, token, refreshCredits } = useAuth()
  const { t } = useLanguage()
  const [recent, setRecent] = useState<Generation[]>([])

  const QUICK_ACTIONS = [
    { key: 'quickSet', href: '/studio/quick-set', icon: Sparkles },
    { key: 'mannequin', href: '/studio/mannequin', icon: Users },
    { key: 'removeBg', href: '/studio/remove-bg', icon: Trash2 },
    { key: 'ecommerce', href: '/studio/ecommerce', icon: ShoppingBag },
  ] as const

  const fetchRecent = useCallback(async () => {
    if (!token) return
    const res = await fetch('/api/history', { headers: { Authorization: `Bearer ${token}` } })
    if (res.ok) {
      const data = await res.json()
      setRecent(data.generations.slice(0, 5))
    }
  }, [token])

  useEffect(() => {
    fetchRecent()
    refreshCredits()
  }, [fetchRecent, refreshCredits])

  const getStatusLabel = (status: string) => {
    if (status === 'completed') return t.dashboard.status.completed
    if (status === 'failed') return t.dashboard.status.failed
    return t.dashboard.status.processing
  }

  const getTypeLabel = (type: string) =>
    t.dashboard.typeLabels[type as keyof typeof t.dashboard.typeLabels] ?? type

  const statusTone = (s: string) => (s === 'completed' ? 'success' : s === 'failed' ? 'danger' : 'warning')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink tracking-tight">
          {t.dashboard.welcome}, {user?.name ?? user?.email} 👋
        </h1>
        <p className="text-ink-muted mt-1">{t.dashboard.subtitle}</p>
      </div>

      {/* Kredi kartı */}
      <div className="relative overflow-hidden rounded-2xl border border-brand/25 bg-gradient-to-br from-brand/15 to-brand-deep/5 p-6">
        <div className="absolute -top-16 -right-10 w-52 h-52 bg-brand/20 rounded-full blur-[90px]" />
        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Zap className="text-warn" size={18} />
              <span className="text-ink-muted text-sm">{t.dashboard.currentCredits}</span>
            </div>
            <p className="text-4xl font-bold text-ink">{user?.credits.toFixed(1)}</p>
            <p className="text-brand-hi text-sm mt-1">{t.common.credits}</p>
          </div>
          <ButtonLink href="/pricing" size="md">
            {t.dashboard.buyCredits}
            <ArrowRight size={16} />
          </ButtonLink>
        </div>
      </div>

      {/* Hızlı erişim */}
      <div>
        <h2 className="text-lg font-semibold text-ink mb-4">{t.dashboard.quickAccess}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon
            const info = t.dashboard.quickActions[action.key]
            return (
              <Link key={action.href} href={action.href} className="group">
                <Card interactive className="p-5 h-full">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center shrink-0">
                      <Icon size={19} className="text-brand-hi" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-ink group-hover:text-brand-hi transition">{info.label}</p>
                      <p className="text-xs text-ink-faint mt-0.5">{info.desc}</p>
                      <p className="text-xs text-warn mt-1.5">{info.cost}</p>
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Son üretimler */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-ink">{t.dashboard.recentGenerations}</h2>
          <Link href="/history" className="text-sm text-brand-hi hover:text-brand transition">
            {t.dashboard.seeAll}
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState icon={ImageIcon} title={t.dashboard.noGenerations} />
        ) : (
          <div className="space-y-2.5">
            {recent.map((gen) => (
              <Card key={gen.id} className="p-4 flex items-center gap-4">
                {gen.outputUrls[0] ? (
                  <img src={gen.outputUrls[0]} alt="" className="w-12 h-12 object-cover rounded-lg border border-line" />
                ) : (
                  <div className="w-12 h-12 bg-elevated border border-line rounded-lg flex items-center justify-center">
                    <ImageIcon size={16} className="text-ink-faint" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-ink font-medium truncate">{gen.productName ?? t.common.untitled}</p>
                  <p className="text-xs text-ink-faint">
                    {getTypeLabel(gen.type)} • {new Date(gen.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge tone={statusTone(gen.status) as 'success' | 'danger' | 'warning'}>
                  {getStatusLabel(gen.status)}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
