'use client'

import { SkeletonCard as DsSkeletonCard, SkeletonText as DsSkeletonText } from '@/design-system/primitives/Skeleton'

/** @deprecated Dùng `SkeletonCard` / `SkeletonGrid` từ `@/design-system`. */
export function SkeletonCard() {
  return <DsSkeletonCard />
}

/** @deprecated Dùng `SkeletonGrid` từ `@/design-system`. */
export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2" role="status" aria-live="polite">
      <span className="sr-only">Đang tải…</span>
      {Array.from({ length: count }).map((_, i) => (
        <DsSkeletonCard key={i} />
      ))}
    </div>
  )
}

/** @deprecated Dùng `SkeletonText` từ `@/design-system`. */
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return <DsSkeletonText lines={lines} />
}
