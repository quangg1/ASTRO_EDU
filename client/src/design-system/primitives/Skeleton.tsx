import type { CSSProperties, HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Khối skeleton có shimmer (tắt khi reduced-motion). */
export function Skeleton({ className, style, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn('ds-skeleton', className)} style={style} {...props} />
}

/** N dòng chữ giả, dòng cuối ngắn hơn. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2.5', className)} aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-3"
          style={{ width: i === lines - 1 && lines > 1 ? '62%' : '100%' } as CSSProperties}
        />
      ))}
    </div>
  )
}

/** Card giả — dùng cho lưới khóa học / bài viết khi đang tải. */
export function SkeletonCard({ className, media = false }: { className?: string; media?: boolean }) {
  return (
    <div
      className={cn('rounded-ds-card border border-ds-border bg-ds-surface/60 p-5', className)}
      aria-hidden
    >
      {media ? <Skeleton className="mb-4 aspect-[16/9] w-full rounded-xl" /> : null}
      <Skeleton className="mb-3 h-4 w-2/3" />
      <SkeletonText lines={3} />
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  )
}

/** Lưới SkeletonCard kèm nhãn trợ năng. */
export function SkeletonGrid({
  count = 6,
  media = false,
  className,
  label = 'Đang tải nội dung…',
}: {
  count?: number
  media?: boolean
  className?: string
  label?: string
}) {
  return (
    <div role="status" aria-live="polite" className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} media={media} />
      ))}
    </div>
  )
}
