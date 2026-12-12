import { create } from 'zustand'

/** Sự kiện thiên văn đang được "xem trên bầu trời" — để cảnh vẽ thêm (mưa sao băng) và hiện thẻ ngữ cảnh. */
export type SkyEventFocus = {
  id: string
  titleVi: string
  type: string
  /** Giờ bầu trời được đặt tới (ISO). */
  atIso: string | null
  bestLabelVi?: string | null
  directionVi?: string | null
  howToWatchVi?: string | null
  /** Mưa sao băng: điểm phát xạ (độ, J2000) và số sao băng/giờ ở trời tối hoàn hảo. */
  radiantRaDeg?: number
  radiantDecDeg?: number
  zhr?: number
}

type State = {
  event: SkyEventFocus | null
  setEvent: (e: SkyEventFocus | null) => void
}

export const useSkyEventStore = create<State>((set) => ({
  event: null,
  setEvent: (event) => set({ event }),
}))
