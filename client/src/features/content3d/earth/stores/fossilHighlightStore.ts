import { create } from 'zustand'
import type { FossilGroupId } from '../lib/fossilGroups'

type State = {
  /** Hóa thạch nổi bật đang mở thẻ (id trong FOSSIL_HIGHLIGHTS). */
  selectedId: string | null
  /** Đang so sánh "Lúc đó ↔ Hôm nay" (vẽ cung dịch chuyển trên quả cầu). */
  compare: boolean
  /** Nhóm đang lọc (null = tất cả). Dùng chung cho danh sách, chấm và bản đồ mật độ. */
  group: FossilGroupId | null
  select: (id: string | null) => void
  setCompare: (v: boolean) => void
  setGroup: (g: FossilGroupId | null) => void
}

export const useFossilHighlightStore = create<State>((set) => ({
  selectedId: null,
  compare: false,
  group: null,
  select: (selectedId) => set({ selectedId, compare: false }),
  setCompare: (compare) => set({ compare }),
  setGroup: (group) => set({ group }),
}))
