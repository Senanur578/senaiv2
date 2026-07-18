'use client'

import Link from 'next/link'
import { Sparkles, Users, Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export default function StudioPage() {
  const { t } = useLanguage()

  const MODULES = [
    { key: 'quickSet', href: '/studio/quick-set', icon: Sparkles },
    { key: 'mannequin', href: '/studio/mannequin', icon: Users },
    { key: 'removeBg', href: '/studio/remove-bg', icon: Trash2 },
    { key: 'ecommerce', href: '/studio/ecommerce', icon: ShoppingBag },
  ] as const

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink tracking-tight mb-2">{t.studio.title}</h1>
      <p className="text-ink-muted mb-8">{t.studio.subtitle}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {MODULES.map((mod) => {
          const Icon = mod.icon
          const info = t.studio.modules[mod.key]
          return (
            <Link key={mod.href} href={mod.href} className="group">
              <Card interactive className="p-6 h-full relative">
                {info.badge && (
                  <span className="absolute top-5 right-5">
                    <Badge tone="brand">{info.badge}</Badge>
                  </span>
                )}
                <div className="w-12 h-12 bg-brand/12 border border-brand/20 rounded-xl flex items-center justify-center mb-4">
                  <Icon size={22} className="text-brand-hi" />
                </div>
                <h2 className="text-lg font-semibold text-ink group-hover:text-brand-hi transition mb-2">
                  {info.label}
                </h2>
                <p className="text-sm text-ink-muted mb-4">{info.desc}</p>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-warn font-medium">{info.cost}</p>
                  <ArrowRight size={16} className="text-ink-faint group-hover:text-brand-hi group-hover:translate-x-0.5 transition-all" />
                </div>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
