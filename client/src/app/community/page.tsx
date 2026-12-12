'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, MessagesSquare, Newspaper, Search } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import {
  fetchForums,
  fetchForumPosts,
  fetchNews,
  fetchNewsTopics,
  fetchPopularTags,
  isNewsForum,
  type CommunityTagCount,
  type Forum,
  type NewsTopicCount,
  type Post,
  CommunitySearchBar,
  DiscussionPostList,
  NewsCard,
  NewsHero,
  NewsHotRow,
  NewsTopicFilter,
  TagChips,
} from '@/features/community/public'
import { ButtonLink, EmptyState, Skeleton, SkeletonGrid } from '@/design-system'

const NEWS_SLUG = 'tin-thien-van'

function SectionTitle({
  id,
  eyebrow,
  title,
  action,
}: {
  id?: string
  eyebrow: string
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="ds-eyebrow mb-1">{eyebrow}</p>
        <h2 id={id} className="font-heading text-xl font-semibold tracking-tight text-ds-text md:text-2xl">
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}

export default function CommunityPage() {
  const { user } = useAuthStore()
  const [forums, setForums] = useState<Forum[]>([])
  const [latest, setLatest] = useState<Post[]>([])
  const [hot, setHot] = useState<Post[]>([])
  const [topics, setTopics] = useState<NewsTopicCount[]>([])
  const [tags, setTags] = useState<CommunityTagCount[]>([])
  const [discussions, setDiscussions] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [discussionsLoading, setDiscussionsLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetchForums(),
      fetchNews({ limit: 8, sort: 'newest' }),
      fetchNews({ limit: 10, sort: 'hot' }),
      fetchNewsTopics(),
      fetchPopularTags(14),
    ])
      .then(([f, newestRes, hotRes, topicList, tagList]) => {
        setForums(f)
        setLatest(newestRes.data)
        setHot(hotRes.data)
        setTopics(topicList)
        setTags(tagList)
        setLoading(false)
        // Thảo luận mới nhất: 3 bài/diễn đàn, gộp rồi lấy 6 bài mới nhất (tải sau phần tin).
        const discussionForums = f.filter((x) => !isNewsForum(x))
        return Promise.all(
          discussionForums.map((forum) =>
            fetchForumPosts(forum.slug, { limit: 3, sort: 'newest' })
              .then((r) => r.data.map((p) => ({ ...p, forumSlug: forum.slug, forumTitle: forum.title })))
              .catch(() => [] as Post[]),
          ),
        ).then((lists) => {
          const merged = lists
            .flat()
            .sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime())
          setDiscussions(merged.slice(0, 6))
        })
      })
      .catch(() => {
        /* hiển thị trạng thái trống */
      })
      .finally(() => {
        setLoading(false)
        setDiscussionsLoading(false)
      })
  }, [])

  const newsForum = forums.find((f) => isNewsForum(f))
  const discussionForums = forums.filter((f) => !isNewsForum(f))
  const heroPosts = latest.slice(0, 5)
  const morePosts = latest.slice(5, 8)
  // "Đang được quan tâm" chỉ có nghĩa khi khác danh sách mới nhất.
  const latestIds = new Set(heroPosts.map((p) => p._id))
  const hotOnly = hot.filter((p) => !latestIds.has(p._id) && (p.viewCount || 0) > 0)

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-2">
      {/* Header */}
      <header className="relative mb-10 overflow-hidden rounded-ds-hero border border-ds-border bg-ds-surface/70 p-6 md:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full opacity-60 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, rgba(126,231,255,0.22), transparent)' }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, rgba(167,139,250,0.22), transparent)' }}
        />
        <p className="ds-eyebrow relative mb-3">Cộng đồng CosmoLearn</p>
        <h1 className="relative max-w-3xl font-display text-display-lg text-ds-text text-balance">
          Tin thiên văn mới mỗi ngày &amp; nơi hỏi đáp cùng nhau
        </h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-ds-muted md:text-base">
          Đọc tin từ NASA, ESA, ESO, Webb… với tóm tắt tiếng Việt, rồi mang câu hỏi vào diễn đàn để thảo luận với
          người học khác.
        </p>
        <CommunitySearchBar className="relative mt-5 max-w-xl" />
        <nav className="relative mt-5 flex flex-wrap gap-2" aria-label="Đi nhanh">
          <a
            href="#tin-thien-van"
            className="inline-flex items-center gap-1.5 rounded-full border border-ds-border bg-white/[0.04] px-3 py-1.5 text-sm text-ds-muted hover:text-ds-text"
          >
            <Newspaper className="h-4 w-4" aria-hidden />
            Tin thiên văn
            {newsForum ? <span className="text-xs tabular-nums text-ds-subtle">{newsForum.postCount}</span> : null}
          </a>
          <a
            href="#dien-dan"
            className="inline-flex items-center gap-1.5 rounded-full border border-ds-border bg-white/[0.04] px-3 py-1.5 text-sm text-ds-muted hover:text-ds-text"
          >
            <MessagesSquare className="h-4 w-4" aria-hidden />
            Diễn đàn
            <span className="text-xs tabular-nums text-ds-subtle">{discussionForums.length}</span>
          </a>
          <Link
            href="/community/search"
            className="inline-flex items-center gap-1.5 rounded-full border border-ds-border bg-white/[0.04] px-3 py-1.5 text-sm text-ds-muted hover:text-ds-text"
          >
            <Search className="h-4 w-4" aria-hidden />
            Tìm nâng cao
          </Link>
        </nav>
      </header>

      {/* Tin thiên văn */}
      <section aria-labelledby="tin-thien-van-title" id="tin-thien-van" className="mb-14 scroll-mt-24">
        <SectionTitle
          id="tin-thien-van-title"
          eyebrow="Bản tin"
          title="Tin thiên văn mới"
          action={
            <Link
              href={`/community/${NEWS_SLUG}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-ds-accent hover:underline underline-offset-4"
            >
              Xem tất cả tin
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />
        {topics.length ? (
          <NewsTopicFilter
            className="mb-5"
            topics={topics}
            showAll={false}
            hrefFor={(key) => `/community/${NEWS_SLUG}${key ? `?topic=${encodeURIComponent(key)}` : ''}`}
          />
        ) : null}

        {loading ? (
          <div className="space-y-4" role="status" aria-label="Đang tải tin">
            <Skeleton className="h-[320px] w-full rounded-ds-panel md:h-[420px]" />
          </div>
        ) : heroPosts.length ? (
          <div className="space-y-4">
            <NewsHero posts={heroPosts} />
            {morePosts.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {morePosts.map((p) => (
                  <NewsCard key={p._id} post={p} />
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="Chưa có tin thiên văn"
            description="Tin được tổng hợp tự động mỗi ngày từ các nguồn uy tín — quay lại sau nhé."
            size="sm"
          />
        )}
      </section>

      {hotOnly.length >= 3 ? (
        <section aria-labelledby="tin-hot-title" className="mb-14">
          <SectionTitle id="tin-hot-title" eyebrow="Xu hướng" title="Đang được quan tâm" />
          <NewsHotRow posts={hotOnly} />
        </section>
      ) : null}

      {/* Diễn đàn */}
      <section aria-labelledby="dien-dan-title" id="dien-dan" className="mb-14 scroll-mt-24">
        <SectionTitle id="dien-dan-title" eyebrow="Thảo luận" title="Diễn đàn" />
        {loading ? (
          <SkeletonGrid count={4} className="lg:grid-cols-2" />
        ) : discussionForums.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {discussionForums.map((f) => (
              <li key={f._id}>
                <Link
                  href={`/community/${f.slug}`}
                  className="group flex h-full items-start gap-4 rounded-ds-card border border-ds-border bg-ds-surface/60 p-4 transition-colors hover:border-ds-border-strong hover:bg-ds-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent md:p-5"
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ds-border bg-ds-accent-soft text-2xl"
                    aria-hidden
                  >
                    {f.icon || '💬'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-heading text-base font-semibold text-ds-text group-hover:text-ds-accent">
                        {f.title}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-ds-subtle transition-transform group-hover:translate-x-1 group-hover:text-ds-accent"
                        aria-hidden
                      />
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-ds-muted">{f.description}</span>
                    <span className="mt-2 block text-xs text-ds-subtle">
                      <span className="tabular-nums text-ds-text/80">{f.postCount}</span> bài viết
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Chưa có diễn đàn" size="sm" />
        )}
      </section>

      {/* Thảo luận mới + hashtag */}
      <section aria-labelledby="thao-luan-moi-title" className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <SectionTitle
            id="thao-luan-moi-title"
            eyebrow="Mới cập nhật"
            title="Thảo luận gần đây"
            action={
              user ? null : (
                <ButtonLink href="/login?redirect=/community" variant="soft" size="sm">
                  Đăng nhập để tham gia
                </ButtonLink>
              )
            }
          />
          {discussionsLoading ? (
            <div className="space-y-3" role="status" aria-label="Đang tải thảo luận">
              {[0, 1, 2].map((i) => (
                <div key={i} className="ds-skeleton h-28 rounded-ds-card" />
              ))}
            </div>
          ) : (
            <DiscussionPostList
              posts={discussions}
              user={user}
              showForum
              emptyTitle="Chưa có thảo luận nào"
              emptyDescription="Chọn một diễn đàn ở trên và mở đầu cuộc trò chuyện đầu tiên."
            />
          )}
        </div>
        <aside className="space-y-4">
          <div className="rounded-ds-card border border-ds-border bg-ds-surface/50 p-4">
            {tags.length ? (
              <TagChips tags={tags} title="Hashtag phổ biến" />
            ) : (
              <p className="text-sm text-ds-muted">Chưa có hashtag — gõ #chủ-đề trong bài viết để tạo.</p>
            )}
          </div>
          <div className="rounded-ds-card border border-ds-border bg-ds-surface/50 p-4 text-sm leading-relaxed text-ds-muted">
            <p className="mb-1 font-heading font-semibold text-ds-text">Quy tắc cộng đồng</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Tôn trọng, không công kích cá nhân.</li>
              <li>Trích nguồn khi chia sẻ số liệu, hình ảnh.</li>
              <li>Báo cáo nội dung sai lệch bằng nút “Báo cáo”.</li>
            </ul>
          </div>
        </aside>
      </section>
    </div>
  )
}
