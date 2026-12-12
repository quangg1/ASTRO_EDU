'use client'

import Link from 'next/link'
import type { NewsTopicCount } from '@/features/community/api/communityApi'
import { cn } from '@/lib/cn'
import { NEWS_TOPICS, newsTopicMeta } from '@/features/community/lib/newsTopics'

type Props = {
  /** Chủ đề kèm số bài từ API; rỗng → hiển thị toàn bộ taxonomy (không số). */
  topics: NewsTopicCount[]
  active?: string
  /** Chế độ nút (lọc tại chỗ). */
  onSelect?: (topic: string) => void
  /** Chế độ link (vd. từ trang cộng đồng sang trang tin). */
  hrefFor?: (topic: string) => string
  className?: string
  showAll?: boolean
}

const chipBase =
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent'
const chipIdle = 'border-ds-border bg-white/[0.03] text-ds-muted hover:border-ds-border-strong hover:text-ds-text'
const chipActive = 'border-ds-accent-strong bg-ds-accent-soft text-ds-accent'

/**
 * Hàng chip chủ đề — cuộn ngang trên mobile, xuống dòng trên desktop.
 */
export function NewsTopicFilter({ topics, active = '', onSelect, hrefFor, className, showAll = true }: Props) {
  const items: { key: string; label: string; count?: number; emoji: string }[] = (
    topics.length ? topics : NEWS_TOPICS.map((t) => ({ key: t.key, label: t.label, count: undefined }))
  )
    .map((t) => {
      const meta = newsTopicMeta(t.key)
      return meta ? { key: t.key, label: meta.short, count: t.count, emoji: meta.emoji } : null
    })
    .filter((t): t is NonNullable<typeof t> => Boolean(t))

  const render = (key: string, children: React.ReactNode, isActive: boolean) => {
    const cls = cn(chipBase, isActive ? chipActive : chipIdle)
    if (onSelect) {
      return (
        <button key={key || 'all'} type="button" className={cls} aria-pressed={isActive} onClick={() => onSelect(key)}>
          {children}
        </button>
      )
    }
    return (
      <Link key={key || 'all'} href={hrefFor ? hrefFor(key) : '#'} className={cls} aria-current={isActive ? 'true' : undefined}>
        {children}
      </Link>
    )
  }

  return (
    <div
      className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0', className)}
      style={{ scrollbarWidth: 'none' }}
      role="group"
      aria-label="Lọc tin theo chủ đề"
    >
      {showAll ? render('', 'Tất cả', !active) : null}
      {items.map((t) =>
        render(
          t.key,
          <>
            <span aria-hidden>{t.emoji}</span>
            {t.label}
            {typeof t.count === 'number' ? (
              <span className="text-xs tabular-nums text-ds-subtle">{t.count}</span>
            ) : null}
          </>,
          active === t.key,
        ),
      )}
    </div>
  )
}
