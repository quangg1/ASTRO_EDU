'use client'

import { useMemo } from 'react'
import {
  EVENT_KIND_META,
  GEO_EONS,
  KEY_EARTH_EVENTS,
  earthDayClockLabel,
  eonForStage,
  trueScaleFraction,
} from '@/features/content3d/earth/public'

/**
 * Thanh “thang thật” 4,57 tỷ năm: bề rộng mỗi liên đại tỷ lệ với độ dài thật.
 * Giúp người học thấy timeline mốc (chia đều để dễ bấm) bị “giãn” ở phần gần đây thế nào.
 */
export function EarthTimeScaleStrip({
  timeMa,
  eonLabel,
  accent,
}: {
  timeMa: number
  eonLabel?: string | null
  accent: string
}) {
  const markerPct = trueScaleFraction(timeMa) * 100
  const eon = eonForStage(eonLabel, timeMa)
  const extinctions = useMemo(() => KEY_EARTH_EVENTS.filter((e) => e.bigFiveRank != null), [])

  return (
    <div className="mb-2" aria-label="Thang thời gian thật của Trái Đất">
      <div className="mb-0.5 flex items-center justify-between gap-2 text-[9px] uppercase tracking-[0.14em] text-ds-subtle">
        <span>Thang thật · 4,57 tỷ năm</span>
        <span className="hidden normal-case tracking-normal sm:inline">
          {eon ? `${eon.nameVi} · ` : ''}🕐 {earthDayClockLabel(timeMa)} trên “đồng hồ 24 giờ”
        </span>
      </div>
      <div className="relative h-4 overflow-visible rounded-sm">
        <div className="absolute inset-0 flex overflow-hidden rounded-sm">
          {GEO_EONS.map((u) => {
            const w = ((u.startMa - u.endMa) / (GEO_EONS[0].startMa - 0)) * 100
            const active = eon?.key === u.key
            return (
              <div
                key={u.key}
                className="relative flex items-center justify-center overflow-hidden border-r border-black/40 last:border-r-0"
                style={{
                  width: `${w}%`,
                  backgroundColor: `${u.color}${active ? 'cc' : '55'}`,
                }}
                title={`${u.nameVi} (${u.nameEn}): ${(u.startMa / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}–${(u.endMa / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} tỷ năm trước · ${Math.round(w)}% lịch sử`}
              >
                <span
                  className="truncate px-1 text-[9px] font-semibold leading-none"
                  style={{ color: active ? '#0b0b10' : 'rgba(255,255,255,0.85)' }}
                >
                  {u.shortVi}
                </span>
              </div>
            )
          })}
        </div>
        {extinctions.map((e) => (
          <span
            key={e.id}
            className="absolute -top-0.5 bottom-[-2px] w-px"
            style={{
              left: `${trueScaleFraction(e.ma) * 100}%`,
              backgroundColor: EVENT_KIND_META.extinction.color,
            }}
            title={`${e.titleVi} (${e.ageVi})`}
            aria-hidden
          />
        ))}
        <span
          className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 rounded-full transition-[left] duration-500 ease-out"
          style={{ left: `${markerPct}%`, backgroundColor: '#fff', boxShadow: `0 0 8px ${accent}` }}
          aria-hidden
        />
      </div>
    </div>
  )
}
