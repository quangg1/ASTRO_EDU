'use client'

import { useId } from 'react'
import type { AstronomyPlanetsVisual } from '../types'
import { vnTime } from '../lib/observingUi'
import { MoonPhaseDisc } from './MoonPhaseDisc'

const PLANET_COLORS: Record<string, string> = {
  mercury: '#d6c7b1',
  venus: '#fff6dc',
  mars: '#ff8a5c',
  jupiter: '#f3dcae',
  saturn: '#ead28d',
}

const COMPASS_VI: Array<[number, string]> = [
  [0, 'Bắc'],
  [45, 'Đông Bắc'],
  [90, 'Đông'],
  [135, 'Đông Nam'],
  [180, 'Nam'],
  [225, 'Tây Nam'],
  [270, 'Tây'],
  [315, 'Tây Bắc'],
]

function wrap(d: number) {
  let x = d
  while (x > 180) x -= 360
  while (x < -180) x += 360
  return x
}

/** Toàn cảnh chân trời quanh hành tinh: phương vị theo chiều ngang, độ cao theo chiều dọc. */
export function PlanetHorizonSketch({
  visual,
  variant = 'detail',
  className,
  placeLabel,
}: {
  visual: AstronomyPlanetsVisual
  variant?: 'card' | 'detail'
  className?: string
  placeLabel?: string
}) {
  const uid = useId().replace(/:/g, '')
  const W = 320
  const H = 180
  const groundH = 34
  const bodies = visual.bodies
  if (!bodies.length) return null
  // Tâm khung = phương vị trung bình (xử lý vòng 360°).
  const sx = bodies.reduce((s, b) => s + Math.sin((b.azDeg * Math.PI) / 180), 0)
  const cyv = bodies.reduce((s, b) => s + Math.cos((b.azDeg * Math.PI) / 180), 0)
  const az0 = (Math.atan2(sx, cyv) * 180) / Math.PI
  const spanAz = 140
  const maxAlt = Math.max(45, Math.min(90, Math.max(...bodies.map((b) => b.altDeg)) + 20))
  const X = (az: number) => W / 2 + (wrap(az - az0) / spanAz) * W
  const Y = (alt: number) => H - groundH - (alt / maxAlt) * (H - groundH - 14)
  const twilight = visual.sunAltDeg > -12
  const moon = visual.moon && Math.abs(wrap(visual.moon.azDeg - az0)) < spanAz / 2 ? visual.moon : null
  const label = `${bodies.map((b) => `${b.nameVi} cao ${Math.round(b.altDeg)}°`).join(', ')} lúc ${vnTime(visual.at)}`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <title>{label}</title>
      <defs>
        <linearGradient id={`psky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050816" />
          <stop offset="75%" stopColor={twilight ? '#1e2a5a' : '#0b1430'} />
          <stop offset="100%" stopColor={twilight ? '#7c4a3a' : '#14214a'} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#psky-${uid})`} />
      {variant === 'detail'
        ? [15, 30, 45, 60, 75].filter((a) => a < maxAlt).map((a) => (
            <g key={a}>
              <line x1="0" x2={W} y1={Y(a)} y2={Y(a)} stroke="rgba(148,163,184,0.12)" strokeDasharray="2 5" />
              <text x="4" y={Y(a) - 2} fontSize="8" fill="rgba(148,163,184,0.6)">{a}°</text>
            </g>
          ))
        : null}
      {moon ? (
        <g transform={`translate(${X(moon.azDeg) - 9},${Y(moon.altDeg) - 9})`}>
          <MoonPhaseDisc phaseDeg={moon.phaseDeg} size={18} />
        </g>
      ) : null}
      {bodies.map((b) => {
        const x = X(b.azDeg)
        const y = Y(Math.max(0, b.altDeg))
        const mag = b.mag ?? 1
        const r = Math.max(2.2, Math.min(6, 3.6 - mag * 0.6))
        const color = PLANET_COLORS[b.id] || '#e2e8f0'
        return (
          <g key={b.id}>
            <circle cx={x} cy={y} r={r * 3} fill={color} opacity="0.14" />
            <circle cx={x} cy={y} r={r} fill={color} />
            <text x={x} y={y - r - 5} fontSize={variant === 'detail' ? 10 : 11} fontWeight="600" textAnchor="middle" fill="rgba(241,245,249,0.92)">
              {b.nameVi}
            </text>
            {variant === 'detail' ? (
              <line x1={x} x2={x} y1={y + r + 2} y2={H - groundH} stroke={color} strokeOpacity="0.25" strokeDasharray="2 3" />
            ) : null}
          </g>
        )
      })}
      <rect y={H - groundH} width={W} height={groundH} fill="#030712" />
      <line x1="0" x2={W} y1={H - groundH} y2={H - groundH} stroke="rgba(148,163,184,0.5)" />
      {COMPASS_VI.map(([az, name]) => {
        const d = wrap(az - az0)
        if (Math.abs(d) > spanAz / 2 - 4) return null
        const x = X(az)
        return (
          <g key={az}>
            <line x1={x} x2={x} y1={H - groundH} y2={H - groundH + 5} stroke="rgba(226,232,240,0.6)" />
            <text x={x} y={H - groundH + 17} fontSize="10" fontWeight="600" textAnchor="middle" fill="rgba(226,232,240,0.85)">
              {name}
            </text>
          </g>
        )
      })}
      {variant === 'detail' ? (
        <text x={W - 6} y="14" fontSize="9" textAnchor="end" fill="rgba(148,163,184,0.85)">
          {placeLabel ? `${placeLabel} · ` : ''}
          {vnTime(visual.at)} giờ VN
        </text>
      ) : null}
    </svg>
  )
}
