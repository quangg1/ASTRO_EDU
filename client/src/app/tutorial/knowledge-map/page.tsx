'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Loading } from '@/components/ui/Loading'

function KnowledgeMapFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ds-base">
      <Loading />
    </div>
  )
}

/** Bản đồ cho người học: gom theo module + tầng, trạng thái rõ ràng. */
const KnowledgeMapLearner = dynamic(() => import('@/features/concepts/ui/KnowledgeMapLearner'), {
  ssr: false,
  loading: KnowledgeMapFallback,
})

/** Đồ thị lực đầy đủ — chỉ dùng cho biên tập (`?ui=studio`). */
const KnowledgeStarMap = dynamic(() => import('@/features/concepts/ui/KnowledgeStarMap'), {
  ssr: false,
  loading: KnowledgeMapFallback,
})

function KnowledgeMapSwitch() {
  const studio = useSearchParams().get('ui') === 'studio'
  return studio ? <KnowledgeStarMap /> : <KnowledgeMapLearner />
}

export default function KnowledgeMapPage() {
  return (
    <Suspense fallback={<KnowledgeMapFallback />}>
      <KnowledgeMapSwitch />
    </Suspense>
  )
}
