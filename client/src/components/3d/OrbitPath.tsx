'use client'

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { PlanetData } from '@/features/content3d/showcase/lib/solarSystemData'
import { computeOrbitalPosition } from '@/features/content3d/showcase/lib/solarOrbitMath'
import { useLineProximityFade, type OrbitProximityFade } from '@/components/3d/orbitProximityFade'

export function OrbitPath({
  data,
  highlighted = false,
  visible = true,
  onHoverChange,
  interactive = true,
  proximityFade,
  positions,
}: {
  data: PlanetData
  /**
   * Điểm quỹ đạo đã lấy mẫu sẵn (xyz liên tiếp, toạ độ cảnh) — vd. từ ephemeris thật.
   * Có thì dùng thay cho conic tính từ `data`. Giữ cùng reference giữa các lần render.
   */
  positions?: Float32Array
  highlighted?: boolean
  visible?: boolean
  onHoverChange?: (hovered: boolean) => void
  interactive?: boolean
  /** When set, orbit opacity fades toward 0 as the camera approaches the given world point (NASA Eyes style). */
  proximityFade?: OrbitProximityFade
}) {
  // Khoá theo các số định nghĩa quỹ đạo, không theo identity của `data`: người gọi hay truyền
  // object inline ({...}) nên memo theo object sẽ dựng lại geometry ở mọi lần render.
  const { distance, orbitEccentricity, orbitInclinationDeg, orbitAscendingNodeDeg } = data
  const geometry = useMemo(() => {
    if (positions && positions.length >= 9) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      g.computeBoundingSphere()
      return g
    }
    const shape = { distance, orbitEccentricity, orbitInclinationDeg, orbitAscendingNodeDeg } as PlanetData
    const e = THREE.MathUtils.clamp(orbitEccentricity ?? 0, 0, 0.95)
    const segments = Math.max(128, Math.min(720, Math.round(128 + distance * 2.2 + e * 240)))
    const pts = new Float32Array((segments + 1) * 3)
    const p = new THREE.Vector3()
    for (let i = 0; i <= segments; i++) {
      const u = (i / segments) * Math.PI * 2
      // Sample via eccentric anomaly to avoid visibly "equal-step" corners on elliptical orbits.
      const t =
        e > 1e-5
          ? 2 *
            Math.atan2(
              Math.sqrt(1 + e) * Math.sin(u / 2),
              Math.sqrt(1 - e) * Math.cos(u / 2),
            )
          : u
      computeOrbitalPosition(shape, t, 1, p)
      pts[i * 3] = p.x
      pts[i * 3 + 1] = p.y
      pts[i * 3 + 2] = p.z
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3))
    g.computeBoundingSphere()
    return g
  }, [positions, distance, orbitEccentricity, orbitInclinationDeg, orbitAscendingNodeDeg])
  // Giải phóng bộ nhớ GPU của geometry cũ (trước đây bị rò mỗi lần dựng lại).
  useEffect(() => () => geometry.dispose(), [geometry])
  const materialRef = useRef<THREE.LineBasicMaterial>(null)
  useLineProximityFade(materialRef, proximityFade, () => (highlighted ? 0.92 : 0.42))
  return (
    <lineLoop
      geometry={geometry}
      visible={visible}
      raycast={interactive ? undefined : () => null}
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation()
              onHoverChange?.(true)
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? (e) => {
              e.stopPropagation()
              onHoverChange?.(false)
            }
          : undefined
      }
    >
      <lineBasicMaterial
        ref={materialRef}
        color={data.orbitColor}
        transparent
        opacity={highlighted ? 0.92 : 0.42}
        depthWrite={false}
        linewidth={highlighted ? 2 : 1.5}
      />
    </lineLoop>
  )
}
