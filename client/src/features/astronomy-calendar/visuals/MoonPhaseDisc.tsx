'use client'

import { useId } from 'react'

type Props = {
  /** Góc pha 0–360 (0 trăng non, 90 thượng huyền, 180 tròn, 270 hạ huyền). */
  phaseDeg: number
  /**
   * Hướng rìa sáng so với thiên đỉnh (độ, ngược chiều kim đồng hồ khi nhìn lên trời) — tính ở API
   * theo vị trí người xem. `null` → vẽ quy ước sách giáo khoa (sáng bên phải khi trăng đầu tháng).
   */
  brightLimbAngleDeg?: number | null
  size?: number
  className?: string
  title?: string
}

/**
 * Mặt Trăng được chiếu sáng đúng theo pha: nửa đĩa phía Mặt Trời + đường ranh sáng–tối là
 * nửa elip có bán trục ngang r·|cos(pha)|. Phần sáng = (1 − cos pha) / 2.
 */
export function MoonPhaseDisc({ phaseDeg, brightLimbAngleDeg = null, size = 96, className, title }: Props) {
  const uid = useId().replace(/:/g, '')
  const r = 45
  const p = ((phaseDeg % 360) + 360) % 360
  const waxing = p < 180
  const cosP = Math.cos((p * Math.PI) / 180)
  const rx = Math.abs(cosP) * r
  const crescent = cosP > 0
  const illum = (1 - cosP) / 2

  // Mặc định: rìa sáng bên phải (đầu tháng) hoặc bên trái (cuối tháng).
  let lit: string
  if (waxing) {
    lit = `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx} ${r} 0 0 ${crescent ? 0 : 1} 0 ${-r} Z`
  } else {
    lit = `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx} ${r} 0 0 ${crescent ? 1 : 0} 0 ${-r} Z`
  }
  const defaultAngle = waxing ? 270 : 90
  const rotate = brightLimbAngleDeg == null ? 0 : -(brightLimbAngleDeg - defaultAngle)
  const label = title ?? `Mặt Trăng sáng ${Math.round(illum * 100)}%`

  return (
    <svg
      viewBox="-50 -50 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <defs>
        <radialGradient id={`moonlit-${uid}`} cx="35%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#fbf8ef" />
          <stop offset="70%" stopColor="#e6dfcc" />
          <stop offset="100%" stopColor="#c9c0a8" />
        </radialGradient>
        <radialGradient id={`moonglow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#fff7d6" stopOpacity={0.18 * illum + 0.02} />
          <stop offset="100%" stopColor="#fff7d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="50" fill={`url(#moonglow-${uid})`} />
      {/* Phần tối (có chút ánh đất) */}
      <circle r={r} fill="#1b2232" stroke="rgba(226,232,240,0.18)" strokeWidth="0.8" />
      <g transform={`rotate(${rotate})`}>
        {illum > 0.004 ? <path d={lit} fill={`url(#moonlit-${uid})`} /> : null}
        {/* Vài biển Mặt Trăng mờ để đĩa trông như thật */}
        <g opacity={0.12} fill="#5b5647">
          <circle cx="-12" cy="-14" r="9" />
          <circle cx="8" cy="-6" r="7" />
          <circle cx="-4" cy="12" r="6" />
          <circle cx="16" cy="14" r="4" />
        </g>
      </g>
    </svg>
  )
}
