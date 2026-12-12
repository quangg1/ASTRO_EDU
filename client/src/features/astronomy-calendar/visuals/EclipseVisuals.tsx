'use client'

import { useId } from 'react'
import type { AstronomyLunarEclipseVisual, AstronomySolarEclipseVisual } from '../types'
import { vnTime } from '../lib/observingUi'

/* ─────────────────────────── Nguyệt thực ─────────────────────────── */

/** Đĩa Mặt Trăng lúc cực đại với bóng tối/nửa tối của Trái Đất phủ lên (đúng độ lớn). */
export function LunarEclipseMoonView({
  visual,
  size = 120,
  className,
}: {
  visual: AstronomyLunarEclipseVisual
  size?: number
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const R = 40
  const k = R / visual.moonRadiusKm
  // Bóng nằm ở phía ngược với vị trí Mặt Trăng so với trục bóng (màn hình: Đông bên trái, Bắc lên trên).
  const sx = visual.peak.x * k
  const sy = visual.peak.y * k
  const total = visual.eclipseKind === 'total'
  const label = `Mặt Trăng lúc cực đại — độ lớn bóng tối ${visual.umbralMagnitude.toFixed(2)}, nửa tối ${visual.penumbralMagnitude.toFixed(2)}`
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={className} role="img" aria-label={label}>
      <title>{label}</title>
      <defs>
        <clipPath id={`moonclip-${uid}`}>
          <circle r={R} />
        </clipPath>
        <radialGradient id={`moonbase-${uid}`} cx="40%" cy="38%" r="75%">
          <stop offset="0%" stopColor={total ? '#d9784a' : '#f6f1e4'} />
          <stop offset="100%" stopColor={total ? '#7a2e1c' : '#c8bea6'} />
        </radialGradient>
        <radialGradient id={`penum-${uid}`}>
          <stop offset="0%" stopColor="#0b0d14" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0b0d14" stopOpacity="0.05" />
        </radialGradient>
      </defs>
      <circle r={R} fill={`url(#moonbase-${uid})`} />
      <g clipPath={`url(#moonclip-${uid})`}>
        <circle cx={sx} cy={sy} r={visual.penumbraRadiusKm * k} fill={`url(#penum-${uid})`} />
        {!total ? (
          <circle cx={sx} cy={sy} r={visual.umbraRadiusKm * k} fill="#5a2216" fillOpacity="0.88" />
        ) : (
          <circle cx={sx} cy={sy} r={visual.umbraRadiusKm * k} fill="#3d130b" fillOpacity="0.35" />
        )}
      </g>
      <circle r={R} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
    </svg>
  )
}

