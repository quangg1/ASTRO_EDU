'use client'

import { useEffect, useState } from 'react'
import {
  equatorialToHorizontal,
  fetchHipCatalogIndex,
  fetchWesternSkyCulture,
  type HipCatalogEntry,
  type SkyObserver,
} from '@/features/explore/public'

/**
 * Dữ liệu sao cho biểu đồ điểm tỏa — dùng lại đúng nguồn của La bàn bầu trời:
 * hình chòm sao Stellarium "western" + danh mục HIP sáng (đã cache trong explore).
 */
export type ChartStar = { raDeg: number; decDeg: number; mag: number; name?: string }
export type ChartSegment = [ChartStar, ChartStar]

export type SkyChartData = {
  segments: ChartSegment[]
  brightStars: ChartStar[]
}

const BRIGHT_MAG = 3.6

let brightCache: ChartStar[] | null = null

function brightStarsFrom(index: Map<number, HipCatalogEntry>): ChartStar[] {
  if (brightCache) return brightCache
  const out: ChartStar[] = []
  index.forEach((s) => {
    if (s.mag <= BRIGHT_MAG) out.push({ raDeg: s.raDeg, decDeg: s.decDeg, mag: s.mag, name: s.name })
  })
  brightCache = out
  return out
}

/** Hình chòm sao (theo tên Latin, ví dụ "Gemini") + sao sáng quanh đó. */
export function useConstellationChartData(constellationNative: string | null | undefined): SkyChartData | null {
  const [data, setData] = useState<SkyChartData | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!constellationNative) return
    void Promise.all([fetchWesternSkyCulture(), fetchHipCatalogIndex()]).then(([culture, index]) => {
      if (cancelled || !index) return
      const want = constellationNative.trim().toLowerCase()
      const con = culture?.constellations.find(
        (c) => c.common_name?.native?.trim().toLowerCase() === want,
      )
      const segments: ChartSegment[] = []
      for (const line of con?.lines ?? []) {
        for (let i = 0; i + 1 < line.length; i += 1) {
          const a = index.get(line[i])
          const b = index.get(line[i + 1])
          if (a && b) segments.push([a, b])
        }
      }
      setData({ segments, brightStars: brightStarsFrom(index) })
    })
    return () => {
      cancelled = true
    }
  }, [constellationNative])

  return data
}

export function makeChartObserver(lat: number, lon: number, at: Date): SkyObserver {
  return { latDeg: lat, lonDeg: lon, at, lightPollution: 'dark', magLimit: 6.5 }
}

export function altAzOf(raDeg: number, decDeg: number, obs: SkyObserver) {
  const h = equatorialToHorizontal(raDeg, decDeg, obs)
  return { altDeg: h.altDeg, azDeg: h.azDeg }
}

/**
 * Phép chiếu nổi (stereographic) quanh hướng nhìn (az0, alt0) — giống nhìn qua một ô cửa:
 * chân trời là một đường cong ở dưới, thiên đỉnh ở trên. `scalePx` = px trên một đơn vị 2·tan(θ/2).
 */
export function makeStereoProjection(az0Deg: number, alt0Deg: number, scalePx: number) {
  const d2r = Math.PI / 180
  const vec = (altDeg: number, azDeg: number) => {
    const a = altDeg * d2r
    const z = azDeg * d2r
    return [Math.cos(a) * Math.sin(z), Math.cos(a) * Math.cos(z), Math.sin(a)] as const
  }
  const f = vec(alt0Deg, az0Deg)
  // right = f × up(0,0,1)
  let rx = f[1]
  let ry = -f[0]
  const rn = Math.hypot(rx, ry) || 1
  rx /= rn
  ry /= rn
  // upVec = right × f
  const ux = ry * f[2] - 0 * f[1]
  const uy = 0 * f[0] - rx * f[2]
  const uz = rx * f[1] - ry * f[0]
  const scale = scalePx
  return (altDeg: number, azDeg: number): { x: number; y: number; visible: boolean } => {
    const v = vec(altDeg, azDeg)
    const dot = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]
    const k = 2 / (1 + dot)
    const X = k * (v[0] * rx + v[1] * ry)
    const Y = k * (v[0] * ux + v[1] * uy + v[2] * uz)
    return { x: X * scale, y: -Y * scale, visible: dot > -0.2 }
  }
}
