import { hasClientSession } from '@/features/auth/public'
import { getApiPathBase } from '@/lib/apiConfig'
import { apiClientHeaders, apiFetchInit } from '@/lib/apiClientHeaders'

const COMMUNITY_BASE = getApiPathBase()

function authHeaders(): HeadersInit {
  return apiClientHeaders()
}

export interface Forum {
  _id: string
  slug: string
  title: string
  description: string
  icon: string
  order: number
  postCount: number
  isNews?: boolean
}

export interface AuthorLearnerTierSnippet {
  id: string
  order?: number
  emoji?: string
  nameVi?: string
  taglineVi?: string
  minGemsEarned?: number
  maxGemsEarned?: number | null
  checkoutDiscountPct?: number
}

export interface Post {
  _id: string
  forumId: string
  authorId: string
  authorName: string
  authorAvatar?: string | null
  authorOverlayUrl?: string | null
  authorLearnerTier?: AuthorLearnerTierSnippet | null
  authorRole?: string
  title: string
  content: string
  courseId?: string | null
  courseSlug?: string | null
  lessonSlug?: string | null
  pathSource?: 'course' | 'learning-path' | null
  contextTitle?: string | null
  learningModuleId?: string | null
  learningNodeId?: string | null
  learningLessonId?: string | null
  sourceUrl?: string | null
  sourceName?: string | null
  publishedAt?: string | null
  imageUrl?: string | null
  isCrawled?: boolean
  /** true: card tin mở sourceUrl (đọc bài gốc), không nhúng full HTML crawl */
  isExternalArticle?: boolean
  /** Từ RSS &lt;category&gt; — filter theo metadata */
  rssCategories?: string[]
  /** Tin crawl: id + logo nguồn (favicon), phút đọc bài gốc, media APOD */
  sourceId?: string | null
  sourceLogoUrl?: string | null
  readingMinutes?: number | null
  mediaType?: 'image' | 'video' | null
  videoUrl?: string | null
  imageCredit?: string | null
  imageAlt?: string | null
  /** Lớp tiếng Việt tự động ("Tóm tắt tự động") — title/content vẫn là bản gốc */
  titleVi?: string | null
  summaryVi?: string | null
  viStatus?: 'done' | 'failed' | null
  /** Khóa chủ đề tin (planets, stars, galaxies…) — xem lib/newsTopics */
  topics?: string[]
  voteCount: number
  myVote?: number | null
  commentCount: number
  viewCount: number
  isPinned?: boolean
  tags?: string[]
  createdAt: string
  forumSlug?: string | null
  forumTitle?: string | null
  forumIsNews?: boolean
}

export interface Comment {
  _id: string
  postId: string
  authorId: string
  authorName: string
  authorAvatar?: string | null
  authorOverlayUrl?: string | null
  authorLearnerTier?: AuthorLearnerTierSnippet | null
  authorRole?: string
  content: string
  parentId?: string | null
  voteCount: number
  myVote?: number | null
  isHelpful?: boolean
  helpfulMarkedAt?: string | null
  createdAt: string
}

export interface CommunityGemReward {
  gemsEarned: number
  newBalance: number
  label: string
}

export async function fetchForums(): Promise<Forum[]> {
  const res = await fetch(`${COMMUNITY_BASE}/forums`, apiFetchInit({ headers: authHeaders() }))
  const data = await res.json()
  if (data.success && Array.isArray(data.data)) return data.data
  return []
}

export async function fetchForum(slug: string): Promise<Forum | null> {
  const res = await fetch(`${COMMUNITY_BASE}/forums/${slug}`, apiFetchInit({ headers: authHeaders() }))
  const data = await res.json()
  if (data.success && data.data) return data.data
  return null
}

export async function fetchForumPosts(
  slug: string,
  opts?: {
    page?: number
    limit?: number
    sort?: 'newest' | 'top' | 'hot'
    /** Khớp một giá trị trong rssCategories (tin crawl) */
    category?: string
    /** Khóa chủ đề tin (planets, stars…) */
    topic?: string
    /** Tìm tiêu đề (+ nội dung với thảo luận), tối thiểu 2 ký tự */
    q?: string
    /** Hashtag (thảo luận) */
    tag?: string
    courseSlug?: string
    lessonSlug?: string
    pathSource?: 'course' | 'learning-path'
    learningLessonId?: string
  }
): Promise<{ data: Post[]; total: number; page: number; limit: number }> {
  const params = new URLSearchParams()
  if (opts?.page) params.set('page', String(opts.page))
  if (opts?.limit) params.set('limit', String(opts.limit))
  if (opts?.sort) params.set('sort', opts.sort)
  if (opts?.category) params.set('category', opts.category)
  if (opts?.topic) params.set('topic', opts.topic)
  if (opts?.q) params.set('q', opts.q)
  if (opts?.tag) params.set('tag', opts.tag)
  if (opts?.courseSlug) params.set('courseSlug', opts.courseSlug)
  if (opts?.lessonSlug) params.set('lessonSlug', opts.lessonSlug)
  if (opts?.pathSource) params.set('pathSource', opts.pathSource)
  if (opts?.learningLessonId) params.set('learningLessonId', opts.learningLessonId)
  const q = params.toString()
  const res = await fetch(`${COMMUNITY_BASE}/forums/${slug}/posts${q ? `?${q}` : ''}`, apiFetchInit({ headers: authHeaders() }))
  const json = await res.json()
  if (json.success) return { data: json.data || [], total: json.total || 0, page: json.page || 1, limit: json.limit || 20 }
  return { data: [], total: 0, page: 1, limit: 20 }
}

