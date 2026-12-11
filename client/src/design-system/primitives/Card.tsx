import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/**
 * Card / Panel v3.
 *  - `flat`    — mặt tối phẳng (mặc định, list & form).
 *  - `raised`  — nổi khối, gradient nhẹ (card nội dung chính).
 *  - `overlay` — nền overlay mờ + blur (dropdown, dialog nhẹ).
 *  - `glass`   — kính mờ + viền gradient (HUD trên 3D, hero). Dùng tiết kiệm.
 * `interactive` thêm hover lift + viền sáng (card là link/button).
 */
export type CardElevation = 'flat' | 'raised' | 'overlay' | 'glass'

const ELEVATIONS: Record<CardElevation, string> = {
  flat: 'bg-ds-surface border-ds-border',
  raised:
    'border-ds-border bg-[linear-gradient(168deg,var(--color-bg-elevated)_0%,var(--color-bg-surface)_100%)] shadow-ds-float',
  overlay: 'bg-ds-overlay border-ds-border backdrop-blur-md shadow-ds-panel',
  glass: 'ds-glass ds-hairline',
}

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  elevation?: CardElevation
  interactive?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, elevation = 'flat', interactive = false, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn('rounded-ds-card border', ELEVATIONS[elevation], interactive && 'ds-lift cursor-pointer', className)}
      {...props}
    />
  )
})
