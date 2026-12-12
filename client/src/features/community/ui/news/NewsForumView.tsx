'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import {
  fetchForumPosts,
  fetchNewsTopics,
  type Forum,
  type NewsTopicCount,
  type Post,
} from '@/features/community/api/communityApi'
import { newsTopicMeta } from '@/features/community/lib/newsTopics'
import { NewsHero } from '@/features/community/ui/news/NewsHero'
import { NewsCard } from '@/features/community/ui/news/NewsCard'
import { NewsTopicFilter } from '@/features/community/ui/news/NewsTopicFilter'
import { Button, EmptyState, Skeleton, SkeletonGrid } from '@/design-system'
import { cn } from '@/lib/cn'

type Sort = 'newest' | 'hot' | 'top'

const PAGE_SIZE = 18
const HERO_COUNT = 5

const SORTS: { value: Sort; label: string }[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'hot', label: 'Đang được xem' },
  { value: 'top', label: 'Được thích' },
]

type Props = {
  forum: Forum
  slug: string
}

/**
 * Trang kênh tin: hero (tin nổi bật + tin mới), lọc chủ đề, tìm kiếm, sắp xếp, "Xem thêm".
 * Chủ đề đồng bộ với URL (?topic=) để chia sẻ / quay lại được.
 */
export function NewsForumView({ forum, slug }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const topic = searchParams.get('topic') || ''
  /** Lọc metadata RSS cũ (link cũ ?category=) — vẫn hỗ trợ. */
  const category = searchParams.get('category') || ''

  const [topics, setTopics] = useState<NewsTopicCount[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<Sort>('newest')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const requestId = useRef(0)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchNewsTopics().then(setTopics)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim().length >= 2 ? q.trim() : ''), 350)
    return () => clearTimeout(t)
  }, [q])

  /** Đổi bộ lọc → tải lại trang 1. */
  useEffect(() => {
    const id = ++requestId.current
    setLoading(true)
    setPage(1)
    fetchForumPosts(slug, {
      page: 1,
      limit: PAGE_SIZE,
      sort,
      ...(topic ? { topic } : {}),
      ...(category ? { category } : {}),
      ...(debouncedQ ? { q: debouncedQ } : {}),
    }).then((r) => {
      if (id !== requestId.current) return
      setPosts(r.data)
      setTotal(r.total)
      setLoading(false)
    })
  }, [slug, sort, topic, category, debouncedQ])

  const loadMore = async () => {
    const next = page + 1
    const id = requestId.current
    setLoadingMore(true)
    const r = await fetchForumPosts(slug, {
      page: next,
      limit: PAGE_SIZE,
      sort,
      ...(topic ? { topic } : {}),
      ...(category ? { category } : {}),
      ...(debouncedQ ? { q: debouncedQ } : {}),
    })
    setLoadingMore(false)
    if (id !== requestId.current) return
    setPage(next)
    setPosts((prev) => {
      const seen = new Set(prev.map((p) => p._id))
      return [...prev, ...r.data.filter((p) => !seen.has(p._id))]
    })
    setTotal(r.total)
  }

  const setUrlParams = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      const qs = next.toString()
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  /* Ctrl/⌘+K → ô tìm kiếm */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const filtered = Boolean(topic || category || debouncedQ)
  const showHero = !filtered && sort === 'newest' && posts.length >= 3
  const heroPosts = showHero ? posts.slice(0, HERO_COUNT) : []
  const gridPosts = showHero ? posts.slice(HERO_COUNT) : posts
  const topicMeta = newsTopicMeta(topic)

  const clearFilters = () => {
    setQ('')
    setUrlParams({ topic: '', category: '' })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="relative overflow-hidden rounded-ds-panel border border-ds-border bg-ds-surface/70 p-5 md:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, rgba(255,181,71,0.28), transparent)' }}
        />
        <p className="ds-eyebrow relative mb-2">Bản tin thiên văn</p>
        <h1 className="relative font-display text-display-md text-ds-text">{forum.title}</h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-ds-muted md:text-base">
          Tin mới từ NASA, ESA, ESO, Webb, Hubble và các trang thiên văn uy tín — kèm tiêu đề và tóm tắt tiếng Việt
          tự động. Mở tin để đọc tóm tắt, xem ảnh và đi tới bản gốc.
        </p>
        <p className="relative mt-3 text-xs text-ds-subtle">
          <span className="tabular-nums text-ds-text">{total}</span> tin
          {topicMeta ? <> · chủ đề <span className="text-ds-accent">{topicMeta.label}</span></> : null}
        </p>
      </header>

      {/* Bộ lọc */}
      <section aria-label="Bộ lọc tin" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">Tìm tin</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ds-subtle" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tiêu đề, tóm tắt…"
              className="h-10 w-full rounded-ds-control border border-ds-border bg-ds-base/60 pl-9 pr-9 text-sm text-ds-text placeholder:text-ds-subtle focus:border-ds-accent-strong focus:outline-none focus:ring-2 focus:ring-ds-accent/30"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ds-subtle hover:text-ds-text"
                aria-label="Xóa từ khóa"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </label>

          <div className="inline-flex shrink-0 rounded-ds-control border border-ds-border bg-ds-base/50 p-1" role="radiogroup" aria-label="Sắp xếp">
            {SORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={sort === s.value}
                onClick={() => setSort(s.value)}
                className={cn(
                  'rounded-[calc(var(--radius-control)-4px)] px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                  sort === s.value ? 'bg-ds-accent-soft text-ds-accent' : 'text-ds-muted hover:text-ds-text',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <NewsTopicFilter
          topics={topics}
          active={topic}
          onSelect={(key) => setUrlParams({ topic: key, category: '' })}
        />

        {filtered ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-ds-muted">
            <span>
              {loading ? 'Đang tìm…' : `${total} kết quả`}
              {category ? <> · nhãn nguồn “{category}”</> : null}
              {debouncedQ ? <> · từ khóa “{debouncedQ}”</> : null}
            </span>
            <button type="button" onClick={clearFilters} className="text-ds-accent underline-offset-2 hover:underline">
              Xóa lọc
            </button>
          </div>
        ) : null}
      </section>

      {/* Kết quả */}
      {loading ? (
        <div className="space-y-4" role="status" aria-label="Đang tải tin">
          {!filtered && sort === 'newest' ? <Skeleton className="h-[320px] w-full rounded-ds-panel md:h-[420px]" /> : null}
          <SkeletonGrid count={6} media />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          title={filtered ? 'Không có tin phù hợp' : 'Chưa có tin thiên văn'}
          description={
            filtered
              ? 'Thử chủ đề khác hoặc bỏ bớt từ khóa.'
              : 'Tin được tổng hợp tự động mỗi ngày — hãy quay lại sau ít phút.'
          }
          action={
            filtered ? (
              <Button variant="soft" size="sm" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-8">
          {heroPosts.length ? <NewsHero posts={heroPosts} /> : null}
          {gridPosts.length ? (
            <section aria-label="Danh sách tin">
              {heroPosts.length ? <h2 className="mb-4 font-heading text-lg font-semibold text-ds-text">Tất cả tin</h2> : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gridPosts.map((p, i) => (
                  <NewsCard key={p._id} post={p} priority={!heroPosts.length && i < 3} />
                ))}
              </div>
            </section>
          ) : null}
          {posts.length < total ? (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore ? 'Đang tải…' : `Xem thêm tin (${total - posts.length})`}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
