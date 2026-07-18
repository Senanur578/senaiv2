import { Lock } from 'lucide-react'

// Ödeme güven şeridi — iyzico + Visa/Mastercard + SSL. Public sayfalarda footer'da gösterilir.
export function PaymentBar({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {/* iyzico ile öde — beyaz yuvarlatılmış kutu (koyu zeminde okunaklı) */}
        <span className="inline-flex items-center bg-white rounded-lg px-3 py-1.5 h-9">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/payment/iyzico_ile_ode.svg" alt="iyzico ile öde" className="h-5 w-auto" />
        </span>

        {/* Visa */}
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-3 h-9" aria-label="Visa">
          <svg width="42" height="14" viewBox="0 0 48 16" role="img" aria-hidden="true">
            <text
              x="0"
              y="13"
              fontFamily="Arial, Helvetica, sans-serif"
              fontSize="16"
              fontStyle="italic"
              fontWeight="700"
              letterSpacing="0.5"
              fill="#1434CB"
            >
              VISA
            </text>
          </svg>
        </span>

        {/* Mastercard — çift daire */}
        <span className="inline-flex items-center justify-center bg-white rounded-lg px-3 h-9" aria-label="Mastercard">
          <svg width="38" height="24" viewBox="0 0 38 24" role="img" aria-hidden="true">
            <circle cx="15" cy="12" r="9" fill="#EB001B" />
            <circle cx="23" cy="12" r="9" fill="#F79E1B" />
            <path d="M19 5.2a9 9 0 0 0 0 13.6 9 9 0 0 0 0-13.6z" fill="#FF5F00" />
          </svg>
        </span>
      </div>
      <p className="inline-flex items-center gap-1.5 text-xs text-ink-faint">
        <Lock size={12} /> 256-bit SSL ile güvenli ödeme
      </p>
    </div>
  )
}
