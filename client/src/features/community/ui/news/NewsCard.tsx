'use client'

import { Clock } from 'lucide-react'
import type { Post } from '@/features/community/api/communityApi'
import { cn } from '@/lib/cn'
import { postThumbnailUrl } from '@/features/community/lib/postContent'
import {
  formatRelativeVi,
  hasViSummary,
  newsDate,
  newsSummary,
  newsTitle,
  readingLabel,
  sourceLabel,
} from '@/features/community/lib/newsDisplay'
import { NewsCardLink } from '@/features/community/ui/NewsCardLink'
import {
  AiSummaryBadge,
  NewsImage,
  NewsSourceBadge,
  NewsTopicBadge,
} from '@/features/community/ui/news/NewsBits'

type Variant = 'grid' | 'row' | 'compact'

type Props = {
  post: Post
  variant?: Variant
  className?: string
  /** Ảnh tải ngay (thẻ đầu màn hình) */
  priority?: boolean
}

function MetaLine({ post, showReading = true }: { post: Post; showReading?: boolean }) {
  const date = newsDate(post)
  const reading = showReading ? readingLabel(post) : ''
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ds-subtle">
      <NewsSourceBadge name={sourceLabel(post)} logoUrl={post.sourceLogoUrl} className="max-w-[60%]" />
      <span aria-hidden>·</span>
      <time dateTime={date} title={new Date(date).toLocaleString('vi-VN')}>
        {formatRelativeVi(date)}
      </time>
      {reading ? (
        <>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden />
            {reading}
          </span>
        </>
      ) : null}
    </div>
  )
}

/**
 * Thẻ tin — 3 biến thể:
 *  - `grid`: ảnh 16:9 + tiêu đề + tóm tắt (lưới chính)
 *  - `row`: ảnh nhỏ bên trái (danh sách / kết quả tìm kiếm)
 *  - `compact`: ảnh rất nhỏ, chỉ tiêu đề + nguồn (cột bên của hero)
 */
export function NewsCard({ post, variant = 'grid', className, priority = false }: Props) {
  const thumb = postThumbnailUrl(post.imageUrl, post.content)
  const title = newsTitle(post)
  const isVideo = post.mediaType === 'video'
  const vi = hasViSummary(post)
  const topic = post.topics?.[0]

  if (variant === 'compact') {
    return (
      <NewsCardLink
        post={post}
        className={cn(
          'group flex items-start gap-3 rounded-ds-control p-2 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent',
          className,
        )}
      >
        <NewsImage
          src={thumb}
          alt=""
          isVideo={false}
          className="h-16 w-20 shrink-0 rounded-lg"
          imgClassName="transition-transform duration-300 group-hover:scale-105"
        />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-ds-text group-hover:text-ds-accent">
            {title}
          </h3>
          <div className="mt-1.5">
            <MetaLine post={post} showReading={false} />
          </div>
        </div>
      </NewsCardLink>
    )
  }

  if (variant === 'row') {
    return (
      <NewsCardLink
        post={post}
        className={cn(
          'group flex gap-3 rounded-ds-card border border-ds-border bg-ds-surface/60 p-3 transition-colors hover:border-ds-border-strong hover:bg-ds-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent sm:gap-4',
          className,
        )}
      >
        <NewsImage
          src={thumb}
          alt=""
          isVideo={isVideo}
          className="aspect-[4/3] w-24 shrink-0 rounded-lg sm:w-36"
          imgClassName="transition-transform duration-300 group-hover:scale-105"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="line-clamp-2 font-heading text-[0.95rem] font-semibold leading-snug text-ds-text group-hover:text-ds-accent">
            {title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ds-muted max-sm:hidden">
            {newsSummary(post, 180)}
          </p>
          <div className="mt-auto pt-2">
            <MetaLine post={post} />
          </div>
        </div>
      </NewsCardLink>
    )
  }

  return (
    <NewsCardLink
      post={post}
      className={cn(
        'group ds-lift flex h-full flex-col overflow-hidden rounded-ds-card border border-ds-border bg-ds-surface/70 transition-colors hover:border-ds-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent',
        className,
      )}
    >
      <div className="relative">
        <NewsImage
          src={thumb}
          alt=""
          isVideo={isVideo}
          priority={priority}
          className="aspect-[16/9] w-full"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {topic ? <NewsTopicBadge topic={topic} onImage className="absolute left-3 top-3" /> : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <MetaLine post={post} />
        <h3 className="mt-2 line-clamp-3 font-heading text-base font-semibold leading-snug text-ds-text group-hover:text-ds-accent">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ds-muted">{newsSummary(post, 240)}</p>
        {vi ? (
          <div className="mt-auto pt-3">
            <AiSummaryBadge compact />
          </div>
        ) : null}
      </div>
    </NewsCardLink>
  )
}
