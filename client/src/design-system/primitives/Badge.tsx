import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Badge / Chip v3 — nhãn trạng thái nhỏ. `dot` thêm chấm phát sáng. */
export type BadgeTone = 'accent' | 'success' | 'warning' | 'danger' | 'neutral' | 'solar' | 'violet'
export type BadgeSize = 'sm' | 'md'

const TONES: Record<BadgeTone, string> = {
  accent: 'border-ds-accent-strong bg-ds-accent-soft text-ds-accent',
  success: 'border-ds-success-strong bg-ds-success-soft text-ds-success',
  warning: 'border-ds-warning-strong bg-ds-warning-soft text-ds-warning',
  danger: 'border-ds-danger-strong bg-ds-danger-soft text-ds-danger',
  neutral: 'border-ds-border bg-white/[0.04] text-ds-muted',
  solar: 'border-[rgba(255,181,71,0.4)] bg-[rgba(255,181,71,0.12)] text-ds-solar',
  violet: 'border-[rgba(167,139,250,0.4)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]',
}

const SIZES: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
}

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone
  size?: BadgeSize
  dot?: boolean
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, tone = 'accent', size = 'sm', dot = false, children, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn('inline-flex items-center rounded-ds-chip border font-medium', TONES[tone], SIZES[size], className)}
      {...props}
    >
      {dot ? (
        <span className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" aria-hidden />
      ) : null}
      {children}
    </span>
  )
})
