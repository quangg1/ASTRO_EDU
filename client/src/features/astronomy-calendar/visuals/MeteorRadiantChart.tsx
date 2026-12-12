'use client'

import { useId, useMemo } from 'react'
import type { AstronomyMeteorVisual } from '../types'
import { vnTime } from '../lib/observingUi'
import { altAzOf, makeChartObserver, makeStereoProjection, useConstellationChartData } from './skyChartData'

const COMPASS = [
  [0, 'B'],
  [45, 'ĐB'],
  [90, 'Đ'],
  [135, 'ĐN'],
  [180, 'N'],
  [225, 'TN'],
  [270, 'T'],
  [315, 'TB'],
] as const

/** Vệt sao băng tỏa ra từ điểm tỏa — góc cố định để hình ổn định giữa các lần render. */
const STREAKS = [
  [-150, 26, 30],
  [-95, 30, 38],
  [-40, 22, 26],
  [15, 34, 42],
  [70, 24, 30],
  [125, 30, 36],
  [175, 22, 24],
] as const

type Props = {
  visual: AstronomyMeteorVisual
  /** `card`: gọn, không chú thích; `detail`: đủ chú thích. */
  variant?: 'card' | 'detail'
  className?: string
  placeLabel?: string
}

/**
 * Bầu trời nhìn về hướng điểm tỏa lúc xem tốt nhất (từ vị trí người xem):
 * chân trời, hướng la bàn, hình chòm sao chứa điểm tỏa, sao sáng, Mặt Trăng nếu ở trên trời.
 */
