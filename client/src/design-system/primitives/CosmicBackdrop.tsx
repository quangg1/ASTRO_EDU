import { cn } from '@/lib/cn'

export type CosmicBackdropProps = {
  /** `hero` = đầy đủ (aurora + chân trời); `page` = sao + tinh vân nhẹ; `subtle` = chỉ sao xa. */
  variant?: 'hero' | 'page' | 'subtle'
  /** Cố định theo viewport thay vì theo khối cha. */
  fixed?: boolean
  /** Lưới toạ độ mờ phía sau (HUD). */
  grid?: boolean
  /** Fade xuống màu nền ở đáy để nối section dưới. */
  fadeBottom?: boolean
  className?: string
}

/**
 * Nền vũ trụ thuần CSS (không canvas, không JS): 3 lớp sao trôi parallax +
 * twinkle, tinh vân thở, aurora conic và chân trời hành tinh phát sáng.
 * Đặt trong phần tử `relative`; tự tắt chuyển động khi prefers-reduced-motion.
 */
export function CosmicBackdrop({
  variant = 'page',
  fixed = false,
  grid = false,
  fadeBottom = false,
  className,
}: CosmicBackdropProps) {
  return (
    <div aria-hidden className={cn('cosmic-backdrop', fixed && 'cosmic-backdrop--fixed', className)}>
      {variant !== 'subtle' ? <div className="cosmic-nebula" /> : null}
      {variant === 'hero' ? <div className="cosmic-aurora" /> : null}
      {grid ? <div className="cosmic-grid" /> : null}
      <div className="cosmic-stars cosmic-stars--far" />
      {variant !== 'subtle' ? <div className="cosmic-stars cosmic-stars--mid" /> : null}
      {variant === 'hero' ? <div className="cosmic-stars cosmic-stars--near" /> : null}
      {variant === 'hero' ? <div className="cosmic-horizon" /> : null}
      {fadeBottom ? <div className="cosmic-fade-bottom" /> : null}
    </div>
  )
}
