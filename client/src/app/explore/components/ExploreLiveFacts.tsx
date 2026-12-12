'use client'

import { useEffect, useState } from 'react'
import { Radio, Scale } from 'lucide-react'
import {
  BODY_RADIUS_KM,
  computeLiveDistance,
  formatKmVi,
  formatLightTimeVi,
  hasLiveDistance,
} from '@/features/explore/public'

type Props = {
  entityId: string
  displayName: string
  /** Tên hành tinh chủ (vd. "Sao Hỏa") khi khoảng cách tính theo hành tinh đó. */
  resolveName: (entityId: string) => string
  onCompareSize?: (entityId: string) => void
}

/** "Ngay lúc này": khoảng cách tới Trái Đất (đếm theo giây), thời gian tín hiệu, nút so sánh kích thước. */
export function ExploreLiveFacts({ entityId, displayName, resolveName, onCompareSize }: Props) {
  const [now, setNow] = useState<Date | null>(null)
  const live = hasLiveDistance(entityId)
  useEffect(() => {
    if (!live) return
    setNow(new Date())
    const t = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(t)
  }, [live, entityId])

  const canCompare = Boolean(onCompareSize && BODY_RADIUS_KM[entityId])
  if (!live && !canCompare) return null
  const d = live && now ? computeLiveDistance(entityId, now) : null

  return (
    <div className="space-y-2">
      {d?.kind === 'live' ? (
        <div className="rounded-xl border border-emerald-300/20 bg-emerald-500/[0.06] px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" aria-hidden />
            Ngay lúc này
          </p>
          <p className="mt-1 font-mono text-[19px] font-semibold tabular-nums text-white">
            {Math.round(d.km).toLocaleString('vi-VN')} km
          </p>
          <p className="text-[12px] text-emerald-50/80">
            {d.viaHostId
              ? `từ Trái Đất tới ${resolveName(d.viaHostId)} (nơi ${displayName} đang ở)`
              : `từ Trái Đất tới ${displayName}`}
            {Math.abs(d.rangeRateKmS) >= 0.05
              ? ` · đang ${d.rangeRateKmS > 0 ? 'ra xa' : 'lại gần'} ${Math.abs(d.rangeRateKmS).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km mỗi giây`
              : ''}
          </p>
          <p className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-slate-300">
            <Radio className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden />
            <span>
              Ánh sáng (và tín hiệu vô tuyến) mất <strong className="text-white">{formatLightTimeVi(d.lightSeconds)}</strong> để
              đi quãng đường này.
              {d.fromSunKm ? ` Cách Mặt Trời ${formatKmVi(d.fromSunKm)}.` : ''}
            </span>
          </p>
        </div>
      ) : d?.kind === 'static' ? (
        <p className="rounded-xl border border-emerald-300/20 bg-emerald-500/[0.06] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-50/90">
          {d.textVi}
        </p>
      ) : null}
      {canCompare ? (
        <button
          type="button"
          onClick={() => onCompareSize?.(entityId)}
          className="flex w-full items-center gap-2.5 rounded-xl border border-sky-300/20 bg-sky-500/[0.06] px-3.5 py-2.5 text-left text-[13px] text-sky-100 transition hover:border-sky-300/40 hover:bg-sky-500/10"
        >
          <Scale className="h-4 w-4 shrink-0 text-sky-300" aria-hidden />
          <span className="flex-1">So sánh kích thước với Trái Đất & thiên thể khác</span>
          <span aria-hidden>→</span>
        </button>
      ) : null}
    </div>
  )
}