export function MeteorRadiantChart({ visual, variant = 'detail', className, placeLabel }: Props) {
  const uid = useId().replace(/:/g, '')
  const data = useConstellationChartData(visual.constellationNative)
  const W = 320
  const H = 220
  const at = useMemo(() => (visual.at ? new Date(visual.at) : new Date()), [visual.at])
  const obs = useMemo(() => makeChartObserver(visual.lat, visual.lon, at), [visual.lat, visual.lon, at])

  // Khung nhìn chứa cả chân trời lẫn điểm tỏa: tâm ở giữa hai điểm, thu phóng theo khoảng cách.
  const alt0 = Math.max(15, Math.min(45, visual.radiantAltDeg / 2))
  const halfAngle = Math.max(35, Math.max(alt0, visual.radiantAltDeg - alt0) + 10)
  const scalePx = (H / 2 - 10) / (2 * Math.tan((halfAngle * Math.PI) / 360))
  const az0 = visual.radiantAzDeg
  const project = useMemo(() => makeStereoProjection(az0, alt0, scalePx), [az0, alt0, scalePx])
  const cx = W / 2
  const cy = H / 2
  const P = (altDeg: number, azDeg: number) => {
    const p = project(altDeg, azDeg)
    return { x: cx + p.x, y: cy + p.y, visible: p.visible }
  }

  const horizon = useMemo(() => {
    const pts: string[] = []
    for (let d = -100; d <= 100; d += 4) {
      const p = project(0, az0 + d)
      if (!p.visible) continue
      pts.push(`${(cx + p.x).toFixed(1)},${(cy + p.y).toFixed(1)}`)
    }
    return pts
  }, [project, az0, cx, cy])

  const groundPath = horizon.length
    ? `M${horizon[0]} L${horizon.slice(1).join(' L')} L${W + 40},${H + 40} L-40,${H + 40} Z`
    : ''

  const stars = useMemo(() => {
    if (!data) return []
    return data.brightStars
      .map((s) => {
        const h = altAzOf(s.raDeg, s.decDeg, obs)
        if (h.altDeg < -2) return null
        const p = project(h.altDeg, h.azDeg)
        if (!p.visible) return null
        const x = cx + p.x
        const y = cy + p.y
        if (x < -10 || x > W + 10 || y < -10 || y > H + 10) return null
        return { x, y, mag: s.mag, name: s.name }
      })
      .filter(Boolean) as Array<{ x: number; y: number; mag: number; name?: string }>
  }, [data, obs, project, cx, cy])

  const segments = useMemo(() => {
    if (!data) return []
    return data.segments
      .map(([a, b]) => {
        const ha = altAzOf(a.raDeg, a.decDeg, obs)
        const hb = altAzOf(b.raDeg, b.decDeg, obs)
        const pa = project(ha.altDeg, ha.azDeg)
        const pb = project(hb.altDeg, hb.azDeg)
        if (!pa.visible || !pb.visible) return null
        return { x1: cx + pa.x, y1: cy + pa.y, x2: cx + pb.x, y2: cy + pb.y }
      })
      .filter(Boolean) as Array<{ x1: number; y1: number; x2: number; y2: number }>
  }, [data, obs, project, cx, cy])

  const radiant = P(visual.radiantAltDeg, visual.radiantAzDeg)
  const moon = visual.moon.altDeg > 0 ? P(visual.moon.altDeg, visual.moon.azDeg) : null
  const showMoon = moon && moon.visible && moon.x > -20 && moon.x < W + 20 && moon.y > -20 && moon.y < H + 20
  const compass = COMPASS.map(([az, label]) => {
    let d = az - az0
    while (d > 180) d -= 360
    while (d < -180) d += 360
    if (Math.abs(d) > 100) return null
    const p = P(0, az)
    if (!p.visible || p.x < 8 || p.x > W - 8) return null
    return { label, x: p.x, y: p.y }
  }).filter(Boolean) as Array<{ label: string; x: number; y: number }>

  const altRings = [30, 60].map((alt) => {
    const pts: string[] = []
    for (let d = -90; d <= 90; d += 5) {
      const p = project(alt, az0 + d)
      if (p.visible) pts.push(`${(cx + p.x).toFixed(1)},${(cy + p.y).toFixed(1)}`)
    }
    const label = P(alt, az0 + 30)
    return { alt, d: pts.length ? `M${pts.join(' L')}` : '', label }
  })

  const ariaLabel = `Điểm tỏa ${visual.constellationVi} lúc ${vnTime(visual.at)}${placeLabel ? ` từ ${placeLabel}` : ''}: cao ${Math.round(visual.radiantAltDeg)}°`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={ariaLabel} preserveAspectRatio="xMidYMid slice">
      <title>{ariaLabel}</title>
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050816" />
          <stop offset="70%" stopColor="#0b1430" />
          <stop offset="100%" stopColor="#14214a" />
        </linearGradient>
        <radialGradient id={`rad-${uid}`}>
          <stop offset="0%" stopColor="#ede9fe" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`streak-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0" />
          <stop offset="100%" stopColor="#f5f3ff" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#sky-${uid})`} />
      {variant === 'detail'
        ? altRings.map((r) =>
            r.d ? (
              <g key={r.alt}>
                <path d={r.d} fill="none" stroke="rgba(148,163,184,0.18)" strokeDasharray="2 4" />
                {r.label.visible ? (
                  <text x={r.label.x} y={r.label.y - 3} fontSize="8" fill="rgba(148,163,184,0.55)">{r.alt}°</text>
                ) : null}
              </g>
            ) : null,
          )
        : null}
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={Math.max(0.5, 2.6 - s.mag * 0.55)} fill="#e2e8f0" opacity={Math.max(0.35, 1 - s.mag * 0.15)} />
      ))}
      {segments.map((s, i) => (
        <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#a5b4fc" strokeOpacity="0.75" strokeWidth="1.1" />
      ))}
      {/* Vệt sao băng minh hoạ, kéo ngược về điểm tỏa */}
      {STREAKS.map(([ang, start, len], i) => {
        const a = (ang * Math.PI) / 180
        const x1 = radiant.x + Math.cos(a) * start
        const y1 = radiant.y + Math.sin(a) * start
        const x2 = radiant.x + Math.cos(a) * (start + len)
        const y2 = radiant.y + Math.sin(a) * (start + len)
        return (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f5f3ff" strokeOpacity={0.35 + (i % 3) * 0.2} strokeWidth="1.3" strokeLinecap="round" />
        )
      })}
      <circle cx={radiant.x} cy={radiant.y} r="13" fill={`url(#rad-${uid})`} />
      <circle cx={radiant.x} cy={radiant.y} r="3.2" fill="#f5f3ff" stroke="#8b5cf6" strokeWidth="1.2" />
      {showMoon && moon ? (
        <g>
          <circle cx={moon.x} cy={moon.y} r="7" fill="#f8f4e3" opacity={0.35 + (visual.moon.illuminationPct / 100) * 0.65} />
          {variant === 'detail' ? (
            <text x={moon.x + 10} y={moon.y + 3} fontSize="8.5" fill="rgba(254,243,199,0.85)">Trăng {visual.moon.illuminationPct}%</text>
          ) : null}
        </g>
      ) : null}
      {groundPath ? <path d={groundPath} fill="#030712" fillOpacity="0.92" stroke="rgba(148,163,184,0.45)" strokeWidth="1" /> : null}
      {compass.map((c) => (
        <text key={c.label} x={c.x} y={Math.min(H - 6, c.y + 13)} fontSize={variant === 'detail' ? 10 : 11} fontWeight="600" textAnchor="middle" fill="rgba(226,232,240,0.85)">
          {c.label}
        </text>
      ))}
      {variant === 'detail' ? (
        <g fontSize="9" fill="rgba(226,232,240,0.85)">
          <text x={radiant.x + 9} y={radiant.y - 8}>Điểm tỏa · {visual.constellationVi}</text>
          <text x="8" y="14" fill="rgba(148,163,184,0.85)">
            {placeLabel ? `${placeLabel} · ` : ''}
            {vnTime(visual.at)} giờ VN
          </text>
        </g>
      ) : null}
    </svg>
  )
}