export async function fetchNews(opts?: {
  page?: number
  limit?: number
  category?: string
  /** Khóa chủ đề tin (planets, stars…) */
  topic?: string
  q?: string
  /** newest | hot (lượt xem) | top (vote) */
  sort?: 'newest' | 'hot' | 'top'
}): Promise<{ data: Post[]; total: number }> {
  const params = new URLSearchParams()
  if (opts?.page) params.set('page', String(opts.page))
  if (opts?.limit) params.set('limit', String(opts.limit))
  if (opts?.category) params.set('category', opts.category)
  if (opts?.topic) params.set('topic', opts.topic)
  if (opts?.q) params.set('q', opts.q)
  if (opts?.sort && opts.sort !== 'newest') params.set('sort', opts.sort)
  const q = params.toString()
  const res = await fetch(`${COMMUNITY_BASE}/news${q ? `?${q}` : ''}`, apiFetchInit({ headers: authHeaders() }))
  const json = await res.json()
  if (json.success) return { data: json.data || [], total: json.total || 0 }
  return { data: [], total: 0 }
}

/** Danh sách category từ tin đã crawl (để filter). */
export async function fetchNewsCategories(): Promise<string[]> {
  const res = await fetch(`${COMMUNITY_BASE}/news/categories`, apiFetchInit({ headers: authHeaders() }))
  const json = await res.json()
  if (json.success && Array.isArray(json.data)) return json.data
  return []
}

export interface NewsTopicCount {
  key: string
  label: string
  count: number
}

/** Chủ đề tin (nhãn tiếng Việt) kèm số bài — chỉ chủ đề đã có tin. */
export async function fetchNewsTopics(): Promise<NewsTopicCount[]> {
  try {
    const res = await fetch(`${COMMUNITY_BASE}/news/topics`, apiFetchInit({ headers: authHeaders() }))
    const json = await res.json()
    if (json.success && Array.isArray(json.data)) return json.data
  } catch {
    /* API cũ chưa có /news/topics — coi như chưa có chủ đề */
  }
  return []
}

export interface CommunityTagCount {
  tag: string
  count: number
}

export async function fetchPopularTags(limit = 30): Promise<CommunityTagCount[]> {
  const res = await fetch(`${COMMUNITY_BASE}/community/tags?limit=${limit}`, apiFetchInit({ cache: 'no-store' }))
  const json = await res.json()
  if (json.success && Array.isArray(json.data)) return json.data
  return []
}

export async function searchCommunityPosts(opts: {
  q?: string
  scope?: 'all' | 'news' | 'discussion'
  forumSlug?: string
  tag?: string
  category?: string
  topic?: string
  sort?: 'newest' | 'hot' | 'top'
  page?: number
  limit?: number
}): Promise<{ data: Post[]; total: number; needsQuery?: boolean }> {
  const params = new URLSearchParams()
  if (opts.q) params.set('q', opts.q)
  if (opts.scope) params.set('scope', opts.scope)
  if (opts.forumSlug) params.set('forumSlug', opts.forumSlug)
  if (opts.tag) params.set('tag', opts.tag)
  if (opts.category) params.set('category', opts.category)
  if (opts.topic) params.set('topic', opts.topic)
  if (opts.sort) params.set('sort', opts.sort)
  if (opts.page) params.set('page', String(opts.page))
  if (opts.limit) params.set('limit', String(opts.limit))
  const qs = params.toString()
  const res = await fetch(`${COMMUNITY_BASE}/community/search${qs ? `?${qs}` : ''}`, apiFetchInit({
    headers: authHeaders(),
    cache: 'no-store',
  }))
  const json = await res.json()
  if (json.success) {
    return {
      data: json.data || [],
      total: json.total || 0,
      needsQuery: json.needsQuery,
    }
  }
  return { data: [], total: 0 }
}

export async function fetchPostsByTag(
  tag: string,
  opts?: { page?: number; limit?: number; sort?: 'newest' | 'hot' | 'top' },
): Promise<{ data: Post[]; total: number }> {
  const params = new URLSearchParams()
  if (opts?.page) params.set('page', String(opts.page))
  if (opts?.limit) params.set('limit', String(opts.limit))
  if (opts?.sort) params.set('sort', opts.sort)
  const qs = params.toString()
  const res = await fetch(
    `${COMMUNITY_BASE}/community/tags/${encodeURIComponent(tag)}/posts${qs ? `?${qs}` : ''}`,
    apiFetchInit({ headers: authHeaders(), cache: 'no-store' }),
  )
  const json = await res.json()
  if (json.success) return { data: json.data || [], total: json.total || 0 }
  return { data: [], total: 0 }
}

