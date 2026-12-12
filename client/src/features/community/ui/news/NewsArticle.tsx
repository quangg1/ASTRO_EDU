'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Clock, ExternalLink, Eye, Info, MessagesSquare } from 'lucide-react'
import { fetchNews, type Post } from '@/features/community/api/communityApi'
import {
  apodExplanationFromContent,
  firstImageSrcFromHtml,
  looksLikeHtml,
  stripFirstImgTag,
} from '@/features/community/lib/postContent'
import {
  formatDateVi,
  formatRelativeVi,
  hasViSummary,
  newsDate,
  newsTitle,
  readingLabel,
  sourceLabel,
} from '@/features/community/lib/newsDisplay'
import { NewsCard } from '@/features/community/ui/news/NewsCard'
import {
  AiSummaryBadge,
  NewsImage,
  NewsSourceBadge,
  NewsTopicBadge,
} from '@/features/community/ui/news/NewsBits'
import { recordPostSourceOpen } from '@/features/community/lib/postEngagement'
import { buttonVariants } from '@/design-system'

function hostname(url?: string | null): string {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url)
}

function isEmbedVideo(url: string): boolean {
  return /^https:\/\/(www\.)?(youtube(-nocookie)?\.com\/embed|player\.vimeo\.com\/video)\//i.test(url)
}

/** Ảnh / video minh họa + credit. */
function NewsMedia({ post }: { post: Post }) {
  const image = post.imageUrl || firstImageSrcFromHtml(post.content)
  const video = post.mediaType === 'video' && post.videoUrl ? post.videoUrl : null
  const caption = post.imageCredit ? `Ảnh: ${post.imageCredit}` : null

  let media: ReactNode = null
  if (video && isDirectVideo(video)) {
    media = (
      <video
        controls
        preload="metadata"
        poster={image || undefined}
        className="h-full w-full bg-black object-contain"
        aria-label={post.imageAlt || 'Video minh họa'}
      >
        <source src={video} />
      </video>
    )
  } else if (video && isEmbedVideo(video)) {
    media = (
      <iframe
        src={video}
        title={post.imageAlt || 'Video minh họa'}
        className="h-full w-full"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />
    )
  } else if (image) {
    media = (
      <NewsImage
        src={image}
        alt={post.imageAlt || newsTitle(post)}
        priority
        className="h-full w-full"
        imgClassName="object-contain bg-black/40"
      />
    )
  }
  if (!media) return null

  return (
    <figure className="overflow-hidden rounded-ds-panel border border-ds-border bg-black/40">
      <div className="aspect-[16/10] max-h-[560px] w-full">{media}</div>
      {caption ? (
        <figcaption className="border-t border-ds-border px-4 py-2 text-xs leading-relaxed text-ds-subtle">{caption}</figcaption>
      ) : null}
    </figure>
  )
}

/** Nội dung gốc tiếng Anh (đã làm sạch; bài APOD cũ chỉ giữ đoạn Explanation). */
function OriginalContent({ post, coverFromBody }: { post: Post; coverFromBody: boolean }) {
  const apod = apodExplanationFromContent(post.content)
  if (apod) {
    return (
      <div lang="en" className="ds-prose">
        <p>{apod}</p>
      </div>
    )
  }
  if (!post.content?.trim()) return null
  if (looksLikeHtml(post.content)) {
    const html = coverFromBody ? stripFirstImgTag(post.content) : post.content
    return (
      <div
        lang="en"
        className="ds-prose [&_.news-credit]:text-sm [&_.news-credit]:text-ds-subtle [&_img]:my-4 [&_img]:rounded-lg"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }
  return (
    <div lang="en" className="ds-prose">
      <p>{post.content}</p>
    </div>
  )
}

function RelatedNews({ post }: { post: Post }) {
  const [items, setItems] = useState<Post[]>([])
  const topic = post.topics?.[0]

  useEffect(() => {
    let alive = true
    fetchNews({ limit: 4, ...(topic ? { topic } : {}) }).then((r) => {
      if (alive) setItems(r.data.filter((p) => p._id !== post._id).slice(0, 3))
    })
    return () => {
      alive = false
    }
  }, [post._id, topic])

  if (!items.length) return null
  return (
    <section aria-labelledby="tin-lien-quan" className="mt-12">
      <h2 id="tin-lien-quan" className="mb-4 font-heading text-lg font-semibold text-ds-text">
        {topic ? 'Tin cùng chủ đề' : 'Tin mới khác'}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <NewsCard key={p._id} post={p} />
        ))}
      </div>
    </section>
  )
}

type Props = {
  post: Post
  /** Khối bình chọn + công cụ kiểm duyệt do trang truyền vào */
  actions?: ReactNode
  onSourceOpened?: (viewCount: number) => void
}

/**
 * Trang chi tiết tin: tiêu đề tiếng Việt (kèm tiêu đề gốc), nguồn + logo, thời gian, phút đọc,
 * ảnh/video + credit, "Tóm tắt tự động", nút "Đọc bản gốc", nội dung gốc tiếng Anh, tin liên quan.
 */
