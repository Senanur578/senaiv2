'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Zap, ArrowRight } from 'lucide-react'
import { LogoMark } from '@/components/layout/DashboardLayout'

export default function PaymentSuccessPage() {
  const [credits, setCredits] = useState<number | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('ps_token')
    if (!token) return
    fetch('/api/credits/balance', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCredits(d.credits))
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-10">
          <LogoMark />
          <span className="font-bold text-lg tracking-tight">Posemod</span>
        </Link>
        <div className="w-16 h-16 rounded-2xl bg-ok/12 border border-ok/25 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={30} className="text-ok" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Ödemeniz alındı</h1>
        <p className="mt-2 text-ink-muted text-sm">Krediniz hesabınıza tanımlandı. Hemen üretime başlayabilirsiniz.</p>

        {credits !== null && (
          <div className="mt-6 inline-flex items-center gap-2 bg-warn/10 border border-warn/20 text-warn px-4 py-2.5 rounded-xl">
            <Zap size={16} />
            <span className="font-semibold">{credits.toFixed(1)} kredi</span>
            <span className="text-ink-muted text-sm">güncel bakiye</span>
          </div>
        )}

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/studio/ecommerce"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-brand hover:bg-brand-lo text-white font-semibold text-sm transition"
          >
            Üretime başla <ArrowRight size={16} />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center h-11 px-6 rounded-xl bg-elevated border border-line hover:border-line-strong text-ink font-medium text-sm transition"
          >
            Krediler
          </Link>
        </div>
      </div>
    </div>
  )
}