/** Độ cao điểm tỏa suốt đêm — vùng tối = trời đủ tối (Mặt Trời < −12°), vạch vàng = Mặt Trăng ở trên trời. */
export function RadiantAltitudeProfile({ visual, className }: { visual: AstronomyMeteorVisual; className?: string }) {
  const W = 320
  const H = 110
  const pad = { l: 26, r: 8, t: 8, b: 20 }
  const pts = visual.profile.filter((p) => p.at)
  if (pts.length < 2) return null
  const t0 = new Date(pts[0].at as string).getTime()
  const t1 = new Date(pts[pts.length - 1].at as string).getTime()
  const X = (iso: string) => pad.l + ((new Date(iso).getTime() - t0) / (t1 - t0)) * (W - pad.l - pad.r)
  const Y = (alt: number) => pad.t + (1 - Math.max(0, Math.min(90, alt)) / 90) * (H - pad.t - pad.b)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.at as string).toFixed(1)},${Y(p.radiantAltDeg).toFixed(1)}`).join(' ')
  const darkSpans: Array<[number, number]> = []
  const moonSpans: Array<[number, number]> = []
  const collect = (pred: (p: (typeof pts)[number]) => boolean, out: Array<[number, number]>) => {
    let start: number | null = null
    pts.forEach((p, i) => {
      const x = X(p.at as string)
      if (pred(p) && start == null) start = x
      if ((!pred(p) || i === pts.length - 1) && start != null) {
        out.push([start, x])
        start = null
      }
    })
  }
  collect((p) => p.sunAltDeg < -12, darkSpans)
  collect((p) => p.moonAltDeg > 0, moonSpans)
  const ticks = pts.filter((p) => {
    const m = new Date(p.at as string).getUTCMinutes()
    const h = (new Date(p.at as string).getUTCHours() + 7) % 24
    return m === 0 && h % 3 === 0
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Độ cao điểm tỏa theo giờ trong đêm">
      {darkSpans.map(([a, b], i) => (
        <rect key={`d${i}`} x={a} y={pad.t} width={Math.max(0, b - a)} height={H - pad.t - pad.b} fill="rgba(99,102,241,0.12)" />
      ))}
      {moonSpans.map(([a, b], i) => (
        <rect key={`m${i}`} x={a} y={H - pad.b - 3} width={Math.max(0, b - a)} height="3" fill="rgba(253,230,138,0.7)" />
      ))}
      {[0, 30, 60, 90].map((a) => (
        <g key={a}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(a)} y2={Y(a)} stroke="rgba(148,163,184,0.15)" />
          <text x={pad.l - 4} y={Y(a) + 3} fontSize="8" textAnchor="end" fill="rgba(148,163,184,0.7)">{a}°</text>
        </g>
      ))}
      <path d={line} fill="none" stroke="#c4b5fd" strokeWidth="2" />
      {visual.at ? <line x1={X(visual.at)} x2={X(visual.at)} y1={pad.t} y2={H - pad.b} stroke="#f5f3ff" strokeDasharray="3 3" strokeOpacity="0.7" /> : null}
      {ticks.map((p) => (
        <text key={p.at} x={X(p.at as string)} y={H - 6} fontSize="8" textAnchor="middle" fill="rgba(148,163,184,0.8)">
          {vnTime(p.at)}
        </text>
      ))}
    </svg>
  )
}
