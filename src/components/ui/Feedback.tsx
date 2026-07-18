'use client'

import { cn } from '@/lib/cn'

// Skeleton loader.
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-lg', className)} />
}

// Boş durum bileşeni.
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ size?: number; className?: string }>
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-line px-6 py-14',
        className,
      )}
    >
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-elevated border border-line flex items-center justify-center mb-4">
          <Icon size={22} className="text-ink-faint" />
        </div>
      )}
      <p className="text-ink font-medium">{title}</p>
      {description && <p className="text-sm text-ink-faint mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Küçük yükleniyor spinner'ı (marka renginde).
export function Spinner({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <div
      className={cn('rounded-full border-2 border-brand border-t-transparent animate-spin', className)}
      style={{ width: size, height: size }}
    />
  )
}
