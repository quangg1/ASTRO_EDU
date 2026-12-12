import { useEffect } from 'react'
import { create } from 'zustand'

/**
 * Những lớp toàn màn hình (hướng dẫn, story tour, sổ thám hiểm…) có thể tạm ẩn robot Cosmo
 * để robot không che nội dung — nhất là trên điện thoại. Robot chỉ ẩn khi khung chat đang đóng.
 */
type CosmoVisibilityState = {
  hiddenBy: string[]
  hide: (key: string) => void
  show: (key: string) => void
}

export const useCosmoVisibilityStore = create<CosmoVisibilityState>((set) => ({
  hiddenBy: [],
  hide: (key) => set((s) => (s.hiddenBy.includes(key) ? s : { hiddenBy: [...s.hiddenBy, key] })),
  show: (key) => set((s) => ({ hiddenBy: s.hiddenBy.filter((k) => k !== key) })),
}))

/** Ẩn robot Cosmo trong lúc `active` (vd. hướng dẫn đang mở). */
export function useHideCosmoWhile(active: boolean, key: string) {
  useEffect(() => {
    if (!active) return
    const { hide, show } = useCosmoVisibilityStore.getState()
    hide(key)
    return () => show(key)
  }, [active, key])
}
