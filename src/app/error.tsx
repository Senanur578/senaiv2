'use client'

import { useEffect } from 'react'
import { AlertCircle } from 'lucide-react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center px-5">
      <div className="text-center max-w-md">
        <div className="w-14 h-14 rounded-2xl bg-danger/10 border border-danger/25 flex items-center justify-center mx-auto mb-5">
          <AlertCircle size={26} className="text-danger" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Bir şeyler ters gitti</h1>
        <p className="mt-2 text-ink-muted text-sm">
          Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.
        </p>
        <button
          onClick={reset}
          className="inline-flex items-center justify-center mt-7 h-11 px-6 rounded-xl bg-brand hover:bg-brand-lo text-white font-semibold text-sm transition"
        >
          Tekrar dene
        </button>
      </div>
    </div>
  )
}
