'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Check, Zap } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useAuth } from '@/context/AuthContext'
import { fetchWithAuth } from '@/lib/fetchWithAuth'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Feedback'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Label } from '@/components/ui/Field'
import { Checkbox } from '@/components/ui/Toggle'
import { cn } from '@/lib/cn'

interface CreditPackage {
  id: string
  name: string
  credits: number
  priceTRY: number
  highlight: boolean
}
interface Purchase {
  id: string
  packageName: string
  credits: number
  amountTRY: number
  status: string
  createdAt: string
  paidAt: string | null
}

const fmtTRY = (kurus: number) => `₺${(kurus / 100).toLocaleString('tr-TR')}`

export default function PricingPage() {
  const { t, language } = useLanguage()
  const { token } = useAuth()
  const [packages, setPackages] = useState<CreditPackage[] | null>(null)
  const [paymentsOn, setPaymentsOn] = useState(false)
  const [history, setHistory] = useState<Purchase[]>([])

  // Satın alma modalı state'i
  const [buyPkg, setBuyPkg] = useState<CreditPackage | null>(null)
  const [billing, setBilling] = useState({ fullName: '', phone: '', address: '', city: '' })
  const [contract, setContract] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    fetch('/api/packages')
      .then((r) => r.json())
      .then((d) => { setPackages(d.packages ?? []); setPaymentsOn(!!d.paymentsEnabled) })
      .catch(() => setPackages([]))
  }, [])

  const loadHistory = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetchWithAuth('/api/payment/history', token, { method: 'GET' })
      if (res.ok) { const d = await res.json(); setHistory(d.purchases ?? []) }
    } catch {}
  }, [token])

  useEffect(() => { loadHistory() }, [loadHistory])

  const featuresFor = (pkg: CreditPackage): string[] =>
    language === 'tr'
      ? [`${pkg.credits} kredi`, 'Tüm üretim türleri', pkg.highlight ? 'Öncelikli üretim' : 'ZIP indirme', ...(pkg.highlight ? ['Çoklu referans', 'ZIP indirme'] : [])]
      : [`${pkg.credits} credits`, 'All generation types', pkg.highlight ? 'Priority generation' : 'ZIP download', ...(pkg.highlight ? ['Multi reference', 'ZIP download'] : [])]

  const openBuy = (pkg: CreditPackage) => {
    setBuyPkg(pkg); setContract(false); setModalError('')
  }

  const submitPurchase = async () => {
    if (!buyPkg) return
    if (!contract) { setModalError('Mesafeli Satış Sözleşmesi’ni onaylamanız gerekir'); return }
    const missing = Object.entries(billing).filter(([, v]) => !v.trim()).map(([k]) => k)
    if (missing.length) { setModalError('Lütfen tüm fatura alanlarını doldurun'); return }
    setSubmitting(true); setModalError('')
    try {
      // 1) fatura bilgisini kaydet
      const bres = await fetchWithAuth('/api/user/billing', token, { method: 'POST', body: JSON.stringify(billing) })
      if (!bres.ok) throw new Error('billing')
      // 2) checkout başlat
      const cres = await fetchWithAuth('/api/payment/checkout', token, {
        method: 'POST',
        body: JSON.stringify({ packageId: buyPkg.id, contractAccepted: true }),
      })
      const data = await cres.json()
      if (cres.status === 503) { setModalError('Ödeme sistemi şu anda kapalı. Çok yakında aktif olacak.'); return }
      if (!cres.ok) throw new Error(data.error ?? 'checkout')
      if (data.paymentPageUrl) { window.location.href = data.paymentPageUrl; return }
      setModalError('Ödeme sayfası başlatılamadı')
    } catch {
      setModalError('İşlem başlatılamadı, lütfen tekrar deneyin')
    } finally {
      setSubmitting(false)
    }
  }

  const statusTone = (s: string) => (s === 'PAID' ? 'success' : s === 'FAILED' ? 'danger' : s === 'REFUNDED' ? 'neutral' : 'warning')
  const statusLabel = (s: string) => ({ PAID: 'Ödendi', FAILED: 'Başarısız', REFUNDED: 'İade', PENDING: 'Bekliyor' }[s] ?? s)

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
                  <Badge tone="brand" className="bg-brand text-white border-brand">{t.pricing.popular}</Badge>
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
                    <Check size={14} className="text-ok flex-shrink-0" />{f}
                  </li>
                ))}
              </ul>
              {paymentsOn ? (
                <Button variant={pkg.highlight ? 'primary' : 'secondary'} className="w-full" onClick={() => openBuy(pkg)}>
                  Satın Al
                </Button>
              ) : (
                <Button variant={pkg.highlight ? 'primary' : 'secondary'} disabled className="w-full">
                  {t.pricing.comingSoon}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Satın alma geçmişi */}
      {history.length > 0 && (
        <div className="mt-10">
          <h2 className="text-lg font-semibold text-ink mb-4">Satın alma geçmişi</h2>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-ink-faint border-b border-line">
                    <th className="font-medium px-5 py-3">Tarih</th>
                    <th className="font-medium px-5 py-3">Paket</th>
                    <th className="font-medium px-5 py-3">Tutar</th>
                    <th className="font-medium px-5 py-3">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((p) => (
                    <tr key={p.id} className="border-b border-line-soft last:border-0">
                      <td className="px-5 py-3 text-ink-muted whitespace-nowrap">{new Date(p.createdAt).toLocaleDateString('tr-TR')}</td>
                      <td className="px-5 py-3 text-ink">{p.packageName} <span className="text-ink-faint">· {p.credits} kredi</span></td>
                      <td className="px-5 py-3 text-ink">{fmtTRY(p.amountTRY)}</td>
                      <td className="px-5 py-3"><Badge tone={statusTone(p.status) as 'success' | 'danger' | 'warning' | 'neutral'}>{statusLabel(p.status)}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <Card className="mt-10 p-6 text-center">
        <p className="text-ink-muted text-sm">
          {t.pricing.footerNote}{' '}
          <span className="text-warn font-medium">{t.pricing.freeCredits}</span>{' '}
          {t.pricing.footerNote2}
        </p>
      </Card>

      {/* Satın alma modalı */}
      <Dialog open={!!buyPkg} onClose={() => setBuyPkg(null)} title={buyPkg ? `${buyPkg.name} — ${fmtTRY(buyPkg.priceTRY)}` : ''}>
        {buyPkg && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              {buyPkg.credits} kredi · {fmtTRY(buyPkg.priceTRY)} (KDV dahil). Fatura bilgileriniz güvenli ödeme için gereklidir.
            </p>
            {modalError && (
              <div className="bg-danger/10 border border-danger/25 text-danger text-sm rounded-xl px-3 py-2">{modalError}</div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <Label>Ad Soyad</Label>
                <Input value={billing.fullName} onChange={(e) => setBilling({ ...billing, fullName: e.target.value })} placeholder="Ad Soyad" />
              </div>
              <div>
                <Label>Telefon</Label>
                <Input value={billing.phone} onChange={(e) => setBilling({ ...billing, phone: e.target.value })} placeholder="+90 5xx xxx xx xx" />
              </div>
              <div>
                <Label>Şehir</Label>
                <Input value={billing.city} onChange={(e) => setBilling({ ...billing, city: e.target.value })} placeholder="İstanbul" />
              </div>
              <div className="sm:col-span-2">
                <Label>Adres</Label>
                <Input value={billing.address} onChange={(e) => setBilling({ ...billing, address: e.target.value })} placeholder="Fatura adresi" />
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <Checkbox checked={contract} onChange={setContract} className="mt-0.5" />
              <label className="text-xs text-ink-muted leading-relaxed cursor-pointer" onClick={() => setContract(!contract)}>
                <Link href="/legal/mesafeli-satis" target="_blank" className="text-brand-hi hover:text-brand" onClick={(e) => e.stopPropagation()}>Mesafeli Satış Sözleşmesi</Link>
                {' '}ve Ön Bilgilendirme Formu&apos;nu okudum, onaylıyorum.
              </label>
            </div>

            <Button className="w-full" size="lg" loading={submitting} disabled={!contract} onClick={submitPurchase}>
              Güvenli Ödemeye Geç
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  )
}
