import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Trạng thái UI của lớp vật thể nhỏ: nhóm nào đang bật, vật nào đang chọn. */
type SmallBodyState = {
  /** id nhóm → bật/tắt. Nhóm chưa có trong map coi như bật. */
  groupVisible: Record<string, boolean>
  /** Bật/tắt toàn bộ lớp. */
  layerOn: boolean
  /** Chỉ số vật đang chọn trong dữ liệu (null = không chọn). */
  selectedIndex: number | null
  /** Đã tải xong dữ liệu chưa / lỗi — để UI hiển thị. */
  status: 'idle' | 'loading' | 'ready' | 'error'
  setGroupVisible: (id: string, on: boolean) => void
  setLayerOn: (on: boolean) => void
  select: (index: number | null) => void
  setStatus: (s: SmallBodyState['status']) => void
}

export const useSmallBodyStore = create<SmallBodyState>()(
  persist(
    (set) => ({
      groupVisible: {},
      layerOn: true,
      selectedIndex: null,
      status: 'idle',
      setGroupVisible: (id, on) => set((s) => ({ groupVisible: { ...s.groupVisible, [id]: on } })),
      setLayerOn: (on) => set({ layerOn: on, ...(on ? {} : { selectedIndex: null }) }),
      select: (index) => set({ selectedIndex: index }),
      setStatus: (status) => set({ status }),
    }),
    {
      name: 'explore-small-bodies-v1',
      partialize: (s) => ({ groupVisible: s.groupVisible, layerOn: s.layerOn }),
    },
  ),
)

export function isSmallBodyGroupVisible(map: Record<string, boolean>, id: string): boolean {
  return map[id] !== false
}
