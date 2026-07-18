'use client'

import { cn } from '@/lib/cn'

// CSS-only tooltip (group-hover). Erişilebilir label için title fallback.
export function Tooltip({
  label,
  side = 'top',
  children,
  className,
}: {
  label: React.ReactNode
  side?: 'top' | 'bottom'
  children: React.ReactNode
  className?: string
}) {
  return (
    <span className={cn('relative inline-flex group/tt', className)}>
      {children}
      <span
        className={cn(
          'pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 whitespace-nowrap',
          'px-2.5 py-1.5 rounded-lg bg-overlay border border-line text-xs text-ink shadow-[var(--shadow-pop)]',
          'opacity-0 scale-95 transition-all duration-150 group-hover/tt:opacity-100 group-hover/tt:scale-100',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
        )}
      >
        {label}
      </span>
    </span>
  )
}
