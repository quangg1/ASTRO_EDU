'use client'

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { horizontalToUnitVector } from '@/features/explore/lib/skyObserver'
import { SKY_RENDER_ORDER } from './skyLayers'
import { StereographicLineSegments } from './StereographicLineSegments'

type Vec3 = [number, number, number]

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

type Props = {
  radius: number
  /** 0 = mặt đất đục, 1 = đất trong suốt hẳn (đang nhìn xuống dưới chân). */
  reveal: number
}

/**
 * Khi nhìn xuống và mặt đất mờ dần: chỉ vẽ đường chân trời mảnh để người xem biết mình đang
 * nhìn "xuyên đất". Không còn lưới tọa độ đỏ và không tự bung đường nối mọi chòm sao — chòm
 * đang chọn đã có đường riêng; muốn xem tất cả thì bật "Hiện mọi chòm sao".
 */
export function BelowHorizonGuides({ radius, reveal }: Props) {
  const horizon = useMemo(() => buildHorizon(radius), [radius])
  useEffect(() => () => horizon.dispose(), [horizon])

  // Lượng hoá để không tạo lại uniform mỗi khung hình khi kéo.
  const r = Math.round(Math.max(0, Math.min(1, reveal)) * 20) / 20
  if (r <= 0) return null

  return (
    <StereographicLineSegments
      geometry={horizon}
      color="#f1d3a8"
      opacity={0.42 * r}
      renderOrder={SKY_RENDER_ORDER.landscape + 1}
    />
  )
}

/** Hướng thiên để (ngay dưới chân). */
export const NADIR_DIR: Vec3 = [0, -1, 0]
