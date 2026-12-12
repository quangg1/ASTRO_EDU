'use client'

import { useState } from 'react'
import { PlayCircle, Sparkles } from 'lucide-react'
import { cn } from '@/lib/cn'
import { newsTopicMeta } from '@/features/community/lib/newsTopics'

/** Logo (favicon) + tên nguồn. Logo lỗi → ô chữ cái đầu. */
export function NewsSourceBadge({
  name,
  logoUrl,
  className,
  size = 'sm',
}: {
  name: string
  logoUrl?: string | null
  className?: string
  size?: 'sm' | 'md'
}) {
  const [failed, setFailed] = useState(false)
  const box = size === 'md' ? 'h-5 w-5' : 'h-4 w-4'
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5', className)}>
      {logoUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt=""
          width={20}
          height={20}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={cn(box, 'shrink-0 rounded-[4px] bg-white/90 object-contain p-[1px]')}
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            box,
            'inline-flex shrink-0 items-center justify-center rounded-[4px] bg-ds-accent-soft text-[9px] font-semibold uppercase text-ds-accent',
          )}
        >
          {name.slice(0, 1)}
        </span>
      )}
      <span className="truncate font-medium text-ds-text/90">{name}</span>
    </span>
  )
}

/** Nhãn "Tóm tắt tự động" cho nội dung do AI tạo. */
export function AiSummaryBadge({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-ds-chip border border-[rgba(167,139,250,0.35)] bg-[rgba(139,92,246,0.12)] font-medium text-[#c4b5fd]',
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]',
        className,
      )}
      title="Tiêu đề và tóm tắt tiếng Việt do AI tạo tự động từ bài gốc"
    >
      <Sparkles className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden />
      Tóm tắt tự động
    </span>
  )
}

/** Chip chủ đề (emoji + nhãn ngắn). */
export function NewsTopicBadge({
  topic,
  className,
  onImage = false,
}: {
  topic: string
  className?: string
  /** Nằm đè lên ảnh → nền tối đặc hơn để đọc được */
  onImage?: boolean
}) {
  const meta = newsTopicMeta(topic)
  if (!meta) return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-ds-chip px-2 py-0.5 text-[11px] font-medium',
        onImage
          ? 'border border-white/15 bg-black/60 text-white backdrop-blur-sm'
          : 'border border-ds-border bg-white/[0.04] text-ds-muted',
        className,
      )}
    >
      <span aria-hidden>{meta.emoji}</span>
      {meta.short}
    </span>
  )
}

/** Ảnh tin có fallback (gradient + biểu tượng) khi thiếu / lỗi. */
export function NewsImage({
  src,
  alt = '',
  className,
  imgClassName,
  isVideo = false,
  priority = false,
}: {
  src?: string | null
  alt?: string
  className?: string
  imgClassName?: string
  isVideo?: boolean
  priority?: boolean
}) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('relative overflow-hidden bg-ds-elevated', className)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      ) : (
        <div
          aria-hidden
          className="flex h-full w-full items-center justify-center text-3xl opacity-80"
          style={{
            background:
              'radial-gradient(120% 90% at 20% 10%, rgba(126,231,255,0.18), transparent 60%), radial-gradient(90% 80% at 90% 90%, rgba(167,139,250,0.18), transparent 60%), var(--color-bg-elevated)',
          }}
        >
          🔭
        </div>
      )}
      {isVideo ? (
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
          <PlayCircle className="h-3.5 w-3.5" aria-hidden />
          Video
        </span>
      ) : null}
    </div>
  )
}
