import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'muted'

const variants: Record<BadgeVariant, string> = {
  default: 'bg-brand-soft text-brand-darker ring-1 ring-inset ring-brand/15',
  success: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-600/15',
  warning: 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-600/20',
  danger: 'bg-brand-soft text-brand-darker ring-1 ring-inset ring-brand/20',
  muted: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/10',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', variants[variant], className)}
      {...props}
    />
  )
}