/** Bản đồ bóng Trái Đất tại khoảng cách Mặt Trăng + đường đi của Mặt Trăng (đúng tỉ lệ). */
export function LunarEclipseShadowMap({
  visual,
  className,
  showLabels = true,
}: {
  visual: AstronomyLunarEclipseVisual
  className?: string
  showLabels?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const W = 320
  const H = 200
  const half = visual.penumbraRadiusKm + visual.moonRadiusKm * 1.6
  const scale = Math.min(W, H * 1.6) / (2 * half) // px/km
  const cx = W / 2
  const cy = H / 2
  const toScreen = (x: number, y: number) => [cx - x * scale, cy - y * scale] as const
  const pathD = visual.path
    .map((p, i) => {
      const [sx, sy] = toScreen(p.x, p.y)
      return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`
    })
    .join(' ')
  const moonR = visual.moonRadiusKm * scale
  const [mx, my] = toScreen(visual.peak.x, visual.peak.y)
  const first = visual.path[0]
  const last = visual.path[visual.path.length - 1]
  const [ax, ay] = last ? toScreen(last.x, last.y) : [0, 0]
  const [bx, by] = first ? toScreen(first.x, first.y) : [0, 0]
  const dirX = ax - bx
  const dirY = ay - by
  const len = Math.hypot(dirX, dirY) || 1
  const arrowX = mx + (dirX / len) * (moonR + 18)
  const arrowY = my + (dirY / len) * (moonR + 18)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label="Bóng Trái Đất (vùng tối và nửa tối) và đường đi của Mặt Trăng"
    >
      <defs>
        <radialGradient id={`pen-${uid}`}>
          <stop offset="55%" stopColor="#64748b" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#64748b" stopOpacity="0.08" />
        </radialGradient>
        <radialGradient id={`umb-${uid}`}>
          <stop offset="0%" stopColor="#3b0d08" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.85" />
        </radialGradient>
        <marker id={`arr-${uid}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="rgba(226,232,240,0.7)" />
        </marker>
      </defs>
      <circle cx={cx} cy={cy} r={visual.penumbraRadiusKm * scale} fill={`url(#pen-${uid})`} stroke="rgba(148,163,184,0.35)" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r={visual.umbraRadiusKm * scale} fill={`url(#umb-${uid})`} stroke="rgba(248,113,113,0.45)" />
      <path d={pathD} fill="none" stroke="rgba(226,232,240,0.45)" strokeWidth="1.2" strokeDasharray="4 4" />
      <line x1={mx} y1={my} x2={arrowX} y2={arrowY} stroke="rgba(226,232,240,0.7)" strokeWidth="1.2" markerEnd={`url(#arr-${uid})`} />
      <g transform={`translate(${mx},${my}) scale(${moonR / 40})`}>
        <LunarEclipseMoonInline visual={visual} uid={uid} />
      </g>
      {showLabels ? (
        <g fontSize="9" fill="rgba(226,232,240,0.75)" fontFamily="inherit">
          <text x={cx} y={cy - visual.umbraRadiusKm * scale + 11} textAnchor="middle">Vùng tối</text>
          <text x={cx} y={cy - visual.penumbraRadiusKm * scale + 11} textAnchor="middle" fill="rgba(203,213,225,0.7)">Vùng nửa tối</text>
          <text x={8} y={cy + 3} fill="rgba(148,163,184,0.8)">Đ</text>
          <text x={W - 14} y={cy + 3} fill="rgba(148,163,184,0.8)">T</text>
          <text x={cx - 3} y={10} fill="rgba(148,163,184,0.8)">B</text>
        </g>
      ) : null}
    </svg>
  )
}

/** Trăng nhỏ trong bản đồ bóng — vẽ ở hệ toạ độ bán kính 40. */
function LunarEclipseMoonInline({ visual, uid }: { visual: AstronomyLunarEclipseVisual; uid: string }) {
  const R = 40
  const k = R / visual.moonRadiusKm
  const sx = visual.peak.x * k
  const sy = visual.peak.y * k
  const total = visual.eclipseKind === 'total'
  return (
    <>
      <defs>
        <clipPath id={`mi-${uid}`}>
          <circle r={R} />
        </clipPath>
      </defs>
      <circle r={R} fill={total ? '#b5532f' : '#efe8d6'} />
      <g clipPath={`url(#mi-${uid})`}>
        <circle cx={sx} cy={sy} r={visual.penumbraRadiusKm * k} fill="#0b0d14" fillOpacity="0.22" />
        <circle cx={sx} cy={sy} r={visual.umbraRadiusKm * k} fill="#4a1a10" fillOpacity={total ? 0.35 : 0.9} />
      </g>
      <circle r={R} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="3" />
    </>
  )
}

/** Sơ đồ Mặt Trời – Trái Đất – Mặt Trăng với nón bóng tối/nửa tối (không theo tỉ lệ). */
export function SunEarthMoonSchematic({
  mode,
  className,
}: {
  mode: 'lunar' | 'solar'
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  if (mode === 'lunar') {
    return (
      <svg viewBox="0 0 320 90" className={className} role="img" aria-label="Sơ đồ nguyệt thực: Mặt Trăng đi vào bóng Trái Đất (không theo tỉ lệ)">
        <defs>
          <radialGradient id={`sun-${uid}`}>
            <stop offset="0%" stopColor="#fff7cc" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
        </defs>
        <circle cx="30" cy="45" r="26" fill={`url(#sun-${uid})`} />
        {/* nửa tối */}
        <polygon points="160,31 310,10 310,80 160,59" fill="rgba(100,116,139,0.28)" />
        {/* tối */}
        <polygon points="160,31 300,42 300,48 160,59" fill="rgba(127,29,29,0.75)" />
        <circle cx="160" cy="45" r="14" fill="#2563eb" stroke="#93c5fd" strokeWidth="1" />
        <circle cx="262" cy="45" r="6" fill="#b5532f" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
        <g fontSize="9" fill="rgba(226,232,240,0.8)" textAnchor="middle">
          <text x="30" y="86">Mặt Trời</text>
          <text x="160" y="86">Trái Đất</text>
          <text x="262" y="86">Mặt Trăng</text>
          <text x="230" y="22" fill="rgba(203,213,225,0.7)">nửa tối</text>
          <text x="214" y="40" fill="rgba(252,165,165,0.9)">tối</text>
        </g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 90" className={className} role="img" aria-label="Sơ đồ nhật thực: bóng Mặt Trăng rơi xuống Trái Đất (không theo tỉ lệ)">
      <defs>
        <radialGradient id={`sun2-${uid}`}>
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      <circle cx="30" cy="45" r="26" fill={`url(#sun2-${uid})`} />
      <polygon points="168,41 262,12 262,78 168,49" fill="rgba(100,116,139,0.28)" />
      <polygon points="168,41 262,44.5 262,45.5 168,49" fill="rgba(15,23,42,0.95)" />
      <circle cx="168" cy="45" r="5" fill="#9ca3af" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <circle cx="280" cy="45" r="22" fill="#2563eb" stroke="#93c5fd" strokeWidth="1" />
      <g fontSize="9" fill="rgba(226,232,240,0.8)" textAnchor="middle">
        <text x="30" y="86">Mặt Trời</text>
        <text x="168" y="86">Mặt Trăng</text>
        <text x="280" y="86">Trái Đất</text>
        <text x="220" y="20" fill="rgba(203,213,225,0.7)">nửa tối</text>
      </g>
    </svg>
  )
}

/* ─────────────────────────── Nhật thực ─────────────────────────── */

/** Mặt Trời bị Mặt Trăng che nhìn từ vị trí người xem (hoặc điểm cực đại nếu VN không thấy). */
export function SolarEclipseDiscView({
  visual,
  size = 120,
  className,
}: {
  visual: AstronomySolarEclipseVisual
  size?: number
  className?: string
}) {
  const uid = useId().replace(/:/g, '')
  const disc = visual.disc
  const R = 34
  const label = `${visual.viewLabelVi}${visual.obscurationPct != null ? ` — che ${visual.obscurationPct}% diện tích` : ''}`
  if (!disc) return null
  const k = R / disc.sunRadiusDeg
  const mx = -disc.moonOffsetEastDeg * k
  const my = -disc.moonOffsetNorthDeg * k
  const mr = disc.moonRadiusDeg * k
  const total = visual.eclipseKind === 'total' && !visual.visibleFromObserver
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={className} role="img" aria-label={label}>
      <title>{label}</title>
      <defs>
        <radialGradient id={`sd-${uid}`}>
          <stop offset="0%" stopColor="#fffbe6" />
          <stop offset="75%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <radialGradient id={`corona-${uid}`}>
          <stop offset="55%" stopColor="#e0f2fe" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>
      {total ? <circle r={R * 1.45} fill={`url(#corona-${uid})`} /> : <circle r={R * 1.35} fill={`url(#glow-${uid})`} />}
      <circle r={R} fill={`url(#sd-${uid})`} />
      <circle cx={mx} cy={my} r={mr} fill="#0b1020" stroke="rgba(148,163,184,0.25)" strokeWidth="0.6" />
    </svg>
  )
}

export function EclipseContactsTable({
  contacts,
  body,
}: {
  contacts: AstronomyLunarEclipseVisual['contacts']
  body: 'moon' | 'sun'
}) {
  if (!contacts.length) return null
  return (
    <table className="w-full text-left text-xs">
      <thead>
        <tr className="text-[10px] uppercase tracking-wider text-ds-subtle">
          <th className="py-1.5 font-semibold">Giai đoạn</th>
          <th className="py-1.5 font-semibold">Giờ VN</th>
          <th className="py-1.5 text-right font-semibold">{body === 'moon' ? 'Độ cao Trăng' : 'Độ cao Mặt Trời'}</th>
        </tr>
      </thead>
      <tbody>
        {contacts.map((c) => {
          const alt = body === 'moon' ? c.moonAltDeg : c.sunAltDeg
          const below = alt != null && alt <= 0
          return (
            <tr key={c.key} className={`border-t border-ds-border/40 ${below ? 'text-ds-subtle' : 'text-ds-text'}`}>
              <td className="py-1.5">{c.labelVi}</td>
              <td className="py-1.5 tabular-nums">{vnTime(c.at)}</td>
              <td className="py-1.5 text-right tabular-nums">
                {alt == null ? '—' : below ? 'dưới chân trời' : `${Math.round(alt)}°`}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
