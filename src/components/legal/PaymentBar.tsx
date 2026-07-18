import { Lock } from 'lucide-react'

// Ödeme güven şeridi — iyzico + Visa/Mastercard + SSL. Public sayfalarda footer'da gösterilir.
export function PaymentBar({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      {/* Üç rozet aynı yükseklikte (h-9) beyaz yuvarlatılmış kutu; logolar dikeyde ortalı,
          yatay kenar boşlukları eşit (px-3). Resmi Visa/Mastercard SVG'leri (public/payment/). */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {/* iyzico ile öde */}
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-3 h-9">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payment/iyzico_ile_ode.svg" alt="iyzico ile öde" className="h-5 w-auto" />
        </span>

        {/* Visa — resmi mavi wordmark (geniş; hizalı görünüm için h-4) */}
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-3 h-9">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payment/visa.svg" alt="Visa" className="h-4 w-auto" />
        </span>

        {/* Mastercard — resmi renkli sembol (kare-benzeri; h-6) */}
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-3 h-9">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payment/mastercard.svg" alt="Mastercard" className="h-6 w-auto" />
        </span>
      </div>
      <p className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
        <Lock size={12} /> 256-bit SSL ile güvenli ödeme
      </p>
    </div>
  )
}
