'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { PenLine, X } from 'lucide-react'
import {
  createPost,
  fetchForumPosts,
  fetchPopularTags,
  type Forum,
  type Post,
} from '@/features/community/api/communityApi'
import { hasClientSession } from '@/features/auth/public'
import {
  createPostBodyFromContext,
  parseComposeContext,
  suggestPostTitle,
} from '@/features/community/lib/composeContext'
import { isHtmlFragmentEmpty } from '@/features/community/lib/postContent'
import { syncCommunityGemReward } from '@/features/community/lib/communityGemReward'
import { LearningComposeBanner } from '@/features/community/ui/learning/LearningComposeBanner'
import { CommunitySearchBar } from '@/features/community/ui/shared/CommunitySearchBar'
import { PostSortBar } from '@/features/community/ui/shared/PostSortBar'
import { TagChips } from '@/features/community/ui/shared/TagChips'
import { DiscussionPostList } from '@/features/community/ui/discussion/DiscussionPostList'
import { readRouteCache, writeRouteCache } from '../../lib/clientRouteCache'
import { Button } from '@/design-system'

const RichTextEditor = dynamic(() => import('@/components/studio/RichTextEditor'), {
  ssr: false,
  loading: () => (
    <div className="min-h-[180px] rounded-xl border border-ds-border bg-ds-surface/70 animate-pulse" aria-hidden />
  ),
})

type Sort = 'newest' | 'hot' | 'top'

const PAGE_SIZE = 20

type Props = {
  forum: Forum
  slug: string
  user: { id: string } | null
  /** Sắp xếp ban đầu (vd. onboarding ?sort=hot) */
  initialSort?: Sort | null
  /** Khối phụ dưới header (banner onboarding, gợi ý cho người mới…) */
  children?: ReactNode
  /** Lọc nhẹ phía client (onboarding theo chủ đề) — trả lại list gốc nếu rỗng */
  postFilter?: (posts: Post[]) => Post[]
  /** Mở form với tiêu đề gợi ý (đổi giá trị để mở lại) */
  composeRequest?: { title: string; nonce: number } | null
}

/**
 * Diễn đàn thảo luận: header rõ ràng (biểu tượng, mô tả, số bài, nút đăng),
 * tìm kiếm + sắp xếp + hashtag, form đăng bài (kể cả ngữ cảnh bài học), danh sách bài, "Xem thêm".
 */
