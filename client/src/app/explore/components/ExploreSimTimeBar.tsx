'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getSimTimeMs,
  isSimLive,
  SIM_MAX_MS,
  SIM_MIN_MS,
  SIM_RATE_PRESETS,
  useShowcaseStore,
  useSimClockStore,
} from '@/features/content3d/showcase/public'

/**
 * Thanh thời gian của cảnh Hệ Mặt Trời (kiểu NASA Eyes, đơn giản hơn):
 * tạm dừng / chạy, chậm hơn / nhanh hơn (kể cả chạy lùi), chọn ngày, nút "Về hiện tại".
 *
 * Ngày giờ hiển thị được cập nhật trực tiếp vào DOM ~10 lần/giây (không setState mỗi khung).
 */

type SignedRate = { rate: number; label: string; title: string }

/** Dãy tốc độ có dấu: lùi nhanh nhất … −1 phút/s, 1× … nhanh nhất. */
function buildSignedRates(): SignedRate[] {
  const forward = SIM_RATE_PRESETS.map((p) => ({ rate: p.rate, label: p.shortVi, title: p.labelVi }))
  const backward = SIM_RATE_PRESETS.filter((p) => p.rate > 1)
    .map((p) => ({ rate: -p.rate, label: `−${p.shortVi}`, title: `Lùi ${p.labelVi.toLowerCase()}` }))
    .reverse()
  return [...backward, ...forward]
}

const dateFmt = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const timeFmt = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function toDateInputValue(ms: number): string {
  const d = new Date(ms)
  const y = String(d.getFullYear()).padStart(4, '0')
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const btn =
  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] text-slate-200 transition hover:bg-white/10 hover:text-white disabled:opacity-35 disabled:hover:bg-transparent'

export function ExploreSimTimeBar() {
  const rate = useSimClockStore((s) => s.rate)
  const paused = useSimClockStore((s) => s.paused)
  const storyTourActive = useShowcaseStore((s) => s.storyTourActive)
  const rates = useMemo(buildSignedRates, [])
  const rateIndex = Math.max(0, rates.findIndex((r) => r.rate === rate))
  const current = rates[rateIndex] ?? rates[0]

  const dateRef = useRef<HTMLSpanElement>(null)
  const timeRef = useRef<HTMLSpanElement>(null)
  const [live, setLive] = useState(true)
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    let lastLive: boolean | null = null
    const tick = () => {
      const ms = getSimTimeMs()
      if (dateRef.current) dateRef.current.textContent = dateFmt.format(ms)
      if (timeRef.current) timeRef.current.textContent = timeFmt.format(ms)
      const nowLive = isSimLive()
      if (nowLive !== lastLive) {
        lastLive = nowLive
        setLive(nowLive)
      }
    }
    tick()
    const id = window.setInterval(tick, 100)
    return () => window.clearInterval(id)
  }, [])

  if (storyTourActive) return null

  const clock = useSimClockStore.getState()
  const stepRate = (delta: number) => {
    const next = rates[Math.min(rates.length - 1, Math.max(0, rateIndex + delta))]
    if (next) clock.setRate(next.rate)
  }

  return (
    <div
      className="pointer-events-auto fixed bottom-4 left-1/2 z-[24] flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-white/[0.1] bg-[rgba(8,10,16,0.82)] px-1.5 py-1 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl"
      role="group"
      aria-label="Điều khiển thời gian mô phỏng"
    >
      <button
        type="button"
        className={btn}
        onClick={() => stepRate(-1)}
        disabled={rateIndex === 0}
        title="Chậm hơn / lùi"
        aria-label="Chậm hơn"
      >
        «
      </button>
      <button
        type="button"
        className={`${btn} w-9`}
        onClick={() => clock.togglePaused()}
        title={paused ? 'Chạy tiếp' : 'Tạm dừng'}
        aria-label={paused ? 'Chạy tiếp' : 'Tạm dừng'}
        aria-pressed={paused}
      >
        {paused ? '▶' : '❚❚'}
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => stepRate(1)}
        disabled={rateIndex === rates.length - 1}
        title="Nhanh hơn"
        aria-label="Nhanh hơn"
      >
        »
      </button>
      <span
        className="min-w-[5.5rem] px-1 text-center text-[11px] tabular-nums text-cyan-200/90"
        title={current.title}
        aria-live="polite"
      >
        {paused ? 'Đã dừng' : current.label}
      </span>

      <div className="mx-1 h-6 w-px bg-white/10" aria-hidden />

      <div className="relative">
        <button
          type="button"
          className="flex flex-col items-start rounded-lg px-2 py-0.5 leading-tight hover:bg-white/10"
          onClick={() => setPickerOpen((v) => !v)}
          title="Chọn ngày"
          aria-expanded={pickerOpen}
        >
          <span ref={dateRef} className="text-[12px] tabular-nums text-slate-50" />
          <span ref={timeRef} className="text-[10px] tabular-nums text-slate-400" />
        </button>
        {pickerOpen ? (
          <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-xl border border-white/10 bg-[rgba(8,10,16,0.95)] p-2 shadow-xl">
            <label className="flex flex-col gap-1 text-[10px] uppercase tracking-wider text-slate-400">
              Đến ngày
              <input
                type="date"
                className="rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[12px] text-slate-100 [color-scheme:dark]"
                defaultValue={toDateInputValue(getSimTimeMs())}
                min={toDateInputValue(SIM_MIN_MS)}
                max={toDateInputValue(SIM_MAX_MS - 86_400_000)}
                onChange={(e) => {
                  const [y, m, d] = e.target.value.split('-').map(Number)
                  if (!y || !m || !d) return
                  // Giữ giờ trong ngày hiện tại, chỉ đổi ngày.
                  const cur = new Date(getSimTimeMs())
                  const next = new Date(cur)
                  next.setFullYear(y, m - 1, d)
                  clock.setSimTime(next.getTime())
                }}
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="mx-1 h-6 w-px bg-white/10" aria-hidden />

      {live ? (
        <span className="flex items-center gap-1.5 px-2 text-[11px] text-emerald-300" title="Vị trí đúng với thời điểm hiện tại">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden />
          Trực tiếp
        </span>
      ) : (
        <button
          type="button"
          className={`${btn} text-[11px] text-emerald-200`}
          onClick={() => {
            clock.goLive()
            setPickerOpen(false)
          }}
          title="Về thời điểm hiện tại, tốc độ thời gian thực"
        >
          Về hiện tại
        </button>
      )}
    </div>
  )
}
