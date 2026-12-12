'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ChevronRight, Hash } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import { fetchPostsByTag, type Post, DiscussionPostList, PostSortBar } from '@/features/community/public'
import { ButtonLink } from '@/design-system'

type Sort = 'newest' | 'hot' | 'top'

function TagPageContent() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuthStore()
  const tag = decodeURIComponent(String(params.tag || ''))
  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [sort, setSort] = useState<Sort>('newest')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!tag) return
    let alive = true
    setLoading(true)
    fetchPostsByTag(tag, { limit: 40, sort }).then((r) => {
      if (!alive) return
      setPosts(r.data)
      setTotal(r.total)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [tag, sort])

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 pb-16 pt-2">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-sm text-ds-muted">
        <Link href="/community" className="hover:text-ds-text">
          Cộng đồng
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ds-subtle" aria-hidden />
        <span className="text-ds-text" aria-current="page">
          #{tag}
        </span>
      </nav>

      <header className="mb-6 flex items-start gap-4 rounded-ds-panel border border-ds-border bg-ds-surface/70 p-5 md:p-6">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[rgba(167,139,250,0.35)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]"
          aria-hidden
        >
          <Hash className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="ds-eyebrow mb-1">Hashtag</p>
          <h1 className="break-words font-display text-display-md text-ds-text">#{tag}</h1>
          <p className="mt-2 text-sm text-ds-muted">
            <span className="tabular-nums text-ds-text">{total}</span> bài thảo luận gắn thẻ này
          </p>
        </div>
      </header>

      <div className="mb-4">
        <PostSortBar sort={sort} onSortChange={setSort} variant="discussion" />
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Đang tải bài viết">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ds-skeleton h-28 rounded-ds-card" />
          ))}
        </div>
      ) : (
        <DiscussionPostList
          posts={posts}
          user={user}
          showForum
          onLoginRequired={() => router.push(`/login?redirect=${encodeURIComponent(`/community/tags/${tag}`)}`)}
          emptyTitle={`Chưa có bài nào với #${tag}`}
          emptyDescription="Gõ hashtag này trong bài viết của bạn để bắt đầu chủ đề."
          emptyAction={
            <ButtonLink href="/community#dien-dan" variant="soft" size="sm">
              Chọn diễn đàn để viết bài
            </ButtonLink>
          }
        />
      )}
    </div>
  )
}

export default function TagPostsPage() {
  return (
    <Suspense fallback={<div className="relative z-10 w-full pt-24 text-center text-ds-subtle">Đang tải…</div>}>
      <TagPageContent />
    </Suspense>
  )
}
