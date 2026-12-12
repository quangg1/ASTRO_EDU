import type { Post } from '@/features/community/api/communityApi'
import { plainTextExcerpt } from '@/features/community/lib/postContent'

/** Có lớp tiếng Việt tự động (tiêu đề + tóm tắt) cho tin này. */
export function hasViSummary(p: Pick<Post, 'titleVi' | 'summaryVi'>): boolean {
  return Boolean(p.titleVi?.trim() && p.summaryVi?.trim())
}

/** Tiêu đề hiển thị: tiếng Việt nếu có, không thì tiêu đề gốc. */
export function newsTitle(p: Pick<Post, 'title' | 'titleVi'>): string {
  return p.titleVi?.trim() || p.title
}

/** Đoạn xem trước: tóm tắt tiếng Việt nếu có, không thì trích nội dung gốc (có xử lý APOD cũ). */
export function newsSummary(p: Pick<Post, 'summaryVi' | 'content'>, max = 220): string {
  const vi = p.summaryVi?.trim()
  if (vi) return vi.length <= max ? vi : `${vi.slice(0, max).trim()}…`
  return plainTextExcerpt(p.content, max)
}

export function newsDate(p: Pick<Post, 'publishedAt' | 'createdAt'>): string {
  return p.publishedAt || p.createdAt
}

/** "5 phút trước", "3 giờ trước", "Hôm qua", "4 ngày trước", rồi ngày đầy đủ. */
export function formatRelativeVi(date?: string | null, now: number = Date.now()): string {
  if (!date) return ''
  const t = new Date(date).getTime()
  if (Number.isNaN(t)) return ''
  const diff = Math.max(0, now - t)
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'Vừa xong'
  if (min < 60) return `${min} phút trước`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h} giờ trước`
  const d = Math.floor(h / 24)
  if (d === 1) return 'Hôm qua'
  if (d < 7) return `${d} ngày trước`
  return formatDateVi(date)
}

export function formatDateVi(date?: string | null, withYear = true): string {
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  })
}

export function readingLabel(p: Pick<Post, 'readingMinutes'>): string {
  return p.readingMinutes && p.readingMinutes > 0 ? `${p.readingMinutes} phút đọc` : ''
}

/** Tên nguồn ngắn gọn để hiển thị. */
export function sourceLabel(p: Pick<Post, 'sourceName' | 'authorName'>): string {
  return p.sourceName?.trim() || p.authorName || 'Tổng hợp'
}
