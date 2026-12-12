'use client'

import { useEffect, useState } from 'react'
import { observerTimeLabel, type SkyObserver, type SkyTimePreset } from '@/features/explore/public'

const PLACEHOLDER = { time: '--:--:--', date: '\u00a0', zone: '' }

const PRESETS: ReadonlyArray<{
  id: SkyTimePreset
  label: string
  title: string
}> = [
  { id: 'live', label: 'Bây giờ', title: 'Giờ thực — đồng hồ chạy theo giây' },
  { id: 'morning', label: 'Sáng', title: 'Sau khi mặt trời mọc ~1,5 giờ ở nơi ngắm — trời đã sáng' },
  { id: 'afternoon', label: 'Chiều', title: '14:00 giờ địa phương — ban ngày' },
  { id: 'evening', label: 'Tối', title: '21:00 (hoặc sau lặn ~1,5 giờ nếu trời còn sáng) — bầu trời đêm, sao' },
]

type Props = {
  observer: SkyObserver
  skyTimePreset: SkyTimePreset
  onSelectPreset: (preset: SkyTimePreset) => void
}

/** Đồng hồ HUD + chọn buổi quan sát — render sau mount để tránh lệch SSR/client. */
export function ExploreSkyHudClock({ observer, skyTimePreset, onSelectPreset }: Props) {
  const [labels, setLabels] = useState(PLACEHOLDER)

  useEffect(() => {
    setLabels(observerTimeLabel(observer))
    if (skyTimePreset !== 'live') return
    // Chế độ "Bây giờ": đồng hồ chạy từng giây, độc lập với vị trí sao (cập nhật mỗi 30 s).
    const id = setInterval(() => setLabels(observerTimeLabel({ ...observer, at: new Date() })), 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [observer.latDeg, observer.lonDeg, observer.timeZone, observer.at.getTime(), skyTimePreset])

  return (
    <div className="flex min-w-[9.5rem] flex-col items-stretch gap-1.5">
      <div className="text-right leading-tight">
        <span className="text-[11px] tabular-nums text-slate-100">{labels.time}</span>
        <span className="mt-0.5 block text-[10px] text-slate-400">
          {labels.date}
          {labels.zone ? <span className="ml-1 text-slate-500">{labels.zone}</span> : null}
        </span>
      </div>

      <div
        className="grid grid-cols-4 gap-px rounded-lg bg-white/[0.06] p-px"
        title="Giờ địa phương tại nơi quan sát"
        role="group"
        aria-label="Chọn thời điểm quan sát"
      >
        {PRESETS.map(({ id, label, title }) => {
          const active = skyTimePreset === id
          return (
            <button
              key={id}
              type="button"
              title={title}
              aria-pressed={active}
              onClick={() => onSelectPreset(id)}
              className={`rounded-[5px] px-1 py-1.5 text-[10px] font-medium leading-none transition ${
                active
                  ? 'bg-slate-100/12 text-slate-50 shadow-sm ring-1 ring-white/10'
                  : 'text-slate-500 hover:bg-white/[0.04] hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
