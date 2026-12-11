import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type EmptyStateTone = 'neutral' | 'error' | 'offline'

export type EmptyStateProps = {
  title: ReactNode
  description?: ReactNode
  /** Icon lucide hoặc node bất kỳ; mặc định là hành tinh có vành. */
  icon?: ReactNode
  /** Nút hành động (ButtonLink / Button). */
  action?: ReactNode
  tone?: EmptyStateTone
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const TONE_RING: Record<EmptyStateTone, string> = {
  neutral: 'text-ds-accent',
  error: 'text-ds-danger',
  offline: 'text-ds-warning',
}

/** Hành tinh có vành — minh hoạ mặc định cho trạng thái trống. */
function PlanetGlyph() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="h-9 w-9" aria-hidden>
      <circle cx="32" cy="32" r="13" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" />
      <ellipse
        cx="32"
        cy="32"
        rx="27"
        ry="8.5"
        transform="rotate(-18 32 32)"
        stroke="currentColor"
        strokeOpacity="0.7"
        strokeWidth="1.6"
      />
      <circle cx="51" cy="14" r="1.6" fill="currentColor" />
      <circle cx="12" cy="50" r="1.1" fill="currentColor" fillOpacity="0.7" />
    </svg>
  )
}

/**
 * Trạng thái trống / lỗi / mất kết nối thống nhất.
 * Tiếng Việt, có hướng đi tiếp (action) — không để người học "bế tắc".
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  tone = 'neutral',
  size = 'md',
  className,
}: EmptyStateProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cn(
        'relative flex flex-col items-center overflow-hidden rounded-ds-panel border border-dashed border-ds-border bg-ds-surface/40 text-center',
        size === 'sm' ? 'px-5 py-7' : size === 'lg' ? 'px-8 py-16' : 'px-6 py-11',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-40 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            tone === 'error'
              ? 'radial-gradient(closest-side, rgba(239,68,68,0.25), transparent)'
              : tone === 'offline'
                ? 'radial-gradient(closest-side, rgba(245,165,36,0.22), transparent)'
                : 'radial-gradient(closest-side, rgba(126,231,255,0.2), transparent)',
        }}
        aria-hidden
      />
      <div
        className={cn(
          'relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] [&_svg]:h-7 [&_svg]:w-7',
          TONE_RING[tone],
        )}
      >
        {icon ?? <PlanetGlyph />}
      </div>
      <p className={cn('relative font-heading font-semibold text-ds-text', size === 'lg' ? 'text-xl' : 'text-base')}>
        {title}
      </p>
      {description ? (
        <p className="relative mt-2 max-w-md text-sm leading-relaxed text-ds-muted">{description}</p>
      ) : null}
      {action ? <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  )
}
