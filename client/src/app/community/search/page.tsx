'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import {
  searchCommunityPosts,
  type Post,
  CommunitySearchBar,
  DiscussionPostList,
  NewsCard,
  NewsTopicFilter,
} from '@/features/community/public'
import { EmptyState, Skeleton } from '@/design-system'
import { cn } from '@/lib/cn'

type Scope = 'all' | 'news' | 'discussion'

const SCOPES: { value: Scope; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'news', label: 'Tin thiên văn' },
  { value: 'discussion', label: 'Thảo luận' },
]

const SUGGESTIONS = ['Sao Hỏa', 'Webb', 'hố đen', 'mưa sao băng', 'Mặt Trăng', 'ngoại hành tinh']

function SearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user } = useAuthStore()
  const q = (searchParams.get('q') || '').trim()
  const rawScope = searchParams.get('scope')
  const scope: Scope = rawScope === 'news' || rawScope === 'discussion' ? rawScope : 'all'
  const topic = searchParams.get('topic') || ''

  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  /** Đổi key → ô tìm nhận lại từ khóa (khi bấm gợi ý), không reset khi đang gõ. */
  const [bar, setBar] = useState<{ key: number; value: string | null }>({ key: 0, value: null })

  const pushParams = (patch: Partial<{ q: string; scope: Scope; topic: string }>) => {
    const next = new URLSearchParams()
    const nq = patch.q ?? q
    const ns = patch.scope ?? scope
    const nt = patch.topic ?? topic
    if (nq.length >= 2) next.set('q', nq)
    next.set('scope', ns)
    if (nt && ns !== 'discussion') next.set('topic', nt)
    router.replace(`/community/search?${next.toString()}`, { scroll: false })
  }

  useEffect(() => {
    const hasTopic = Boolean(topic) && scope !== 'discussion'
    if (q.length < 2 && !hasTopic) {
      setPosts([])
      setTotal(0)
      return
    }
    let alive = true
    setLoading(true)
    searchCommunityPosts({
      ...(q.length >= 2 ? { q } : {}),
      scope,
      ...(hasTopic ? { topic } : {}),
      limit: 40,
    }).then((r) => {
      if (!alive) return
      setPosts(r.data)
      setTotal(r.total)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [q, scope, topic])

  const newsPosts = posts.filter((p) => p.forumIsNews)
  const discussionPosts = posts.filter((p) => !p.forumIsNews)
  const active = q.length >= 2 || (Boolean(topic) && scope !== 'discussion')

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 pb-16 pt-2">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-sm text-ds-muted">
        <Link href="/community" className="hover:text-ds-text">
          Cộng đồng
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ds-subtle" aria-hidden />
        <span className="text-ds-text" aria-current="page">
          Tìm kiếm
        </span>
      </nav>

      <header className="mb-6">
        <h1 className="font-display text-display-md text-ds-text">Tìm trong cộng đồng</h1>
        <p className="mt-2 text-sm text-ds-muted">
          Tìm theo tiêu đề và nội dung thảo luận, tiêu đề và tóm tắt tiếng Việt của tin thiên văn.
        </p>
      </header>

      <div className="space-y-4">
        <CommunitySearchBar
          key={bar.key}
          global={false}
          scope={scope}
          initialQuery={bar.value ?? q}
          placeholder="Nhập từ khóa (tối thiểu 2 ký tự)…"
          onLocalSearch={(value) => pushParams({ q: value })}
        />

        <div className="inline-flex rounded-ds-control border border-ds-border bg-ds-base/50 p-1" role="tablist" aria-label="Phạm vi tìm">
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="tab"
              aria-selected={scope === s.value}
              onClick={() => pushParams({ scope: s.value })}
              className={cn(
                'rounded-[calc(var(--radius-control)-4px)] px-3 py-1.5 text-sm font-medium transition-colors',
                scope === s.value ? 'bg-ds-accent-soft text-ds-accent' : 'text-ds-muted hover:text-ds-text',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        {scope !== 'discussion' ? (
          <NewsTopicFilter topics={[]} active={topic} onSelect={(key) => pushParams({ topic: key })} />
        ) : null}
      </div>

      <div className="mt-8">
        {!active ? (
          <div className="rounded-ds-card border border-ds-border bg-ds-surface/40 p-5">
            <p className="text-sm text-ds-muted">Gợi ý tìm nhanh:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    pushParams({ q: s })
                    setBar((b) => ({ key: b.key + 1, value: s }))
                  }}
                  className="rounded-full border border-ds-border bg-white/[0.03] px-3 py-1.5 text-sm text-ds-muted hover:border-ds-border-strong hover:text-ds-text"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div className="space-y-3" role="status" aria-label="Đang tìm">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-ds-card" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            title="Không có kết quả"
            description="Thử từ khóa ngắn hơn, bỏ dấu, hoặc đổi phạm vi tìm."
            size="sm"
          />
        ) : (
          <div className="space-y-10">
            <p className="text-sm text-ds-muted">
              <span className="tabular-nums text-ds-text">{total}</span> kết quả
            </p>
            {newsPosts.length > 0 && scope !== 'discussion' ? (
              <section aria-labelledby="kq-tin">
                <h2 id="kq-tin" className="mb-3 font-heading text-base font-semibold text-ds-text">
                  Tin thiên văn <span className="text-ds-subtle">({newsPosts.length})</span>
                </h2>
                <div className="space-y-3">
                  {newsPosts.map((p) => (
                    <NewsCard key={p._id} post={p} variant="row" />
                  ))}
                </div>
              </section>
            ) : null}
            {discussionPosts.length > 0 && scope !== 'news' ? (
              <section aria-labelledby="kq-thao-luan">
                <h2 id="kq-thao-luan" className="mb-3 font-heading text-base font-semibold text-ds-text">
                  Thảo luận <span className="text-ds-subtle">({discussionPosts.length})</span>
                </h2>
                <DiscussionPostList posts={discussionPosts} user={user} showForum />
              </section>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

export default function CommunitySearchPage() {
  return (
    <Suspense fallback={<div className="relative z-10 w-full pt-24 text-center text-ds-subtle">Đang tải…</div>}>
      <SearchContent />
    </Suspense>
  )
}
