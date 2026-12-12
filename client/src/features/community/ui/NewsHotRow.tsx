'use client'

import type { Post } from '@/features/community/api/communityApi'
import { NewsCard } from '@/features/community/ui/news/NewsCard'

type Props = {
  posts: Post[]
}

/** Hàng tin cuộn ngang (snap) — mobile vuốt, desktop cuộn / shift+wheel. */
export function NewsHotRow({ posts }: Props) {
  const list = posts.slice(0, 10)
  if (!list.length) return null

  return (
    <div
      className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 pt-1 sm:mx-0 sm:px-0"
      style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(126,231,255,0.2) transparent' }}
    >
      {list.map((p) => (
        <div key={p._id} className="w-[78%] shrink-0 snap-start sm:w-[300px]">
          <NewsCard post={p} />
        </div>
      ))}
    </div>
  )
}
