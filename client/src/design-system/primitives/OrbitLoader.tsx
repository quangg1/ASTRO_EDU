import { cn } from '@/lib/cn'

/**
 * Loader "quỹ đạo": hành tinh giữa + 2 vệ tinh quay (thay spinner tròn).
 * Có role=status + nhãn tiếng Việt cho trình đọc màn hình.
 */
export function OrbitLoader({
  label = 'Đang tải…',
  showLabel = true,
  size = 'md',
  className,
}: {
  label?: string
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const dim = size === 'sm' ? 28 : size === 'lg' ? 72 : 48
  return (
    <div role="status" aria-live="polite" className={cn('inline-flex flex-col items-center gap-4', className)}>
      <span className="relative block" style={{ width: dim, height: dim }} aria-hidden>
        <span
          className="absolute inset-[30%] rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #ffe2a8, #ffb547 45%, #ff7a1a 100%)',
            boxShadow: '0 0 18px rgba(255,170,60,0.55)',
          }}
        />
        <span className="ds-orbit ds-orbit--spin inset-0 !border-[rgba(126,231,255,0.22)] [animation-duration:2.4s]">
          <span className="ds-orbit-dot" />
        </span>
        <span className="ds-orbit ds-orbit--spin-rev inset-[14%] !border-[rgba(167,139,250,0.2)] [animation-duration:3.6s]">
          <span className="ds-orbit-dot !bg-[#c4b5fd] ![box-shadow:0_0_10px_#a78bfa]" />
        </span>
      </span>
      {showLabel ? (
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ds-muted">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  )
}
