'use client'

import { useEffect, useMemo } from 'react'
import { NASA_SHOWCASE_ITEMS } from '@/features/content3d/showcase/public'
import { AnchorObservationCard, type SurfaceAnchor, type SurfaceAnchorSummary } from '@/features/anchors/public'

/**
 * "Cửa sổ quan sát" nổi bên trái màn Explore khi chọn một địa danh trên bề mặt.
 * Desktop: cột trái; mobile: tấm trượt từ dưới lên (chừa chỗ thanh điều hướng dưới).
 */
export function ExploreAnchorWindow({
  anchor,
  loading,
  open,
  siblings,
  catalog,
  onClose,
  onSelectAnchor,
}: {
  anchor: SurfaceAnchor | null
  loading: boolean
  open: boolean
  siblings: SurfaceAnchorSummary[]
  /** Catalog 3D — lấy tên tiếng Việt cho tàu/robot đã tới địa danh. */
  catalog: Array<{ id: string; name?: string; nameVi?: string }>
  onClose: () => void
  onSelectAnchor: (anchorId: string) => void
}) {
  // Catalog tĩnh trong code làm nền (API tắt vẫn có tên), catalog đã merge CMS ghi đè lên.
  const missionNames = useMemo(() => {
    const names: Record<string, string> = {}
    for (const c of [...NASA_SHOWCASE_ITEMS, ...catalog] as Array<{ id: string; name?: string; nameVi?: string }>) {
      const label = String(c.nameVi || c.name || '').trim()
      if (label) names[c.id] = label
    }
    return names
  }, [catalog])
  return <ExploreAnchorWindowInner {...{ anchor, loading, open, siblings, missionNames, onClose, onSelectAnchor }} />
}

function ExploreAnchorWindowInner({
  anchor,
  loading,
  open,
  siblings,
  missionNames,
  onClose,
  onSelectAnchor,
}: {
  anchor: SurfaceAnchor | null
  loading: boolean
  open: boolean
  siblings: SurfaceAnchorSummary[]
  missionNames: Record<string, string>
  onClose: () => void
  onSelectAnchor: (anchorId: string) => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      // Panel thiên thể ở bên trái, thẻ "Bước tiếp theo" ở góc phải dưới → cửa sổ quan sát nằm cột phải, phía trên thẻ đó.
      className="pointer-events-auto fixed z-[30] inset-x-2 bottom-[4.75rem] flex max-h-[62vh] flex-col sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-24 sm:max-h-[calc(100vh-15rem)] sm:w-[23rem]"
      role="dialog"
      aria-label="Cửa sổ quan sát địa danh"
    >
      <AnchorObservationCard
        anchor={anchor}
        loading={loading || !anchor}
        siblings={siblings}
        missionNames={missionNames}
        onClose={onClose}
        onSelectAnchor={onSelectAnchor}
        className="h-full max-h-[inherit]"
      />
    </div>
  )
}
