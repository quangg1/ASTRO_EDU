import { create } from 'zustand'

/**
 * Đồng hồ mô phỏng của cảnh Hệ Mặt Trời (kiểu NASA Eyes).
 *
 * Thời gian mô phỏng KHÔNG nằm trong state React: state chỉ giữ một "mốc" (anchor) gồm
 * thời điểm mô phỏng + thời điểm thực tương ứng, cùng tốc độ. Thời gian hiện tại là hàm thuần
 *   sim = anchorSim + (now − anchorReal) × rate
 * nên đọc trong useFrame không gây re-render, và mọi vật thể dùng chung một thời điểm.
 * Đổi tốc độ / tạm dừng / nhảy ngày chỉ đặt lại mốc → không bị trôi.
 */

/** Tốc độ = số giây mô phỏng trôi qua trong một giây thực. */
export type SimRatePreset = { rate: number; labelVi: string; shortVi: string }

const MIN = 60
const HOUR = 3600
const DAY = 86400
const YEAR = 365.25 * DAY

export const SIM_RATE_PRESETS: SimRatePreset[] = [
  { rate: 1, labelVi: 'Thời gian thực', shortVi: '1×' },
  { rate: MIN, labelVi: '1 phút / giây', shortVi: '1 ph/s' },
  { rate: HOUR, labelVi: '1 giờ / giây', shortVi: '1 giờ/s' },
  { rate: DAY, labelVi: '1 ngày / giây', shortVi: '1 ngày/s' },
  { rate: 7 * DAY, labelVi: '1 tuần / giây', shortVi: '1 tuần/s' },
  { rate: 30 * DAY, labelVi: '1 tháng / giây', shortVi: '1 tháng/s' },
  { rate: YEAR, labelVi: '1 năm / giây', shortVi: '1 năm/s' },
  { rate: 10 * YEAR, labelVi: '10 năm / giây', shortVi: '10 năm/s' },
]

/** Giới hạn ngày astronomy-engine vẫn cho kết quả tin cậy cho mục đích giáo dục. */
export const SIM_MIN_MS = Date.UTC(1600, 0, 1)
export const SIM_MAX_MS = Date.UTC(2400, 0, 1)

/** Khi mô phỏng cách thời gian thực ít hơn ngưỡng này (và tốc độ 1×) thì coi là "Trực tiếp". */
const LIVE_TOLERANCE_MS = 5000

const realNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

type SimClockState = {
  /** Thời điểm mô phỏng (ms Unix UTC) tại mốc. */
  anchorSimMs: number
  /** `performance.now()` tại mốc. */
  anchorRealMs: number
  /** Giây mô phỏng / giây thực; âm = chạy lùi. */
  rate: number
  paused: boolean
  setRate: (rate: number) => void
  setPaused: (paused: boolean) => void
  togglePaused: () => void
  /** Nhảy tới một thời điểm (giữ tốc độ và trạng thái dừng). */
  setSimTime: (ms: number) => void
  /** Về "bây giờ", tốc độ thời gian thực. */
  goLive: () => void
}

function clampSim(ms: number) {
  return Math.min(SIM_MAX_MS, Math.max(SIM_MIN_MS, ms))
}

function computeSimMs(s: Pick<SimClockState, 'anchorSimMs' | 'anchorRealMs' | 'rate' | 'paused'>, now = realNow()) {
  if (s.paused) return s.anchorSimMs
  return clampSim(s.anchorSimMs + (now - s.anchorRealMs) * s.rate)
}

export const useSimClockStore = create<SimClockState>((set, get) => {
  /** Chốt thời gian hiện tại vào mốc rồi áp thay đổi — tránh nhảy khi đổi tốc độ. */
  const reanchor = (patch: Partial<SimClockState>) => {
    const now = realNow()
    set({ anchorSimMs: computeSimMs(get(), now), anchorRealMs: now, ...patch })
  }
  return {
    anchorSimMs: Date.now(),
    anchorRealMs: realNow(),
    rate: 1,
    paused: false,
    setRate: (rate) => {
      if (!Number.isFinite(rate) || rate === get().rate) return
      reanchor({ rate })
    },
    setPaused: (paused) => {
      if (paused === get().paused) return
      reanchor({ paused })
    },
    togglePaused: () => reanchor({ paused: !get().paused }),
    setSimTime: (ms) => {
      if (!Number.isFinite(ms)) return
      set({ anchorSimMs: clampSim(ms), anchorRealMs: realNow() })
    },
    goLive: () => set({ anchorSimMs: Date.now(), anchorRealMs: realNow(), rate: 1, paused: false }),
  }
})

/** Thời điểm mô phỏng hiện tại (ms Unix UTC). An toàn để gọi mỗi khung. */
export function getSimTimeMs(now?: number): number {
  return computeSimMs(useSimClockStore.getState(), now)
}

const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0)
/** Ngày kể từ J2000.0 (UT) — đơn vị astronomy-engine dùng cho `FlexibleDateTime` dạng số. */
export function simDaysSinceJ2000(ms = getSimTimeMs()): number {
  return (ms - J2000_MS) / 86_400_000
}

/** Mô phỏng đang trùng thời gian thực (để hiện nhãn "Trực tiếp"). */
export function isSimLive(s: Pick<SimClockState, 'anchorSimMs' | 'anchorRealMs' | 'rate' | 'paused'> = useSimClockStore.getState()): boolean {
  if (s.paused || s.rate !== 1) return false
  return Math.abs(computeSimMs(s) - Date.now()) < LIVE_TOLERANCE_MS
}

/** Đồng hồ đang chạy đủ nhanh để vật thể dịch chuyển thấy được → cảnh cần render liên tục. */
export function simClockNeedsContinuousRender(): boolean {
  const s = useSimClockStore.getState()
  return !s.paused && Math.abs(s.rate) >= 60
}
