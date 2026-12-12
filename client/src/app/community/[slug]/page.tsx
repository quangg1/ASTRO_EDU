'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import {
  fetchForum,
  isNewsForum,
  type Forum,
  type Post,
  NewsForumView,
  DiscussionForumView,
} from '@/features/community/public'
import { OnboardingWelcomeBanner } from '@/features/onboarding/public'
import { parseOnboardingLanding } from '@/lib/onboardingLanding'
import { EmptyState, ButtonLink, Skeleton } from '@/design-system'

function Breadcrumb({ title }: { title?: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-sm text-ds-muted">
      <Link href="/community" className="hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent rounded">
        Cộng đồng
      </Link>
      {title ? (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-ds-subtle" aria-hidden />
          <span className="truncate text-ds-text" aria-current="page">
            {title}
          </span>
        </>
      ) : null}
    </nav>
  )
}

function ForumPageContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const { user, checked } = useAuthStore()
  const [forum, setForum] = useState<Forum | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [composeRequest, setComposeRequest] = useState<{ title: string; nonce: number } | null>(null)
  const landing = parseOnboardingLanding(searchParams)

  useEffect(() => {
    if (!slug) return
    setLoaded(false)
    fetchForum(slug)
      .then((f) => setForum(f))
      .finally(() => setLoaded(true))
  }, [slug])

  // Diễn đàn thảo luận yêu cầu đăng nhập (giữ hành vi cũ); kênh tin công khai.
  useEffect(() => {
    if (checked && !user && forum && !isNewsForum(forum)) {
      const qs = searchParams.toString()
      router.replace(`/login?redirect=${encodeURIComponent(`/community/${slug}${qs ? `?${qs}` : ''}`)}`)
    }
  }, [checked, user, forum, slug, router, searchParams])

  const topicFilter = useCallback(
    (posts: Post[]) => {
      if (!landing.fromOnboarding || !landing.topics.length) return posts
      const needles = landing.topics.map((t) => t.toLowerCase())
      return posts.filter((p) => {
        const tags = (p.tags ?? []).map((t) => t.toLowerCase())
        if (tags.some((t) => needles.some((n) => t.includes(n) || n.includes(t)))) return true
        const title = p.title.toLowerCase()
        return needles.some((n) => title.includes(n.replace(/-/g, ' ')))
      })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [landing.fromOnboarding, landing.topics.join(',')],
  )

  if (!loaded) {
    return (
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-2" role="status" aria-label="Đang tải chuyên mục">
        <Skeleton className="mb-4 h-4 w-40" />
        <Skeleton className="h-40 w-full rounded-ds-panel" />
      </div>
    )
  }

  if (!forum) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 pb-24 pt-6">
        <Breadcrumb />
        <EmptyState
          tone="error"
          title="Không tìm thấy chuyên mục"
          description="Chuyên mục có thể đã được đổi tên hoặc gộp."
          action={
            <ButtonLink href="/community" variant="soft" size="sm">
              Về trang cộng đồng
            </ButtonLink>
          }
        />
      </div>
    )
  }

  if (isNewsForum(forum)) {
    return (
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-2">
        <Breadcrumb title={forum.title} />
        <NewsForumView forum={forum} slug={slug} />
      </div>
    )
  }

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 pb-24 pt-2">
      <Breadcrumb title={forum.title} />
      <DiscussionForumView
        forum={forum}
        slug={slug}
        user={user}
        initialSort={landing.sortOverride}
        postFilter={landing.fromOnboarding && landing.topics.length ? topicFilter : undefined}
        composeRequest={composeRequest}
      >
        {landing.fromOnboarding ? (
          <OnboardingWelcomeBanner
            dismissKey={`onboarding-forum-${slug}`}
            title="Diễn đàn được ghép theo chủ đề onboarding"
            description={
              landing.pinNewbie
                ? 'Bắt đầu với Q&A cho người mới — đừng ngại hỏi bất cứ điều gì!'
                : landing.sortOverride === 'hot'
                  ? 'Đang ưu tiên thảo luận sôi nổi và nội dung chuyên sâu.'
                  : 'Feed được lọc nhẹ theo chủ đề bạn đã chọn.'
            }
          />
        ) : null}
        {landing.pinNewbie ? (
          <div className="rounded-ds-card border border-[rgba(255,181,71,0.35)] bg-[rgba(255,181,71,0.08)] p-4">
            <p className="mb-1 text-xs uppercase tracking-wider text-ds-solar">Gợi ý cho người mới</p>
            <p className="text-sm font-medium text-ds-text">Q&A — Đừng ngại hỏi bất cứ gì!</p>
            <p className="mt-1 text-xs text-ds-muted">
              Bấm «Tạo bài viết» và mô tả thắc mắc — cộng đồng CosmoLearn sẽ giúp bạn.
            </p>
            {user ? (
              <button
                type="button"
                onClick={() => setComposeRequest({ title: 'Câu hỏi cho người mới: ', nonce: Date.now() })}
                className="mt-3 text-xs text-ds-solar hover:underline"
              >
                Viết câu hỏi đầu tiên →
              </button>
            ) : null}
          </div>
        ) : null}
      </DiscussionForumView>
    </div>
  )
}

export default function ForumPage() {
  return (
    <Suspense
      fallback={
        <div className="relative z-10 flex w-full items-center justify-center pt-24 text-ds-text">
          <p className="text-ds-subtle">Đang tải chuyên mục…</p>
        </div>
      }
    >
      <ForumPageContent />
    </Suspense>
  )
}
