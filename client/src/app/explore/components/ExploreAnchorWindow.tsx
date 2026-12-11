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
  // Màn hẹp: trợ lý Cosmo (portal ra body, z 1002) đè lên tấm này — globals.css ẩn nó theo cờ trên <body>.
  useEffect(() => {
    if (!open) return
    document.body.dataset.anchorSheet = '1'
    return () => {
      delete document.body.dataset.anchorSheet
    }
  }, [open])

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
      // Cột phải: dưới thanh công cụ, trên trợ lý Cosmo (Live2D ~188 px ở góc phải dưới).
      // Thẻ "Bước tiếp theo" được ẩn khi cửa sổ này mở.
      // < lg: tấm dưới cùng (không đủ chỗ cho 2 cột cạnh panel thiên thể 420 px).
      // < lg: panel thiên thể tự ẩn, tấm này nằm trên cả trợ lý Cosmo (z 1002) để không bị che chữ.
      className="pointer-events-auto fixed z-[1003] inset-x-2 bottom-[4.75rem] flex max-h-[58vh] flex-col lg:z-[30] lg:inset-x-auto lg:right-4 lg:top-[7rem] lg:bottom-[12.5rem] lg:max-h-none lg:w-[26rem]"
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