export function NewsArticle({ post, actions, onSourceOpened }: Props) {
  const vi = hasViSummary(post)
  const date = newsDate(post)
  const reading = readingLabel(post)
  const source = sourceLabel(post)
  const host = hostname(post.sourceUrl)
  const coverFromBody = !post.imageUrl && Boolean(firstImageSrcFromHtml(post.content))

  const openSource = () => {
    void recordPostSourceOpen(post._id).then((viewCount) => {
      if (viewCount != null) onSourceOpened?.(viewCount)
    })
  }

  const sourceButton = post.sourceUrl ? (
    <a
      href={post.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={openSource}
      className={buttonVariants({ variant: 'primary', size: 'md', className: 'w-full sm:w-auto' })}
    >
      Đọc bản gốc{host ? ` trên ${host}` : ''}
      <ExternalLink aria-hidden />
    </a>
  ) : null

  return (
    <>
      <article className="mx-auto max-w-3xl">
        <header>
          {post.topics?.length ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {post.topics.map((t) => (
                <NewsTopicBadge key={t} topic={t} />
              ))}
            </div>
          ) : null}
          <h1 className="font-display text-display-md text-ds-text text-balance">{newsTitle(post)}</h1>
          {vi ? (
            <p className="mt-2 text-sm text-ds-subtle">
              Tiêu đề gốc: <span lang="en" className="italic text-ds-muted">{post.title}</span>
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ds-muted">
            <NewsSourceBadge name={source} logoUrl={post.sourceLogoUrl} size="md" />
            <span aria-hidden className="text-ds-subtle">·</span>
            <time dateTime={date} title={new Date(date).toLocaleString('vi-VN')}>
              {formatDateVi(date)} ({formatRelativeVi(date)})
            </time>
            {reading ? (
              <>
                <span aria-hidden className="text-ds-subtle">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {reading}
                </span>
              </>
            ) : null}
            <span aria-hidden className="text-ds-subtle">·</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" aria-hidden />
              {(post.viewCount || 0).toLocaleString('vi-VN')}
            </span>
          </div>
        </header>

        <div className="mt-6">
          <NewsMedia post={post} />
        </div>

        {vi ? (
          <section
            aria-labelledby="tom-tat"
            className="mt-6 rounded-ds-panel border border-[rgba(167,139,250,0.3)] bg-[linear-gradient(160deg,rgba(139,92,246,0.10),rgba(126,231,255,0.04))] p-5 md:p-6"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="tom-tat" className="font-heading text-base font-semibold text-ds-text">
                Tóm tắt
              </h2>
              <AiSummaryBadge />
            </div>
            <p className="text-body-lg leading-relaxed text-ds-text/90">{post.summaryVi}</p>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ds-subtle">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              Tiêu đề và tóm tắt tiếng Việt được tạo tự động bằng AI từ bài gốc tiếng Anh, có thể chưa chính xác
              hoàn toàn — hãy đối chiếu với bản gốc khi trích dẫn.
            </p>
          </section>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {sourceButton}
          {actions}
        </div>

        <details
          className="group mt-8 rounded-ds-card border border-ds-border bg-ds-surface/40 open:bg-ds-surface/60"
          open={!vi}
        >
          <summary className="cursor-pointer list-none px-5 py-4 font-heading text-sm font-semibold text-ds-text [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <span className="transition-transform group-open:rotate-90" aria-hidden>
                ▸
              </span>
              {post.isExternalArticle ? 'Trích đoạn bản gốc (tiếng Anh)' : 'Nội dung gốc (tiếng Anh)'}
            </span>
          </summary>
          <div className="border-t border-ds-border px-5 py-5">
            <OriginalContent post={post} coverFromBody={coverFromBody} />
            {post.isExternalArticle && post.sourceUrl ? (
              <p className="mt-4 text-sm text-ds-subtle">
                Đây chỉ là đoạn mở đầu — bài đầy đủ nằm trên trang của {source}.
              </p>
            ) : null}
          </div>
        </details>

        <aside className="mt-6 rounded-ds-card border border-ds-border bg-white/[0.02] px-5 py-4 text-xs leading-relaxed text-ds-subtle">
          <p>
            Nguồn: <span className="text-ds-muted">{source}</span>
            {host ? (
              <>
                {' '}
                ·{' '}
                <a href={post.sourceUrl!} target="_blank" rel="noopener noreferrer" onClick={openSource} className="text-ds-accent hover:underline">
                  {host}
                </a>
              </>
            ) : null}
            . Nội dung và hình ảnh thuộc bản quyền của nguồn tin; CosmoLearn chỉ trích dẫn và tóm tắt để phục vụ học
            tập.
          </p>
        </aside>

        <section aria-labelledby="thao-luan-tin" className="mt-8 rounded-ds-card border border-ds-border bg-ds-surface/40 p-5">
          <h2 id="thao-luan-tin" className="flex items-center gap-2 font-heading text-base font-semibold text-ds-text">
            <MessagesSquare className="h-4 w-4 text-ds-accent" aria-hidden />
            Muốn bàn về tin này?
          </h2>
          <p className="mt-1 text-sm text-ds-muted">
            Tin tổng hợp không có bình luận riêng — hãy mở chủ đề trong diễn đàn Thảo luận thiên văn và dán link tin.
          </p>
          <Link
            href="/community/thao-luan-thien-van?compose=1"
            className={buttonVariants({ variant: 'soft', size: 'sm', className: 'mt-3' })}
          >
            Mở thảo luận
          </Link>
        </section>
      </article>

      <div className="mx-auto max-w-5xl">
        <RelatedNews post={post} />
      </div>
    </>
  )
}
