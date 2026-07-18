'use client'

import Link from 'next/link'
import { XCircle, RefreshCw } from 'lucide-react'
import { LogoMark } from '@/components/layout/DashboardLayout'

export default function PaymentFailedPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-10">
          <LogoMark />
          <span className="font-bold text-lg tracking-tight">Posemod</span>
        </Link>
        <div className="w-16 h-16 rounded-2xl bg-danger/12 border border-danger/25 flex items-center justify-center mx-auto mb-6">
          <XCircle size={30} className="text-danger" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Ödeme tamamlanamadı</h1>
        <p className="mt-2 text-ink-muted text-sm">
          Ödemeniz alınamadı ve hesabınızdan ücret çekilmedi. Lütfen tekrar deneyin.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-brand hover:bg-brand-lo text-white font-semibold text-sm transition"
          >
            <RefreshCw size={16} /> Tekrar dene
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center h-11 px-6 rounded-xl bg-elevated border border-line hover:border-line-strong text-ink font-medium text-sm transition"
          >
            Panele dön
          </Link>
        </div>
      </div>
    </div>
  )
}
