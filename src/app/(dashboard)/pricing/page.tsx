'use client'

import { useEffect, useState } from 'react'
import { Check, Zap } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'

interface CreditPackage {
  id: string
  name: string
  credits: number
  priceTRY: number
  highlight: boolean
}

const fmtTRY = (kurus: number) => `₺${(kurus / 100).toLocaleString('tr-TR')}`

export default function PricingPage() {
  const { t, language } = useLanguage()
  const [packages, setPackages] = useState<CreditPackage[] | null>(null)

  useEffect(() => {
    fetch('/api/packages')
      .then((r) => r.json())
      .then((d) => setPackages(d.packages ?? []))
      .catch(() => setPackages([]))
  }, [])

  const featuresFor = (pkg: CreditPackage): string[] =>
    language === 'tr'
      ? [`${pkg.credits} kredi`, 'Tüm üretim türleri', pkg.highlight ? 'Öncelikli üretim' : 'ZIP indirme', ...(pkg.highlight ? ['Çoklu referans', 'ZIP indirme'] : [])]
      : [`${pkg.credits} credits`, 'All generation types', pkg.highlight ? 'Priority generation' : 'ZIP download', ...(pkg.highlight ? ['Multi reference', 'ZIP download'] : [])]

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-ink mb-2">{t.pricing.title}</h1>
        <p className="text-ink-muted">{t.pricing.subtitle}</p>
      </div>

      {packages === null ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg) => (
            <Card key={pkg.id} className={cn('p-7 relative', pkg.highlight && 'border-brand/60 shadow-[var(--shadow-glow)]')}>
              {pkg.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge tone="brand" className="bg-brand text-white border-brand">
                    {t.pricing.popular}
                  </Badge>
                </div>
              )}

              <div className="mb-6">
                <h2 className="text-lg font-bold tracking-tight text-ink mb-1">{pkg.name}</h2>
                <div className="flex items-end gap-1 mt-3">
                  <span className="text-3xl font-bold tracking-tight text-ink">{fmtTRY(pkg.priceTRY)}</span>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Zap size={14} className="text-warn" />
                  <span className="text-warn text-sm font-medium">{pkg.credits} {t.common.credits}</span>
                </div>
              </div>

              <ul className="space-y-3 mb-6">
                {featuresFor(pkg).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-ink-muted">
                    <Check size={14} className="text-ok flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button variant={pkg.highlight ? 'primary' : 'secondary'} disabled className="w-full">
                {t.pricing.comingSoon}
              </Button>
            </Card>
          ))}
        </div>
      )}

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
