'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  FOSSIL_GROUPS,
  fossilGroupOf,
  useFossilHighlightStore,
  type FossilGroupId,
} from '@/features/content3d/earth/public'
import type { Fossil } from '@/types'
import { FOSSIL_ZOOM_DIST_FULL, FOSSIL_ZOOM_DIST_HIDDEN } from './FossilPoints'

const EARTH_RADIUS = 5
const CELL_DEG = 5
const ORBIT_FALLBACK_TARGET = new THREE.Vector3(0, 0, 0)

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lng + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

/** Đốm sáng mềm (giữa sáng, mép mờ). */
function createGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.75)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

type Cell = { lat: number; lng: number; count: number; group: FossilGroupId }

/**
 * Bản đồ mật độ hóa thạch: thay vì 2.000 chấm li ti, gom mẫu theo ô ~5° — ô càng nhiều mẫu đốm càng lớn,
 * màu theo nhóm chiếm đa số. Hiện khi nhìn toàn cầu, mờ dần khi phóng gần (lúc đó chấm từng mẫu hiện ra).
 */
export function FossilDensityLayer({ fossils }: { fossils: Fossil[] }) {
  const groupFilter = useFossilHighlightStore((s) => s.group)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const matRef = useRef<THREE.MeshBasicMaterial>(null)
  const glow = useMemo(() => createGlowTexture(), [])
  useEffect(() => () => glow.dispose(), [glow])

  const cells = useMemo((): Cell[] => {
    const map = new Map<string, { lat: number; lng: number; count: number; byGroup: Map<FossilGroupId, number> }>()
    for (const f of fossils) {
      const lat = f.paleolat ?? f.lat
      const lng = f.paleolng ?? f.lng
      if (lat == null || lng == null) continue
      const group = fossilGroupOf(f.phylum, f.class)
      if (group === 'unknown' || (groupFilter && group !== groupFilter)) continue
      const key = `${Math.round(lat / CELL_DEG)}:${Math.round(lng / CELL_DEG)}`
      let c = map.get(key)
      if (!c) {
        c = { lat: 0, lng: 0, count: 0, byGroup: new Map() }
        map.set(key, c)
      }
      c.lat += lat
      c.lng += lng
      c.count += 1
      c.byGroup.set(group, (c.byGroup.get(group) ?? 0) + 1)
    }
    return [...map.values()].map((c) => {
      let best: FossilGroupId = 'other'
      let bestN = -1
      for (const [g, n] of c.byGroup) {
        if (n > bestN) {
          best = g
          bestN = n
        }
      }
      return { lat: c.lat / c.count, lng: c.lng / c.count, count: c.count, group: best }
    })
  }, [fossils, groupFilter])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const maxCount = Math.max(1, ...cells.map((c) => c.count))
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const zAxis = new THREE.Vector3(0, 0, 1)
    const color = new THREE.Color()
    cells.forEach((c, i) => {
      const pos = latLngToVector3(c.lat, c.lng, EARTH_RADIUS + 0.035)
      q.setFromUnitVectors(zAxis, pos.clone().normalize())
      const s = 0.3 + 0.75 * Math.sqrt(c.count / maxCount)
      m.compose(pos, q, new THREE.Vector3(s, s, s))
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, color.set(FOSSIL_GROUPS[c.group].color))
    })
    mesh.count = cells.length
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [cells])

  useFrame((state) => {
    const mat = matRef.current
    const mesh = meshRef.current
    if (!mat || !mesh) return
    const ctrls = state.controls as unknown as { target?: THREE.Vector3 } | null
    const orbitDist = state.camera.position.distanceTo(ctrls?.target ?? ORBIT_FALLBACK_TARGET)
    // Ngược với lớp chấm: xa → hiện đầy, gần → mờ đi.
    const t = THREE.MathUtils.smoothstep(orbitDist, FOSSIL_ZOOM_DIST_FULL, FOSSIL_ZOOM_DIST_HIDDEN)
    mat.opacity = 0.25 + 0.75 * t
    mesh.visible = cells.length > 0
  })

  const capacity = Math.max(1, cells.length)
  return (
    <instancedMesh
      key={capacity}
      ref={meshRef}
      args={[undefined, undefined, capacity]}
      frustumCulled={false}
      raycast={() => null}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        ref={matRef}
        map={glow}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
        toneMapped={false}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}
