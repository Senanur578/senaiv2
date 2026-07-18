'use client'

import { cn } from '@/lib/cn'

type Tone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger' | 'gold'

const TONES: Record<Tone, string> = {
  brand: 'bg-brand/15 text-brand-hi border-brand/25',
  neutral: 'bg-white/5 text-ink-muted border-white/10',
  success: 'bg-ok/15 text-ok border-ok/25',
  warning: 'bg-warn/15 text-warn border-warn/25',
  danger: 'bg-danger/15 text-danger border-danger/25',
  gold: 'bg-warn/10 text-warn border-warn/20',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: Tone
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
