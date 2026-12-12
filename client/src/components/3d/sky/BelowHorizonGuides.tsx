'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { SkyExploreTarget } from '@/features/explore/public'
import {
  equatorialToSceneVector,
  horizontalToUnitVector,
  type SkyObserver,
} from '@/features/explore/lib/skyObserver'
import { SKY_RENDER_ORDER } from './skyLayers'
import { slerpUnitDirection } from './skyStereographic'
import { StereographicLineSegments } from './StereographicLineSegments'

type Vec3 = [number, number, number]

const DEG = Math.PI / 180
/** Hơi dưới chân trời mới tính là "dưới đất" — tránh vẽ đè đường chân trời. */
const BELOW_Y = -0.004

function pushPolyline(points: Vec3[], radius: number, out: number[], keep: (p: Vec3) => boolean) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (!keep(a) || !keep(b)) continue
    out.push(a[0] * radius, a[1] * radius, a[2] * radius, b[0] * radius, b[1] * radius, b[2] * radius)
  }
}

function geometryFrom(positions: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return g
}

/** Đường chân trời: vòng tròn độ cao 0°. */
function buildHorizon(radius: number): THREE.BufferGeometry {
  const pts: Vec3[] = []
  for (let i = 0; i <= 240; i++) pts.push(horizontalToUnitVector(0, (i / 240) * Math.PI * 2))
  const out: number[] = []
  pushPolyline(pts, radius, out, () => true)
  return geometryFrom(out)
}

/** Lưới độ cao / phương vị dưới chân: vòng −15°…−75°, kinh tuyến mỗi 30°. */
function buildLowerGrid(radius: number): THREE.BufferGeometry {
  const out: number[] = []
  for (const altDeg of [-15, -30, -45, -60, -75]) {
    const pts: Vec3[] = []
    for (let i = 0; i <= 180; i++) pts.push(horizontalToUnitVector(altDeg * DEG, (i / 180) * Math.PI * 2))
    pushPolyline(pts, radius, out, () => true)
  }
  for (let azDeg = 0; azDeg < 360; azDeg += 30) {
    const pts: Vec3[] = []
    for (let altDeg = -1; altDeg >= -88; altDeg -= 3) pts.push(horizontalToUnitVector(altDeg * DEG, azDeg * DEG))
    pushPolyline(pts, radius, out, () => true)
  }
  return geometryFrom(out)
}

/** Đường nối mọi chòm sao — chỉ phần đang nằm dưới chân trời. */
function buildConstellationsBelow(targets: SkyExploreTarget[], observer: SkyObserver, radius: number): THREE.BufferGeometry {
  const out: number[] = []
  for (const t of targets) {
    if (!t.starNodes?.length || !t.edges?.length) continue
    const byId = new Map(t.starNodes.map((n) => [n.id, n]))
    for (const [ia, ib] of t.edges) {
      const na = byId.get(ia)
      const nb = byId.get(ib)
      if (!na || !nb) continue
      const a = equatorialToSceneVector(na.raDeg, na.decDeg, observer)
      const b = equatorialToSceneVector(nb.raDeg, nb.decDeg, observer)
      if (a[1] > BELOW_Y && b[1] > BELOW_Y) continue
      const pts: Vec3[] = []
      for (let i = 0; i <= 10; i++) pts.push(slerpUnitDirection(a, b, i / 10))
      pushPolyline(pts, radius, out, (p) => p[1] <= BELOW_Y)
    }
  }
  return geometryFrom(out)
}

type Props = {
  targets: SkyExploreTarget[]
  observer: SkyObserver
  radius: number
  /** 0 = mặt đất đục (chỉ đường chân trời), 1 = đất trong suốt hẳn (lộ lưới + chòm sao dưới chân). */
  reveal: number
}

/**
 * Khi nhìn xuống và mặt đất mờ dần: hiện đường chân trời, lưới tọa độ dưới chân
 * và đường nối các chòm sao đang lặn — người xem biết mình đang nhìn "xuyên đất".
 */
export function BelowHorizonGuides({ targets, observer, radius, reveal }: Props) {
  const horizon = useMemo(() => buildHorizon(radius), [radius])
  const grid = useMemo(() => buildLowerGrid(radius), [radius])
  const constellations = useMemo(
    () => buildConstellationsBelow(targets, observer, radius),
    // Vị trí sao đổi theo thời gian / nơi ngắm
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targets, observer.latDeg, observer.lonDeg, observer.at.getTime(), radius],
  )
  useEffect(() => () => horizon.dispose(), [horizon])
  useEffect(() => () => grid.dispose(), [grid])
  useEffect(() => () => constellations.dispose(), [constellations])

  // Lượng hoá để không tạo lại uniform mỗi khung hình khi kéo.
  const r = Math.round(Math.max(0, Math.min(1, reveal)) * 20) / 20

  return (
    <>
      <StereographicLineSegments
        geometry={horizon}
        color="#e0a46a"
        opacity={0.32 + 0.38 * r}
        renderOrder={SKY_RENDER_ORDER.landscape + 1}
      />
      {r > 0 ? (
        <>
          <StereographicLineSegments
            geometry={grid}
            color="#c07a42"
            opacity={0.26 * r}
            renderOrder={SKY_RENDER_ORDER.landscape + 1}
          />
          <StereographicLineSegments
            geometry={constellations}
            color="#9fc2ea"
            opacity={0.55 * r}
            renderOrder={SKY_RENDER_ORDER.landscape + 2}
          />
        </>
      ) : null}
    </>
  )
}

/** Hướng thiên để (ngay dưới chân). */
export const NADIR_DIR: Vec3 = [0, -1, 0]
