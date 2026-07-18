'use client'

import { Check, Zap } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'

const PLAN_PRICES = ['₺99', '₺249', '₺699']
const PLAN_CREDITS = [50, 150, 500]
const PLAN_POPULAR = [false, true, false]
const PLAN_KEYS = ['starter', 'standard', 'pro'] as const

export default function PricingPage() {
  const { t } = useLanguage()

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-ink mb-2">{t.pricing.title}</h1>
        <p className="text-ink-muted">{t.pricing.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLAN_KEYS.map((key, i) => {
          const plan = t.pricing.plans[key]
          const popular = PLAN_POPULAR[i]!
          return (
            <Card
              key={key}
              className={cn(
                'p-7 relative',
                popular && 'border-brand/60 shadow-[var(--shadow-glow)]',
              )}
            >
              {popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge tone="brand" className="bg-brand text-white border-brand">
                    {t.pricing.popular}
                  </Badge>
                </div>
              )}

              <div className="mb-6">
                <h2 className="text-lg font-bold tracking-tight text-ink mb-1">{plan.name}</h2>
                <div className="flex items-end gap-1 mt-3">
                  <span className="text-3xl font-bold tracking-tight text-ink">{PLAN_PRICES[i]}</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Zap size={14} className="text-warn" />
                  <span className="text-warn text-sm font-medium">{PLAN_CREDITS[i]} {t.common.credits}</span>
                </div>
              </div>

              <ul className="space-y-3 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-ink-muted">
                    <Check size={14} className="text-ok flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                variant={popular ? 'primary' : 'secondary'}
                disabled
                className="w-full"
              >
                {t.pricing.comingSoon}
              </Button>
            </Card>
          )
        })}
      </div>

      <Card className="mt-10 p-6 text-center">
        <p className="text-ink-muted text-sm">
          {t.pricing.footerNote}{' '}
          <span className="text-warn font-medium">{t.pricing.freeCredits}</span>{' '}
          {t.pricing.footerNote2}
        </p>
      </Card>
    </div>
  )
}
