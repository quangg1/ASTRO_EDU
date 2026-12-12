'use client'

import { ArrowRight, Clock } from 'lucide-react'
import type { Post } from '@/features/community/api/communityApi'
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
import { NewsCard } from '@/features/community/ui/news/NewsCard'
import {
  AiSummaryBadge,
  NewsImage,
  NewsSourceBadge,
  NewsTopicBadge,
} from '@/features/community/ui/news/NewsBits'

type Props = {
  posts: Post[]
  /** Tiêu đề cột bên (desktop) */
  sideTitle?: string
}

/**
 * Hero tin: một tin chính (ảnh lớn + tiêu đề/tóm tắt tiếng Việt + nguồn + thời gian)
 * và cột "Tin mới khác" (tối đa 4). Mobile: tin chính rồi danh sách gọn bên dưới.
 */
export function NewsHero({ posts, sideTitle = 'Tin mới khác' }: Props) {
  const [lead, ...rest] = posts
  if (!lead) return null
  const side = rest.slice(0, 4)
  const thumb = postThumbnailUrl(lead.imageUrl, lead.content)
  const date = newsDate(lead)
  const reading = readingLabel(lead)

  return (
    <div className={side.length ? 'grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]' : ''}>
      <NewsCardLink
        post={lead}
        className="group relative flex flex-col overflow-hidden rounded-ds-panel border border-ds-border bg-ds-surface/80 shadow-ds-float transition-colors hover:border-ds-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent md:min-h-[420px] md:justify-end"
      >
        <NewsImage
          src={thumb}
          alt={lead.imageAlt || ''}
          isVideo={lead.mediaType === 'video'}
          priority
          className="aspect-[16/9] w-full md:absolute md:inset-0 md:aspect-auto md:h-full"
          imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
        />
        {/* Gradient đủ đậm để chữ trên ảnh luôn đọc được (desktop). */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(to top, rgba(3,6,15,0.97) 0%, rgba(3,6,15,0.88) 32%, rgba(3,6,15,0.35) 62%, rgba(3,6,15,0.05) 100%)',
          }}
        />
        <div className="relative flex flex-col gap-3 p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-ds-chip bg-ds-solar px-2 py-0.5 text-[11px] font-semibold text-[#1a0e00]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1a0e00]/70" aria-hidden />
              Tin nổi bật
            </span>
            {lead.topics?.slice(0, 2).map((t) => <NewsTopicBadge key={t} topic={t} onImage />)}
          </div>
          <h3 className="font-heading text-xl font-semibold leading-tight text-white text-balance sm:text-2xl md:text-[1.75rem]">
            {newsTitle(lead)}
          </h3>
          <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-ds-muted md:text-[0.95rem] md:text-white/80">
            {newsSummary(lead, 320)}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ds-subtle md:text-white/70">
            <NewsSourceBadge name={sourceLabel(lead)} logoUrl={lead.sourceLogoUrl} size="md" />
            <span aria-hidden>·</span>
            <time dateTime={date}>{formatRelativeVi(date)}</time>
            {reading ? (
              <>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {reading}
                </span>
              </>
            ) : null}
            {hasViSummary(lead) ? <AiSummaryBadge compact /> : null}
          </div>
          <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ds-accent">
            Đọc tin
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </NewsCardLink>

      {side.length ? (
        <aside className="rounded-ds-panel border border-ds-border bg-ds-surface/60 p-3 md:p-4">
          <p className="ds-eyebrow mb-2 px-2">{sideTitle}</p>
          <ul className="divide-y divide-white/[0.06]">
            {side.map((p) => (
              <li key={p._id} className="py-1 first:pt-0 last:pb-0">
                <NewsCard post={p} variant="compact" />
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  )
}
