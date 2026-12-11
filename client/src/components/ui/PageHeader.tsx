import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Tiêu đề trang nội bộ (dashboard/admin). Trang consumer nên dùng `SectionHeader size="page"`. */
export function PageHeader({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between', className)}>
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ds-text sm:text-[1.75rem]">{title}</h1>
        {description ? <p className="mt-1.5 text-sm leading-relaxed text-ds-muted">{description}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  )
}
