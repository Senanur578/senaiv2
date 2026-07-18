'use client'

import { cn } from '@/lib/cn'

// Basit segment/tab kontrolü — kontrollü.
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
}: {
  value: T
  onChange: (v: T) => void
  items: { value: T; label: React.ReactNode }[]
  className?: string
}) {
  return (
    <div className={cn('inline-flex items-center gap-1 p-1 bg-elevated border border-line rounded-xl', className)}>
      {items.map((it) => {
        const active = it.value === value
        return (
          <button
            key={it.value}
            onClick={() => onChange(it.value)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150',
              active ? 'bg-brand text-white shadow-[0_4px_14px_-6px_rgba(139,92,246,0.7)]' : 'text-ink-muted hover:text-ink',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}
