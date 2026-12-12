'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { MessageSquare, Pin } from 'lucide-react'
import type { Post } from '@/features/community/api/communityApi'
import { plainTextExcerpt } from '@/features/community/lib/postContent'
import { formatRelativeVi } from '@/features/community/lib/newsDisplay'
import { PostLearningContextChip } from '@/features/community/ui/learning/PostLearningContextChip'
import { UserProfileLink } from '@/features/users/public'
import { PostVoteRail } from '@/features/community/ui/discussion/PostVoteRail'
import { EmptyState } from '@/design-system'

type Props = {
  posts: Post[]
  user?: { id: string } | null
  onVoteChange?: (postId: string, voteCount: number, myVote: number | null) => void
  onLoginRequired?: () => void
  /** Hiện nhãn diễn đàn (danh sách trộn nhiều diễn đàn: tìm kiếm, hashtag) */
  showForum?: boolean
  emptyTitle?: string
  emptyDescription?: ReactNode
  emptyAction?: ReactNode
}

export function DiscussionPostList({
  posts,
  user = null,
  onVoteChange,
  onLoginRequired,
  showForum = false,
  emptyTitle = 'Chưa có bài viết phù hợp',
  emptyDescription = 'Hãy là người mở đầu cuộc thảo luận — câu hỏi nào cũng đáng được hỏi.',
  emptyAction,
}: Props) {
  if (!posts.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} size="sm" />
  }

  return (
    <ul className="space-y-3">
      {posts.map((p) => {
        const excerpt = plainTextExcerpt(p.content, 200)
        const hasLearning = Boolean(p.contextTitle || p.courseSlug || p.learningLessonId)
        return (
          <li key={p._id}>
            <article className="flex overflow-hidden rounded-ds-card border border-ds-border bg-ds-surface/60 transition-colors hover:border-ds-border-strong hover:bg-ds-surface/80">
              <PostVoteRail
                postId={p._id}
                voteCount={p.voteCount}
                myVote={p.myVote ?? null}
                user={user}
                onVote={onVoteChange}
                onLoginRequired={onLoginRequired}
              />

              <div className="min-w-0 flex-1 px-4 py-3.5">
                {(p.isPinned || (showForum && p.forumTitle) || hasLearning) && (
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    {p.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(255,181,71,0.4)] bg-[rgba(255,181,71,0.12)] px-2 py-0.5 text-[11px] font-medium text-ds-solar">
                        <Pin className="h-3 w-3" aria-hidden />
                        Ghim
                      </span>
                    )}
                    {showForum && p.forumTitle && p.forumSlug ? (
                      <Link
                        href={`/community/${p.forumSlug}`}
                        className="rounded-full border border-ds-border bg-white/[0.04] px-2 py-0.5 text-[11px] text-ds-muted hover:text-ds-text"
                      >
                        {p.forumTitle}
                      </Link>
                    ) : null}
                    {hasLearning ? <PostLearningContextChip post={p} /> : null}
                  </div>
                )}

                <Link
                  href={`/community/post/${p._id}`}
                  className="group block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
                >
                  <h3 className="font-heading text-base font-semibold leading-snug text-ds-text group-hover:text-ds-accent sm:text-[1.05rem]">
                    {p.title}
                  </h3>
                  {excerpt ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ds-muted">{excerpt}</p>
                  ) : null}
                </Link>

                {p.tags && p.tags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {p.tags.slice(0, 5).map((tag) => (
                      <Link
                        key={tag}
                        href={`/community/tags/${encodeURIComponent(tag)}`}
                        className="rounded-full border border-[rgba(167,139,250,0.3)] bg-[rgba(139,92,246,0.1)] px-2 py-0.5 text-[11px] text-[#c4b5fd] hover:border-[rgba(167,139,250,0.55)]"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ds-subtle">
                  <UserProfileLink
                    userId={p.authorId}
                    displayName={p.authorName}
                    avatarUrl={p.authorAvatar}
                    overlayUrl={p.authorOverlayUrl}
                    learnerTier={p.authorLearnerTier}
                    size="sm"
                    showName
                    nameClassName="text-ds-muted hover:text-ds-text"
                  />
                  <span aria-hidden>·</span>
                  <time dateTime={p.createdAt} title={new Date(p.createdAt).toLocaleString('vi-VN')}>
                    {formatRelativeVi(p.createdAt)}
                  </time>
                  <Link
                    href={`/community/post/${p._id}#binh-luan`}
                    className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-ds-muted hover:bg-white/[0.05] hover:text-ds-text"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                    {p.commentCount}
                    <span className="max-sm:sr-only">bình luận</span>
                  </Link>
                </div>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}
