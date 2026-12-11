'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, FastForward, Pause, Play, Rewind, RotateCcw } from 'lucide-react'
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
  'flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-[12px] text-ds-muted transition hover:bg-white/10 hover:text-ds-text active:scale-95 disabled:opacity-35 disabled:hover:bg-transparent'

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
      className="ds-glass-strong pointer-events-auto fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 md:bottom-4 z-[24] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-full px-1.5 py-1 text-ds-text"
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
        <Rewind className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        className={`${btn} h-10 w-10 !bg-white/[0.08] !text-ds-text hover:!bg-white/15`}
        onClick={() => clock.togglePaused()}
        title={paused ? 'Chạy tiếp' : 'Tạm dừng'}
        aria-label={paused ? 'Chạy tiếp' : 'Tạm dừng'}
        aria-pressed={paused}
      >
        {paused ? <Play className="h-4 w-4 fill-current" aria-hidden /> : <Pause className="h-4 w-4 fill-current" aria-hidden />}
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => stepRate(1)}
        disabled={rateIndex === rates.length - 1}
        title="Nhanh hơn"
        aria-label="Nhanh hơn"
      >
        <FastForward className="h-4 w-4" aria-hidden />
      </button>
      <span
        className="min-w-[5.5rem] px-1 text-center font-mono text-[11px] tabular-nums text-cyan-200"
        title={current.title}
        aria-live="polite"
      >
        {paused ? 'Đã dừng' : current.label}
      </span>

      <div className="mx-0.5 h-6 w-px bg-white/10" aria-hidden />

      <div className="relative">
        <button
          type="button"
          className="flex items-center gap-2 rounded-full px-2.5 py-1 leading-tight transition hover:bg-white/10"
          onClick={() => setPickerOpen((v) => !v)}
          title="Chọn ngày"
          aria-expanded={pickerOpen}
        >
          <CalendarDays className="hidden h-4 w-4 text-ds-subtle sm:block" aria-hidden />
          <span className="flex flex-col items-start">
            <span ref={dateRef} className="text-[12px] font-medium tabular-nums text-ds-text" />
            <span ref={timeRef} className="font-mono text-[10px] tabular-nums text-ds-subtle" />
          </span>
        </button>
        {pickerOpen ? (
          <div className="ds-glass-strong absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-2xl p-3">
            <label className="flex flex-col gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ds-subtle">
              Đến ngày
              <input
                type="date"
                className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 font-sans text-[13px] normal-case tracking-normal text-ds-text [color-scheme:dark] focus:border-ds-accent/60 focus:outline-none"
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

      <div className="mx-0.5 h-6 w-px bg-white/10" aria-hidden />

      {live ? (
        <span className="flex items-center gap-1.5 px-2.5 text-[11px] font-medium text-emerald-300" title="Vị trí đúng với thời điểm hiện tại">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden />
          Trực tiếp
        </span>
      ) : (
        <button
          type="button"
          className={`${btn} gap-1.5 px-3 text-[11px] font-medium !text-emerald-200`}
          onClick={() => {
            clock.goLive()
            setPickerOpen(false)
          }}
          title="Về thời điểm hiện tại, tốc độ thời gian thực"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          Về hiện tại
        </button>
      )}
    </div>
  )
}
