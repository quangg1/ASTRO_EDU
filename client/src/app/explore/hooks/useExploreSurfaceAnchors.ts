'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReadonlyURLSearchParams } from 'next/navigation'
import { useAnchorDetail, useBodyAnchors } from '@/features/anchors/public'

type Router = { replace: (href: string, opts?: { scroll?: boolean }) => void }

/**
 * Điểm neo bề mặt của thiên thể đang focus trong Explore (chế độ hệ Mặt Trời):
 * danh sách (marker + panel), địa danh đang chọn (`?anchor=`), chi tiết cho cửa sổ quan sát.
 */
export function useExploreSurfaceAnchors({
  enabled,
  bodyId,
  searchParams,
  pathname,
  router,
}: {
  enabled: boolean
  bodyId: string | null
  searchParams: ReadonlyURLSearchParams
  pathname: string
  router: Router
}) {
  const activeBody = enabled ? bodyId : null
  const { data: anchors } = useBodyAnchors(activeBody)
  const urlAnchor = searchParams.get('anchor')?.trim() || null
  const [selectedAnchorId, setSelectedAnchorId] = useState<string | null>(urlAnchor)

  // URL → state (link chia sẻ, back/forward).
  useEffect(() => {
    setSelectedAnchorId(urlAnchor)
  }, [urlAnchor])

  // Không xoá lựa chọn khi danh sách chưa khớp: lúc mở trang, Explore focus Trái Đất trước rồi mới
  // đọc `?entity=` — danh sách của thiên thể cũ về trước sẽ xoá nhầm `?anchor=`. Lựa chọn chỉ "hiệu lực"
  // khi có trong danh sách hiện tại (validSelected); đổi thiên thể thì useExploreShowcaseNav xoá `anchor` trên URL.

  const selectAnchor = useCallback(
    (anchorId: string | null) => {
      setSelectedAnchorId(anchorId)
      const next = new URLSearchParams(searchParams.toString())
      if (anchorId) next.set('anchor', anchorId)
      else next.delete('anchor')
      const updated = next.toString()
      if (updated === searchParams.toString()) return
      router.replace(updated ? `${pathname}?${updated}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const validSelected = selectedAnchorId && anchors.some((a) => a.id === selectedAnchorId) ? selectedAnchorId : null
  const detail = useAnchorDetail(validSelected ? activeBody : null, validSelected)

  const sceneAnchors = useMemo(
    () =>
      activeBody && anchors.length
        ? {
            bodyId: activeBody,
            anchors: anchors.map((a) => ({
              id: a.id,
              lat: a.lat,
              lng: a.lng,
              titleVi: a.titleVi,
              viewDistance: a.viewDistance,
            })),
          }
        : null,
    [activeBody, anchors],
  )

  return {
    surfaceAnchorList: anchors,
    surfaceSceneAnchors: sceneAnchors,
    selectedSurfaceAnchorId: validSelected,
    selectedSurfaceAnchor: detail.data,
    selectedSurfaceAnchorLoading: detail.loading,
    selectSurfaceAnchor: selectAnchor,
  }
}
