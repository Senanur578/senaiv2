'use client'

import { cn } from '@/lib/cn'

// Kart — temel yüzey. `interactive` hover vurgusu ekler.
export function Card({
  className,
  interactive,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'bg-surface border border-line rounded-2xl shadow-[var(--shadow-soft)]',
        interactive && 'transition-all duration-150 hover:border-brand/40 hover:shadow-[var(--shadow-pop)]',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('p-6', className)}>{children}</div>
}
