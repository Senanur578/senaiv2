'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

// Checkbox — kontrollü.
export function Checkbox({
  checked,
  onChange,
  className,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'w-5 h-5 rounded-[6px] border flex items-center justify-center transition-all duration-150 shrink-0',
        checked ? 'bg-brand border-brand text-white' : 'bg-elevated border-line-strong hover:border-brand/60',
        className,
      )}
    >
      {checked && <Check size={13} strokeWidth={3} />}
    </button>
  )
}

// Switch — açık/kapalı.
export function Switch({
  checked,
  onChange,
  className,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative w-10 h-6 rounded-full transition-colors duration-200 shrink-0',
        checked ? 'bg-brand' : 'bg-line-strong',
        className,
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200',
          checked && 'translate-x-4',
        )}
      />
    </button>
  )
}

// Radio grubu.
export function Radio({
  selected,
  onSelect,
  className,
}: {
  selected: boolean
  onSelect: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-150 shrink-0',
        selected ? 'border-brand' : 'border-line-strong hover:border-brand/60',
        className,
      )}
    >
      {selected && <span className="w-2.5 h-2.5 rounded-full bg-brand" />}
    </button>
  )
}
