'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import {
  FOSSIL_GROUPS,
  fossilHighlightsForTime,
  useFossilHighlightStore,
  useSceneCommandStore,
  type FossilHighlight,
} from '@/features/content3d/earth/public'

const EARTH_RADIUS = 5

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lng + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

const _world = new THREE.Vector3()
const _normal = new THREE.Vector3()
const _toCam = new THREE.Vector3()

/** Ẩn nhãn HTML khi điểm nằm ở mặt sau quả cầu (HTML không bị khối cầu che như mesh). */
function useBacksideHide(local: THREE.Vector3) {
  const ref = useRef<HTMLDivElement>(null)
  const anchor = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    const g = anchor.current
    const el = ref.current
    if (!g || !el) return
    g.getWorldPosition(_world)
    _normal.copy(_world).normalize()
    _toCam.copy(camera.position).sub(_world).normalize()
    const facing = _normal.dot(_toCam)
    el.style.opacity = facing > 0.05 ? '1' : '0'
    el.style.pointerEvents = facing > 0.05 ? 'auto' : 'none'
  })
  void local
  return { ref, anchor }
}

function Pin({ h, selected, onSelect }: { h: FossilHighlight; selected: boolean; onSelect: () => void }) {
  const pos = useMemo(() => latLngToVector3(h.paleolat, h.paleolng, EARTH_RADIUS + 0.05), [h.paleolat, h.paleolng])
  const { ref, anchor } = useBacksideHide(pos)
  const g = FOSSIL_GROUPS[h.group]
  return (
    <group ref={anchor} position={pos}>
      <mesh raycast={() => null}>
        <sphereGeometry args={[selected ? 0.09 : 0.065, 16, 12]} />
        <meshBasicMaterial color={g.color} toneMapped={false} />
      </mesh>
      <Html center zIndexRange={[20, 10]} style={{ transition: 'opacity 0.2s' }}>
        <div ref={ref}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelect()
            }}
            className={`flex -translate-y-5 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium shadow-lg backdrop-blur-sm transition ${
              selected
                ? 'border-amber-200 bg-amber-300 text-slate-900'
                : 'border-white/25 bg-slate-950/75 text-white hover:border-white/60'
            }`}
            title={h.nameVi}
          >
            <span aria-hidden>{g.icon}</span>
            {h.nameVi.split(' — ')[0]}
          </button>
        </div>
      </Html>
    </group>
  )
}

/**
 * "Lúc đó ↔ Hôm nay": cung nối nơi sinh vật sống (theo mô hình cổ địa lý) với nơi hóa thạch nằm hôm nay,
 * một chấm sáng chạy dọc cung — minh họa quãng đường mảng kiến tạo đã đưa hóa thạch đi.
 */
function DriftArc({ h }: { h: FossilHighlight }) {
  const { points, from, to } = useMemo(() => {
    const a = latLngToVector3(h.paleolat, h.paleolng, 1).normalize()
    const b = latLngToVector3(h.lat, h.lng, 1).normalize()
    const angle = a.angleTo(b)
    const pts: THREE.Vector3[] = []
    const N = 64
    for (let i = 0; i <= N; i++) {
      const t = i / N
      // slerp trên mặt cầu, nâng cung lên giữa chừng để không cắm xuống đất.
      const v =
        angle < 1e-4
          ? a.clone()
          : a
              .clone()
              .multiplyScalar(Math.sin((1 - t) * angle) / Math.sin(angle))
              .add(b.clone().multiplyScalar(Math.sin(t * angle) / Math.sin(angle)))
      const lift = 0.06 + Math.min(1.2, angle * 0.9) * Math.sin(Math.PI * t)
      pts.push(v.normalize().multiplyScalar(EARTH_RADIUS + lift))
    }
    return { points: pts, from: pts[0], to: pts[pts.length - 1] }
  }, [h])
  const dot = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const m = dot.current
    if (!m) return
    const t = (clock.getElapsedTime() % 2.6) / 2.6
    const i = Math.min(points.length - 1, Math.floor(t * (points.length - 1)))
    m.position.copy(points[i])
  })
  const fromHide = useBacksideHide(from)
  const toHide = useBacksideHide(to)
  return (
    <group>
      <Line points={points} color="#fde68a" lineWidth={2} dashed dashSize={0.12} gapSize={0.07} transparent opacity={0.9} />
      <mesh ref={dot} raycast={() => null}>
        <sphereGeometry args={[0.06, 12, 10]} />
        <meshBasicMaterial color="#fffbeb" toneMapped={false} />
      </mesh>
      <group ref={toHide.anchor} position={to}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[0.07, 14, 10]} />
          <meshBasicMaterial color="#fde68a" toneMapped={false} />
        </mesh>
        <Html center zIndexRange={[20, 10]}>
          <div ref={toHide.ref} className="translate-y-5 whitespace-nowrap rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold text-slate-900 shadow">
            Hôm nay: {h.siteVi}
          </div>
        </Html>
      </group>
      <group ref={fromHide.anchor} position={from}>
        <Html center zIndexRange={[20, 10]}>
          <div ref={fromHide.ref} className="translate-y-5 whitespace-nowrap rounded-full bg-slate-950/80 px-2 py-0.5 text-[10px] font-semibold text-amber-100 shadow">
            Lúc sinh vật còn sống
          </div>
        </Html>
      </group>
    </group>
  )
}

/** Ghim hóa thạch nổi bật của giai đoạn đang xem (đặt ở vị trí cổ địa lý, quay cùng quả cầu). */
export function FossilHighlightPins({ stageTimeMa }: { stageTimeMa: number }) {
  const items = useMemo(() => fossilHighlightsForTime(stageTimeMa), [stageTimeMa])
  const selectedId = useFossilHighlightStore((s) => s.selectedId)
  const compare = useFossilHighlightStore((s) => s.compare)
  const select = useFossilHighlightStore((s) => s.select)
  const setFlyToTarget = useSceneCommandStore((s) => s.setFlyToTarget)
  const setEarthRotationPaused = useSceneCommandStore((s) => s.setEarthRotationPaused)
  if (!items.length) return null
  const selected = items.find((h) => h.id === selectedId) ?? null
  return (
    <group>
      {items.map((h) => (
        <Pin
          key={h.id}
          h={h}
          selected={h.id === selectedId}
          onSelect={() => {
            select(h.id)
            setFlyToTarget({ lat: h.paleolat, lng: h.paleolng, mode: 'phylum', phylumFossils: [] })
            setEarthRotationPaused(true)
          }}
        />
      ))}
      {selected && compare ? <DriftArc h={selected} /> : null}
    </group>
  )
}
