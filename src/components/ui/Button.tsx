'use client'

import { forwardRef } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline'
type Size = 'sm' | 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand text-white shadow-[0_6px_20px_-8px_rgba(139,92,246,0.7)] hover:bg-brand-lo active:bg-brand-deep',
  secondary:
    'bg-elevated text-ink border border-line hover:bg-overlay hover:border-line-strong',
  outline:
    'bg-transparent text-ink border border-line-strong hover:bg-white/5',
  ghost: 'bg-transparent text-ink-muted hover:text-ink hover:bg-white/5',
  destructive: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-[10px]',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-13 px-7 text-base gap-2 rounded-xl',
}

const BASE =
  'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none select-none'

interface CommonProps {
  variant?: Variant
  size?: Size
  loading?: boolean
  className?: string
}

type ButtonProps = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { as?: 'button' }

type AnchorProps = CommonProps & {
  as: 'link'
  href: string
  children: React.ReactNode
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...rest}
    >
      {loading && <Loader2 className="animate-spin" size={size === 'lg' ? 18 : 16} />}
      {children}
    </button>
  )
})

// Link olarak render edilen buton (aynı görsel dil).
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  href,
  children,
  ...rest
}: {
  variant?: Variant
  size?: Size
  className?: string
  href: string
  children: React.ReactNode
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return (
    <Link href={href} className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...rest}>
      {children}
    </Link>
  )
}
