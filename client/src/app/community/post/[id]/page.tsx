'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Eye, MessageSquare, Pin, ThumbsUp } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import {
  fetchPost,
  addComment,
  votePost,
  pinPost,
  deletePost,
  type Post,
  type Comment,
  looksLikeHtml,
  recordPostDetailView,
  formatRelativeVi,
  NewsArticle,
  PostMarkdown,
  CommentThread,
  PostVoteRail,
  PostLearningContextChip,
  ReportContentButton,
} from '@/features/community/public'
import { UserProfileLink } from '@/features/users/public'
import { canModerate } from '@/lib/roles'
import { RelatedRail, lpLessonUrn, urnOf } from '@/features/graph/public'
import { Button, ButtonLink, EmptyState, Skeleton, SkeletonText } from '@/design-system'
import { cn } from '@/lib/cn'

type PostDetail = Post & { comments: Comment[]; myVote?: number | null }

function Breadcrumb({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-ds-muted">
      {items.map((it, i) => (
        <span key={`${it.label}-${i}`} className="inline-flex min-w-0 items-center gap-1.5">
          {i > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ds-subtle" aria-hidden /> : null}
          {it.href ? (
            <Link href={it.href} className="truncate hover:text-ds-text">
              {it.label}
            </Link>
          ) : (
            <span className="truncate text-ds-text" aria-current="page">
              {it.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

export default function PostPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const { user } = useAuthStore()
  const [data, setData] = useState<{ post: PostDetail } | null>(null)
  const [loading, setLoading] = useState(true)
  const [modAction, setModAction] = useState<'pin' | 'delete' | null>(null)
  const detailViewRecorded = useRef(false)

  useEffect(() => {
    if (!id) return
    detailViewRecorded.current = false
    setLoading(true)
    fetchPost(id)
      .then(setData)
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!id || loading || !data?.post?._id) return
    if (String(data.post._id) !== id) return
    if (detailViewRecorded.current) return
    detailViewRecorded.current = true
    void recordPostDetailView(id).then((viewCount) => {
      if (viewCount == null) return
      setData((d) => (d ? { ...d, post: { ...d.post, viewCount } } : null))
    })
  }, [id, data?.post?._id, loading])

  const goLogin = () => router.push(`/login?redirect=${encodeURIComponent(`/community/post/${id}`)}`)

  const handleAddComment = async (content: string, parentId?: string) => {
    if (!data || !user || !content.trim()) return false
    const res = await addComment(data.post._id, content.trim(), parentId)
    if (res.success && res.data) {
      setData((d) =>
        d
          ? {
              ...d,
              post: {
                ...d.post,
                comments: [...d.post.comments, res.data!],
                commentCount: d.post.commentCount + 1,
              },
            }
          : null,
      )
      return true
    }
    alert(res.error || 'Không gửi được bình luận')
    return false
  }

  const handleVoteComment = (commentId: string, voteCount: number, myVote: number | null | undefined) => {
    setData((d) =>
      d
        ? {
            ...d,
            post: {
              ...d.post,
              comments: d.post.comments.map((c) =>
                c._id === commentId ? { ...c, voteCount, myVote: myVote ?? null } : c,
              ),
            },
          }
        : null,
    )
  }

  const handleMarkHelpful = (commentId: string, updated: Comment) => {
    setData((d) =>
      d
        ? {
            ...d,
            post: {
              ...d.post,
              comments: d.post.comments.map((c) => (c._id === commentId ? { ...c, ...updated } : c)),
            },
          }
        : null,
    )
  }

  const handleVote = async (value: 1 | -1) => {
    if (!data) return
    if (!user) {
      goLogin()
      return
    }
    const res = await votePost(data.post._id, value)
    if (res.success && res.voteCount != null) {
      setData((d) => (d ? { ...d, post: { ...d.post, voteCount: res.voteCount!, myVote: res.myVote } } : null))
    }
  }

  const handlePin = async () => {
    if (!data || !canModerate(user || null)) return
    setModAction('pin')
    const res = await pinPost(data.post._id, !data.post.isPinned)
    setModAction(null)
    if (res.success && res.data) {
      setData((d) => (d ? { ...d, post: { ...d.post, isPinned: res.data!.isPinned } } : null))
    } else {
      alert(res.error || 'Không cập nhật được')
    }
  }

  const handleDelete = async () => {
    if (!data || !canModerate(user || null)) return
    if (!confirm('Xóa bài viết này? Thao tác không thể hoàn tác.')) return
    setModAction('delete')
    const res = await deletePost(data.post._id)
    setModAction(null)
    if (res.success) router.replace('/community')
    else alert(res.error || 'Xóa thất bại')
  }

  if (loading) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-2" role="status" aria-label="Đang tải bài viết">
        <Skeleton className="mb-5 h-4 w-48" />
        <Skeleton className="mb-3 h-9 w-4/5" />
        <Skeleton className="mb-6 h-4 w-1/2" />
        <Skeleton className="mb-6 aspect-[16/10] w-full rounded-ds-panel" />
        <SkeletonText lines={5} />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-6">
        <EmptyState
          tone="error"
          title="Không tìm thấy bài viết"
          description="Bài viết có thể đã bị xóa hoặc ẩn bởi kiểm duyệt viên."
          action={
            <ButtonLink href="/community" variant="soft" size="sm">
              Về trang cộng đồng
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const { post } = data
  const isNewsArticle = Boolean(post.isCrawled || (post.sourceUrl && post.sourceName))
  const isMod = canModerate(user || null)

  const modTools = isMod ? (
    <div className="flex items-center gap-2 sm:ml-auto">
      <Button variant="secondary" size="sm" onClick={handlePin} disabled={modAction !== null}>
        <Pin aria-hidden />
        {modAction === 'pin' ? '…' : post.isPinned ? 'Bỏ ghim' : 'Ghim'}
      </Button>
      <Button variant="danger" size="sm" onClick={handleDelete} disabled={modAction !== null}>
        {modAction === 'delete' ? '…' : 'Xóa'}
      </Button>
    </div>
  ) : null

  /* ── Tin thiên văn ── */
  if (isNewsArticle) {
    const voteButtons = (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleVote(1)}
          aria-pressed={post.myVote === 1}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-ds-control border px-3.5 text-sm transition-colors',
            post.myVote === 1
              ? 'border-ds-accent-strong bg-ds-accent-soft text-ds-accent'
              : 'border-ds-border bg-ds-surface text-ds-muted hover:text-ds-text',
          )}
        >
          <ThumbsUp className="h-4 w-4" aria-hidden />
          Hay
          <span className="tabular-nums">{post.voteCount}</span>
        </button>
      </div>
    )

    return (
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-2">
        <div className="mx-auto max-w-3xl">
          <Breadcrumb
            items={[
              { href: '/community', label: 'Cộng đồng' },
              { href: '/community/tin-thien-van', label: 'Tin thiên văn' },
            ]}
          />
        </div>
        <NewsArticle
          post={post}
          onSourceOpened={(viewCount) => setData((d) => (d ? { ...d, post: { ...d.post, viewCount } } : null))}
          actions={
            <>
              {voteButtons}
              {modTools}
            </>
          }
        />
      </div>
    )
  }

  /* ── Bài thảo luận ── */
  const contentIsHtml = looksLikeHtml(post.content)

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 pb-16 pt-2">
      <Breadcrumb
        items={[
          { href: '/community', label: 'Cộng đồng' },
          { href: '/community#dien-dan', label: 'Thảo luận' },
        ]}
      />

      <article className="flex overflow-hidden rounded-ds-panel border border-ds-border bg-ds-surface/70">
        <PostVoteRail
          postId={post._id}
          voteCount={post.voteCount}
          myVote={post.myVote ?? null}
          user={user}
          onVote={(_pid, voteCount, myVote) =>
            setData((d) => (d ? { ...d, post: { ...d.post, voteCount, myVote } } : null))
          }
          onLoginRequired={goLogin}
        />
        <div className="min-w-0 flex-1 p-5 md:p-7">
          {post.isPinned ? (
            <span className="mb-3 inline-flex items-center gap-1 rounded-full border border-[rgba(255,181,71,0.4)] bg-[rgba(255,181,71,0.12)] px-2 py-0.5 text-[11px] font-medium text-ds-solar">
              <Pin className="h-3 w-3" aria-hidden />
              Ghim
            </span>
          ) : null}
          <h1 className="font-display text-display-md text-ds-text text-balance">{post.title}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ds-subtle">
            <UserProfileLink
              userId={post.authorId}
              displayName={post.authorName}
              avatarUrl={post.authorAvatar}
              overlayUrl={post.authorOverlayUrl}
              learnerTier={post.authorLearnerTier}
              size="md"
              showName
              nameClassName="text-ds-text hover:text-ds-accent"
            />
            <span aria-hidden>·</span>
            <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString('vi-VN')}>
              {formatRelativeVi(post.createdAt)}
            </time>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" aria-hidden />
              {(post.viewCount || 0).toLocaleString('vi-VN')}
            </span>
          </div>

          {post.contextTitle || post.courseSlug || post.learningLessonId ? (
            <div className="mt-3">
              <PostLearningContextChip post={post} />
            </div>
          ) : null}

          {post.content?.trim() ? (
            <div className="mt-6">
              {contentIsHtml ? (
                <div
                  className="ds-prose max-w-none [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-lg"
                  dangerouslySetInnerHTML={{ __html: post.content }}
                />
              ) : (
                <PostMarkdown source={post.content} className="text-[1.0625rem] leading-[1.8] text-ds-text/90" />
              )}
            </div>
          ) : null}

          {post.tags && post.tags.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/community/tags/${encodeURIComponent(tag)}`}
                  className="rounded-full border border-[rgba(167,139,250,0.3)] bg-[rgba(139,92,246,0.1)] px-2.5 py-0.5 text-xs text-[#c4b5fd] hover:border-[rgba(167,139,250,0.55)]"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-ds-border pt-4 text-sm text-ds-muted">
            <a href="#binh-luan" className="inline-flex items-center gap-1.5 hover:text-ds-text">
              <MessageSquare className="h-4 w-4" aria-hidden />
              {post.commentCount} bình luận
            </a>
            {user ? <ReportContentButton targetType="post" targetId={post._id} /> : null}
            {modTools}
          </div>
        </div>
      </article>

      {post.learningLessonId ? (
        <RelatedRail
          urn={urnOf('post', post._id)}
          fallbackUrn={lpLessonUrn(post.learningLessonId)}
          title="Bài học & khái niệm liên quan"
          exclude={['path', 'post']}
          className="mt-8 rounded-ds-card border border-ds-border bg-ds-surface/30 p-4"
        />
      ) : null}

      <section id="binh-luan" aria-labelledby="binh-luan-title" className="mt-8 scroll-mt-24">
        <h2 id="binh-luan-title" className="mb-4 font-heading text-lg font-semibold text-ds-text">
          Bình luận <span className="text-ds-subtle">({post.commentCount})</span>
        </h2>
        <CommentThread
          comments={post.comments}
          user={user}
          postAuthorId={post.authorId}
          isNewsForum={false}
          onAddComment={handleAddComment}
          onVoteComment={handleVoteComment}
          onMarkHelpful={handleMarkHelpful}
        />
      </section>
    </div>
  )
}
