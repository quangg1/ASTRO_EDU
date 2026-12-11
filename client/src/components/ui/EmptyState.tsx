import type { ReactNode } from 'react'
import { EmptyState as DsEmptyState } from '@/design-system/primitives/EmptyState'

/** @deprecated Dùng `EmptyState` từ `@/design-system` (có icon, tone). Wrapper giữ API cũ. */
export function EmptyState({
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
  return <DsEmptyState title={title} description={description} action={action} size="sm" className={className} />
}
