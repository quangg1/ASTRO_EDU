'use client'

import Link from 'next/link'
import type { Post } from '@/features/community/api/communityApi'
import { newsPostHref } from '@/features/community/lib/postContent'

type Props = {
  post: Pick<Post, '_id' | 'sourceUrl' | 'isExternalArticle'>
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
  'aria-label'?: string
}

/** Thẻ tin → trang chi tiết trong app (tóm tắt tiếng Việt + "Đọc bản gốc"). */
export function NewsCardLink({ post, className, style, children, ...rest }: Props) {
  return (
    <Link href={newsPostHref(post)} className={className} style={style} aria-label={rest['aria-label']}>
      {children}
    </Link>
  )
}
