import { create } from 'zustand'

/**
 * Cảnh bầu trời báo ra ngoài: chòm sao đang chọn bị nhà / cây / núi che bao nhiêu phần
 * (tính trên các sao đang ở trên chân trời). Thẻ "Đang xem" đọc để giải thích và gợi ý giờ tốt hơn.
 */
type SkyOcclusionState = {
  targetId: string | null
  /** 0 = không bị che, 1 = mọi sao trên chân trời đều sau vật cản. */
  occludedFraction: number
  setOcclusion: (targetId: string | null, occludedFraction: number) => void
}

export const useSkyOcclusionStore = create<SkyOcclusionState>((set, get) => ({
  targetId: null,
  occludedFraction: 0,
  setOcclusion: (targetId, occludedFraction) => {
    const s = get()
    if (s.targetId === targetId && s.occludedFraction === occludedFraction) return
    set({ targetId, occludedFraction })
  },
}))