export async function fetchPost(id: string): Promise<{ post: Post & { comments: Comment[]; myVote?: number | null } } | null> {
  const res = await fetch(`${COMMUNITY_BASE}/posts/${id}`, apiFetchInit({ headers: authHeaders() }))
  const json = await res.json()
  if (json.success && json.data) return { post: json.data }
  return null
}

export async function createPost(
  forumSlug: string,
  body: {
    title: string
    content?: string
    courseId?: string
    courseSlug?: string
    lessonSlug?: string
    pathSource?: 'course' | 'learning-path'
    contextTitle?: string
    learningModuleId?: string
    learningNodeId?: string
    learningLessonId?: string
    tags?: string[]
  },
): Promise<{ success: boolean; data?: Post; gemReward?: CommunityGemReward | null; error?: string; code?: string }> {
  if (!hasClientSession()) {
    return { success: false, error: 'Bạn cần đăng nhập để đăng bài', code: 'AUTH_REQUIRED' }
  }
  const res = await fetch(`${COMMUNITY_BASE}/forums/${forumSlug}/posts`, apiFetchInit({
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  }))
  const json = await res.json().catch(() => ({}))
  if (json.success) return { success: true, data: json.data, gemReward: json.gemReward ?? null }
  if (res.status === 401) {
    return {
      success: false,
      error: json.error || 'Phiên đăng nhập hết hạn — vui lòng đăng nhập lại',
      code: 'AUTH_REQUIRED',
    }
  }
  return { success: false, error: json.error || 'Lỗi tạo bài viết' }
}

export async function addComment(
  postId: string,
  content: string,
  parentId?: string,
): Promise<{ success: boolean; data?: Comment; error?: string; code?: string }> {
  if (!hasClientSession()) {
    return { success: false, error: 'Bạn cần đăng nhập để bình luận', code: 'AUTH_REQUIRED' }
  }
  const res = await fetch(`${COMMUNITY_BASE}/posts/${postId}/comments`, apiFetchInit({
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ content, parentId }),
  }))
  const json = await res.json().catch(() => ({}))
  if (json.success) return { success: true, data: json.data }
  if (res.status === 401) {
    return {
      success: false,
      error: json.error || 'Phiên đăng nhập hết hạn',
      code: 'AUTH_REQUIRED',
    }
  }
  return { success: false, error: json.error || 'Lỗi gửi bình luận' }
}

export async function votePost(postId: string, value: 1 | -1): Promise<{ success: boolean; voteCount?: number; myVote?: number | null; error?: string }> {
  const res = await fetch(`${COMMUNITY_BASE}/posts/${postId}/vote`, apiFetchInit({
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ value }),
  }))
  const json = await res.json()
  if (json.success) return { success: true, voteCount: json.voteCount, myVote: json.myVote }
  return { success: false, error: json.error || 'Lỗi vote' }
}

export async function voteComment(
  commentId: string,
  value: 1 | -1,
): Promise<{ success: boolean; voteCount?: number; myVote?: number | null; gemReward?: CommunityGemReward | null; error?: string }> {
  const res = await fetch(`${COMMUNITY_BASE}/comments/${commentId}/vote`, apiFetchInit({
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ value }),
  }))
  const json = await res.json()
  if (json.success) {
    return { success: true, voteCount: json.voteCount, myVote: json.myVote, gemReward: json.gemReward ?? null }
  }
  return { success: false, error: json.error || 'Lỗi vote' }
}

export async function markCommentHelpful(
  commentId: string,
): Promise<{ success: boolean; data?: Comment; gemReward?: CommunityGemReward | null; error?: string }> {
  const res = await fetch(`${COMMUNITY_BASE}/comments/${commentId}/helpful`, apiFetchInit({
    method: 'POST',
    headers: authHeaders(),
  }))
  const json = await res.json()
  if (json.success) return { success: true, data: json.data, gemReward: json.gemReward ?? null }
  return { success: false, error: json.error || 'Không thể đánh dấu hữu ích' }
}

/** Admin: ghim / bỏ ghim bài viết */
export async function pinPost(postId: string, isPinned: boolean): Promise<{ success: boolean; data?: Post; error?: string }> {
  const res = await fetch(`${COMMUNITY_BASE}/posts/${postId}`, apiFetchInit({
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ isPinned }),
  }))
  const json = await res.json()
  if (json.success) return { success: true, data: json.data }
  return { success: false, error: json.error || 'Lỗi cập nhật' }
}

/** Admin: xóa bài viết */
export async function deletePost(postId: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${COMMUNITY_BASE}/posts/${postId}`, apiFetchInit({ method: 'DELETE', headers: authHeaders() }))
  const json = await res.json()
  if (json.success) return { success: true }
  return { success: false, error: json.error || 'Lỗi xóa' }
}
