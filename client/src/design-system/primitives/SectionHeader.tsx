import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type SectionHeaderProps = {
  /** Nhãn nhỏ phía trên (mono, uppercase, accent). */
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** Nút / link bên phải (desktop) hoặc dưới (mobile). */
  actions?: ReactNode
  align?: 'left' | 'center'
  /** `page` = H1 tiêu đề trang; `section` = H2 section (mặc định); `compact` = H3 trong panel. */
  size?: 'page' | 'section' | 'compact'
  as?: 'h1' | 'h2' | 'h3'
  className?: string
  id?: string
}

const TITLE_SIZE = {
  page: 'font-display text-display-xl text-ds-text',
  section: 'font-display text-display-lg text-ds-text',
  compact: 'font-heading text-xl font-semibold tracking-tight text-ds-text',
} as const

/**
 * Tiêu đề section nhất quán: eyebrow → title (display font) → mô tả → actions.
 * Dùng cho landing, trang danh mục, hub học tập, encyclopedia…
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  align = 'left',
  size = 'section',
  as,
  className,
  id,
}: SectionHeaderProps) {
  const Tag = as ?? (size === 'page' ? 'h1' : size === 'compact' ? 'h3' : 'h2')
  const centered = align === 'center'
  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        !centered && actions ? 'sm:flex-row sm:items-end sm:justify-between' : '',
        centered ? 'items-center text-center' : '',
        className,
      )}
    >
      <div className={cn('min-w-0', centered ? 'max-w-3xl' : 'max-w-2xl')}>
        {eyebrow ? (
          <p className={cn('ds-eyebrow mb-3 inline-flex items-center gap-2', centered && 'justify-center')}>
            <span className="h-px w-6 bg-current opacity-60" aria-hidden />
            {eyebrow}
          </p>
        ) : null}
        <Tag id={id} className={cn(TITLE_SIZE[size], 'text-balance')}>
          {title}
        </Tag>
        {description ? (
          <p
            className={cn(
              'mt-4 text-ds-muted',
              size === 'compact' ? 'text-sm leading-relaxed' : 'text-base leading-relaxed sm:text-body-lg',
              centered && 'mx-auto',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
