import Link from 'next/link'
import { LogoMark } from '@/components/layout/DashboardLayout'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
      <div className="text-center max-w-md">
        <div className="flex justify-center mb-6">
          <LogoMark size={48} />
        </div>
        <p className="text-6xl font-bold text-gradient tracking-tight">404</p>
        <h1 className="mt-4 text-xl font-semibold">Sayfa bulunamadı</h1>
        <p className="mt-2 text-ink-muted text-sm">
          Aradığınız sayfa taşınmış veya hiç var olmamış olabilir.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center mt-7 h-11 px-6 rounded-xl bg-brand hover:bg-brand-lo text-white font-semibold text-sm transition"
        >
          Ana sayfaya dön
        </Link>
      </div>
    </div>
  )
}
