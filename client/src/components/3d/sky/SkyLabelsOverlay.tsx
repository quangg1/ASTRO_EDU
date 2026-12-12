'use client'

import { stereographicScreenPercent } from './skyScreenProject'
import type { SkyViewState } from './skyViewState'
import { SKY_FOV_DEFAULT_DEG } from './skyVisuals'

export type SkyLabel = {
  id: string
  text: string
  dir: [number, number, number]
  emphasis?: 'star' | 'body' | 'cardinal' | 'constellation'
  selected?: boolean
  /** Luôn hiện nhãn (vd. sao thuộc chòm sao đang chọn) — bỏ lọc độ sáng / chồng lấn. */
  forceShow?: boolean
  /** Độ cao thực (°) — ẩn nhãn khi alt < 0. */
  altDeg?: number
  /** Bấm nhãn → chọn đối tượng này. */
  pickId?: string
  /** Nhãn hướng (Bắc/Đông…) — bấm để quay mặt về hướng đó. */
  faceAzDeg?: number
}

type Props = {
  labels: SkyLabel[]
  view: SkyViewState
  fovDeg?: number
  /** width / height — khớp đĩa stereographic trên canvas. */
  aspect?: number
  /** Khi landscape mờ — cho nhãn sao dưới chân trời. */
  allowBelowHorizon?: boolean
  /** 1 = đêm, 0 = ban ngày — ẩn nhãn sao khi trời sáng. */
  nightVisibility?: number
  onPick?: (id: string) => void
  onFaceAzimuth?: (azDeg: number) => void
}

export function SkyLabelsOverlay({
  labels,
  view,
  fovDeg = SKY_FOV_DEFAULT_DEG,
  aspect = 1,
  allowBelowHorizon = false,
  nightVisibility = 1,
  onPick,
  onFaceAzimuth,
}: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {labels.map((lb) => {
        if (lb.altDeg != null && lb.altDeg < 0 && !allowBelowHorizon) return null
        const isCardinal = lb.emphasis === 'cardinal'
        // Ban ngày: vẫn giữ nhãn chòm đang chọn (và sao của nó) để người học biết chúng ở đâu.
        const keepInDaylight = isCardinal || lb.emphasis === 'constellation' || lb.forceShow
        const vis = isCardinal ? 1 : keepInDaylight ? Math.max(nightVisibility, 0.85) : nightVisibility
        if (vis < 0.04) return null
        const p = stereographicScreenPercent(lb.dir, view, fovDeg, aspect)
        if (!p) return null
        const selected = lb.selected ?? lb.emphasis !== 'cardinal'
        const nearHorizon =
          lb.altDeg != null && lb.altDeg >= 0 && lb.altDeg < 12
        const belowFade =
          lb.altDeg != null && lb.altDeg < 0
            ? Math.max(0.22, 1 + lb.altDeg / 28)
            : 1
        const fade = isCardinal
          ? 0.95
          : (nearHorizon && lb.altDeg != null ? Math.max(0.15, lb.altDeg / 12) : 1) * belowFade * vis
        return (
          <span
            key={lb.id}
            role={lb.pickId || lb.faceAzDeg != null ? 'button' : undefined}
            tabIndex={lb.pickId || lb.faceAzDeg != null ? -1 : undefined}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={
              lb.pickId && onPick
                ? () => onPick(lb.pickId!)
                : lb.faceAzDeg != null && onFaceAzimuth
                  ? () => onFaceAzimuth(lb.faceAzDeg!)
                  : undefined
            }
            title={lb.faceAzDeg != null ? `Quay về hướng ${lb.text}` : undefined}
            className={(lb.pickId || lb.faceAzDeg != null ? 'pointer-events-auto cursor-pointer select-none hover:brightness-125 ' : '') + (
              isCardinal
                ? 'absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-rose-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
                : lb.emphasis === 'constellation'
                  ? 'absolute -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.18em] text-sky-200 drop-shadow-[0_1px_6px_rgba(0,0,0,1)]'
                  : selected
                  ? 'absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tracking-tight text-amber-50 drop-shadow-[0_1px_4px_rgba(0,0,0,1)]'
                  : 'absolute -translate-x-1/2 whitespace-nowrap text-[10px] font-medium text-white/90'
            )}
            style={{
              left: `${p.leftPct}%`,
              top: `${p.topPct}%`,
              opacity: fade,
              zIndex: isCardinal ? 25 : nearHorizon ? 5 : 20,
              transform:
                isCardinal
                  ? 'translate(-50%, -50%)'
                  : `translate(-50%, calc(-100% - ${selected ? 6 : 4}px))`,
            }}
          >
            {lb.text}
          </span>
        )
      })}
    </div>
  )
}