export function DiscussionForumView({ forum, slug, user, initialSort, children, postFilter, composeRequest }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const composeContext = useMemo(() => parseComposeContext(searchParams), [searchParams])

  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<Sort>(initialSort || 'newest')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [showNewPost, setShowNewPost] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [tagFilter, setTagFilter] = useState('')
  const [searchQ, setSearchQ] = useState('')
  const [searchResetKey, setSearchResetKey] = useState(0)
  const [debouncedQ, setDebouncedQ] = useState('')
  const [popularTags, setPopularTags] = useState<{ tag: string; count: number }[]>([])
  const composeRef = useRef<HTMLDivElement>(null)
  const requestId = useRef(0)

  const contextFilterActive = Boolean(
    composeContext &&
      (composeContext.lessonSlug || composeContext.learningLessonId || composeContext.courseSlug),
  )

  useEffect(() => {
    if (initialSort) setSort(initialSort)
  }, [initialSort])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchQ.trim()), 400)
    return () => clearTimeout(t)
  }, [searchQ])

  useEffect(() => {
    if (searchParams.get('compose') === '1') setShowNewPost(true)
    if (composeContext && searchParams.get('prefill') === '1') {
      const suggested = suggestPostTitle(composeContext)
      if (suggested) setNewTitle((t) => t || suggested)
    }
  }, [searchParams, composeContext])

  useEffect(() => {
    if (!composeRequest) return
    setShowNewPost(true)
    setNewTitle((t) => t || composeRequest.title)
  }, [composeRequest])

  useEffect(() => {
    if (showNewPost) composeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showNewPost])

  useEffect(() => {
    fetchPopularTags(16).then(setPopularTags)
  }, [])

  const listOpts = useMemo(() => {
    const opts: NonNullable<Parameters<typeof fetchForumPosts>[1]> = { limit: PAGE_SIZE, sort }
    if (tagFilter) opts.tag = tagFilter
    if (debouncedQ.length >= 2) opts.q = debouncedQ
    if (composeContext?.pathSource) opts.pathSource = composeContext.pathSource
    if (composeContext?.courseSlug) {
      opts.courseSlug = composeContext.courseSlug
      if (composeContext.lessonSlug) opts.lessonSlug = composeContext.lessonSlug
    }
    if (composeContext?.learningLessonId) opts.learningLessonId = composeContext.learningLessonId
    return opts
  }, [sort, tagFilter, debouncedQ, composeContext])

  useEffect(() => {
    const id = ++requestId.current
    const listKey = `forum-posts:${slug}:${JSON.stringify({ ...listOpts, page: 1 })}`
    const cached = readRouteCache<{ data: Post[]; total: number }>(listKey)
    if (cached) {
      setPosts(cached.data)
      setTotal(cached.total)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setPage(1)
    fetchForumPosts(slug, { ...listOpts, page: 1 }).then((r) => {
      if (id !== requestId.current) return
      writeRouteCache(listKey, { data: r.data, total: r.total })
      setPosts(r.data)
      setTotal(r.total)
      setLoading(false)
    })
  }, [slug, listOpts])

  const loadMore = async () => {
    const next = page + 1
    const id = requestId.current
    setLoadingMore(true)
    const r = await fetchForumPosts(slug, { ...listOpts, page: next })
    setLoadingMore(false)
    if (id !== requestId.current) return
    setPage(next)
    setPosts((prev) => {
      const seen = new Set(prev.map((p) => p._id))
      return [...prev, ...r.data.filter((p) => !seen.has(p._id))]
    })
    setTotal(r.total)
  }

  const goLogin = () => {
    const qs = typeof window !== 'undefined' ? window.location.search : ''
    router.push(`/login?redirect=${encodeURIComponent(`/community/${slug}${qs}`)}`)
  }

  const openComposer = () => {
    if (!user) {
      goLogin()
      return
    }
    setShowNewPost(true)
  }

  const handleCreatePost = async () => {
    if (!newTitle.trim()) return
    if (!user || !hasClientSession()) {
      goLogin()
      return
    }
    setSubmitting(true)
    const learningFields = composeContext ? createPostBodyFromContext(composeContext) : {}
    const res = await createPost(slug, {
      title: newTitle.trim().slice(0, 300),
      content: isHtmlFragmentEmpty(newContent) ? '' : newContent.trim(),
      ...learningFields,
    })
    setSubmitting(false)
    if (res.success && res.data) {
      void syncCommunityGemReward(res.gemReward)
      setShowNewPost(false)
      setNewTitle('')
      setNewContent('')
      setPosts((p) => [res.data!, ...p])
      setTotal((t) => t + 1)
      if (composeContext) {
        const next = new URLSearchParams(searchParams.toString())
        next.delete('compose')
        next.delete('prefill')
        const qs = next.toString()
        router.replace(`/community/${slug}${qs ? `?${qs}` : ''}`, { scroll: false })
      }
    } else if (res.code === 'AUTH_REQUIRED') {
      goLogin()
    } else {
      alert(res.error || 'Không đăng được bài')
    }
  }

  const titlePlaceholder = composeContext?.lessonTitle
    ? `Ví dụ: Không hiểu phần "${composeContext.lessonTitle}"…`
    : composeContext?.courseTitle
      ? `Ví dụ: Câu hỏi về "${composeContext.courseTitle}"…`
      : 'Tiêu đề ngắn gọn, nêu rõ vấn đề'

  const shownPosts = useMemo(() => {
    if (!postFilter) return posts
    const filtered = postFilter(posts)
    return filtered.length ? filtered : posts
  }, [posts, postFilter])

  const filtering = Boolean(tagFilter || debouncedQ.length >= 2)

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="rounded-ds-panel border border-ds-border bg-ds-surface/70 p-5 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ds-border bg-ds-accent-soft text-2xl md:h-14 md:w-14 md:text-3xl"
              aria-hidden
            >
              {forum.icon || '💬'}
            </span>
            <div className="min-w-0">
              <p className="ds-eyebrow mb-1">Diễn đàn thảo luận</p>
              <h1 className="font-display text-display-md text-ds-text">{forum.title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ds-muted md:text-base">{forum.description}</p>
              <p className="mt-2 text-xs text-ds-subtle">
                <span className="tabular-nums text-ds-text">{total}</span> bài · gõ #chủ-đề trong bài để gắn hashtag
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            onClick={() => (showNewPost ? setShowNewPost(false) : openComposer())}
            className="w-full shrink-0 sm:w-auto"
          >
            {showNewPost ? <X aria-hidden /> : <PenLine aria-hidden />}
            {showNewPost ? 'Đóng' : composeContext ? 'Đặt câu hỏi' : user ? 'Tạo bài viết' : 'Đăng nhập để đăng bài'}
          </Button>
        </div>
      </header>

      {children}

      {composeContext && contextFilterActive && !showNewPost && (
        <p className="rounded-ds-card border border-[rgba(167,139,250,0.3)] bg-[rgba(139,92,246,0.1)] px-4 py-2.5 text-sm text-[#ddd6fe]">
          Đang hiển thị câu hỏi liên quan tới bài học này.{' '}
          <Link href={`/community/${slug}`} className="text-ds-accent underline underline-offset-2">
            Xem tất cả trong {forum.title}
          </Link>
        </p>
      )}

      {showNewPost && user && (
        <div ref={composeRef} className="scroll-mt-24 rounded-ds-panel border border-ds-accent-strong bg-ds-surface/90 p-5">
          <h2 className="mb-3 font-heading text-lg font-semibold text-ds-text">
            {composeContext ? 'Đặt câu hỏi học tập' : 'Tạo bài viết mới'}
          </h2>
          {composeContext && <LearningComposeBanner context={composeContext} />}
          <div className="mb-3">
            <div className="mb-1.5 flex items-end justify-between gap-2">
              <label htmlFor="new-post-title" className="text-xs text-ds-muted">
                Tiêu đề
              </label>
              <span className="text-[11px] tabular-nums text-ds-subtle">{newTitle.length}/300</span>
            </div>
            <input
              id="new-post-title"
              type="text"
              value={newTitle}
              maxLength={300}
              onChange={(e) => setNewTitle(e.target.value)}
              className="h-11 w-full rounded-ds-control border border-ds-border bg-ds-base/60 px-4 text-ds-text placeholder:text-ds-subtle focus:border-ds-accent-strong focus:outline-none focus:ring-2 focus:ring-ds-accent/30"
              placeholder={titlePlaceholder}
            />
          </div>
          <RichTextEditor
            value={newContent}
            onChange={setNewContent}
            placeholder={composeContext ? 'Mô tả thắc mắc, đính kèm ảnh nếu cần…' : 'Nội dung (tùy chọn) — gõ #sao-hỏa để gắn hashtag'}
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowNewPost(false)}>
              Hủy
            </Button>
            <Button variant="primary" onClick={() => void handleCreatePost()} disabled={submitting || !newTitle.trim()}>
              {submitting ? 'Đang đăng…' : 'Đăng bài'}
            </Button>
          </div>
        </div>
      )}

      {/* Công cụ */}
      <section aria-label="Tìm và lọc bài" className="space-y-3 rounded-ds-card border border-ds-border bg-ds-surface/40 p-4">
        <CommunitySearchBar
          key={searchResetKey}
          global={false}
          scope="discussion"
          initialQuery={searchQ}
          onLocalSearch={(q) => setSearchQ(q)}
          placeholder="Tìm trong tiêu đề và nội dung…"
          compact
        />
        <PostSortBar sort={sort} onSortChange={(s) => setSort(s)} variant="discussion" />
        <TagChips tags={popularTags} activeTag={tagFilter} onSelect={(t) => setTagFilter(t)} />
      </section>

      {!user && (
        <p className="text-sm text-ds-muted">
          <button type="button" className="text-ds-accent underline underline-offset-2" onClick={goLogin}>
            Đăng nhập
          </button>{' '}
          để đăng bài, bình chọn và bình luận.
        </p>
      )}

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Đang tải bài viết">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ds-skeleton h-28 rounded-ds-card" />
          ))}
        </div>
      ) : (
        <DiscussionPostList
          posts={shownPosts}
          user={user}
          onVoteChange={(postId, voteCount, myVote) => {
            setPosts((prev) =>
              prev.map((p) => (p._id === postId ? { ...p, voteCount, myVote: myVote ?? undefined } : p)),
            )
          }}
          onLoginRequired={goLogin}
          emptyTitle={filtering ? 'Không tìm thấy bài phù hợp' : 'Chưa có bài viết nào'}
          emptyDescription={
            filtering
              ? 'Thử từ khóa khác hoặc bỏ lọc hashtag.'
              : 'Hãy là người mở đầu cuộc thảo luận — câu hỏi nào cũng đáng được hỏi.'
          }
          emptyAction={
            filtering ? (
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  setTagFilter('')
                  setSearchQ('')
                  setSearchResetKey((k) => k + 1)
                }}
              >
                Bỏ lọc
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={openComposer}>
                <PenLine aria-hidden />
                Viết bài đầu tiên
              </Button>
            )
          }
        />
      )}

      {!loading && posts.length < total ? (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => void loadMore()} disabled={loadingMore}>
            {loadingMore ? 'Đang tải…' : `Xem thêm bài (${total - posts.length})`}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
