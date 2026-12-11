'use client'

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { latLngToVector3 } from '@/lib/geo'
import { useShowcaseStore } from '@/features/content3d/showcase/stores/showcaseStore'

/**
 * Điểm neo trên bề mặt thiên thể đang focus (Explore showcase).
 * Marker là con của nhóm tự quay của quả cầu → bám đúng texture (lat/lng: kinh độ đông dương,
 * khớp UV mặc định của SphereGeometry). Component thuần: dữ liệu đi vào qua props.
 */

export type SurfaceMarker = { id: string; lat: number; lng: number; titleVi: string }

/** id → Object3D của marker, để bay camera tới vị trí thế giới hiện tại (hành tinh vừa quay vừa di chuyển). */
export type SurfaceMarkerRegistry = MutableRefObject<Map<string, THREE.Object3D>>

const ORANGE = new THREE.Color('#fdba74')
const ORANGE_HOT = new THREE.Color('#fb923c')

export function SurfaceAnchorMarkers({
  anchors,
  radius,
  selectedId,
  onSelect,
  registry,
}: {
  anchors: SurfaceMarker[]
  radius: number
  selectedId: string | null
  onSelect: (id: string) => void
  registry: SurfaceMarkerRegistry
}) {
  return (
    <group>
      {anchors.map((a) => (
        <SurfaceAnchorPin
          key={a.id}
          anchor={a}
          radius={radius}
          selected={a.id === selectedId}
          onSelect={onSelect}
          registry={registry}
        />
      ))}
    </group>
  )
}

function SurfaceAnchorPin({
  anchor,
  radius,
  selected,
  onSelect,
  registry,
}: {
  anchor: SurfaceMarker
  radius: number
  selected: boolean
  onSelect: (id: string) => void
  registry: SurfaceMarkerRegistry
}) {
  const groupRef = useRef<THREE.Group>(null)
  const visualRef = useRef<THREE.Group>(null)
  const dotRef = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const { camera } = useThree()
  const scratch = useRef({ world: new THREE.Vector3(), center: new THREE.Vector3(), toCam: new THREE.Vector3() })

  const position = latLngToVector3(anchor.lat, anchor.lng, radius * 1.003)
  /** Hình học tính theo đơn vị 1; nhóm `visualRef` được scale mỗi khung để giữ cỡ ~cố định trên màn hình. */
  const dot = 1
  const normalQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize())

  useEffect(() => {
    const node = groupRef.current
    if (!node) return
    node.userData.surfaceRadius = radius
    registry.current.set(anchor.id, node)
    return () => {
      if (registry.current.get(anchor.id) === node) registry.current.delete(anchor.id)
    }
  }, [anchor.id, radius, registry])

  useFrame(({ clock }) => {
    const g = groupRef.current
    if (!g?.parent) return
    const { world, center, toCam } = scratch.current
    g.getWorldPosition(world)
    g.parent.getWorldPosition(center)
    // Mặt khuất của quả cầu: ẩn nhãn + chấm (không vẽ xuyên hành tinh).
    const normalDotView = world.clone().sub(center).normalize().dot(toCam.copy(camera.position).sub(world).normalize())
    const facing = normalDotView > 0.05
    // ~6 px trên màn hình (fov 45°), nhưng không vượt 3% bán kính khi nhìn từ xa.
    if (visualRef.current) {
      const s = Math.min(world.distanceTo(camera.position) * 0.0065, radius * 0.03)
      visualRef.current.scale.setScalar(Math.max(s, 1e-5))
    }
    if (dotRef.current) dotRef.current.visible = facing
    if (labelRef.current) {
      labelRef.current.style.opacity = facing ? '1' : '0'
      labelRef.current.style.pointerEvents = facing ? 'auto' : 'none'
    }
    if (ringRef.current) {
      ringRef.current.visible = facing && (selected || hovered)
      const pulse = 1 + 0.25 * Math.sin(clock.elapsedTime * 3)
      ringRef.current.scale.setScalar(pulse)
    }
  })

  return (
    <group ref={groupRef} position={position}>
      <group ref={visualRef}>
      {/* vùng bấm rộng hơn chấm */}
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onSelect(anchor.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
      >
        <sphereGeometry args={[dot * 3.5, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={dotRef}>
        <sphereGeometry args={[selected ? dot * 1.4 : dot, 14, 14]} />
        <meshBasicMaterial color={selected ? ORANGE_HOT : ORANGE} toneMapped={false} />
      </mesh>
      <mesh ref={ringRef} visible={false} quaternion={normalQuat}>
        <ringGeometry args={[dot * 2.2, dot * 2.8, 32]} />
        <meshBasicMaterial color={ORANGE_HOT} transparent opacity={0.85} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      </group>
      <Html position={position.clone().normalize().multiplyScalar(radius * 0.004)} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={labelRef} className="transition-opacity duration-200">
          <button
            type="button"
            onClick={() => onSelect(anchor.id)}
            className={[
              'pointer-events-auto -translate-y-4 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-wide shadow-lg backdrop-blur',
              selected
                ? 'border-orange-300/80 bg-orange-500/30 text-orange-50'
                : 'border-white/20 bg-black/55 text-white/85 hover:border-orange-300/60 hover:text-white',
            ].join(' ')}
          >
            {anchor.titleVi}
          </button>
        </div>
      </Html>
    </group>
  )
}

/**
 * Bay camera tới địa danh đang chọn: camera nằm trên pháp tuyến của địa danh, nhìn về tâm thiên thể.
 * Tính theo toạ độ tương đối tâm thiên thể mỗi khung (thiên thể vẫn chuyển động khi đang bay).
 * Người dùng kéo/zoom → dừng bay ngay. Sau khi tới nơi thả camera tự do (camera manager chỉ còn bám quỹ đạo).
 */
export function ShowcaseAnchorFlyTo({
  selectedId,
  viewDistance,
  registry,
  controlsRef,
  programmaticMoveRef,
}: {
  selectedId: string | null
  /** Khoảng cách camera = bán kính × hệ số (≥ 1.15). */
  viewDistance: number
  registry: SurfaceMarkerRegistry
  controlsRef: MutableRefObject<OrbitControlsImpl | null>
  programmaticMoveRef: MutableRefObject<boolean>
}) {
  const leg = useRef({
    active: false,
    started: false,
    t: 0,
    duration: 1.6,
    waited: 0,
    startCamRel: new THREE.Vector3(),
    startTargetRel: new THREE.Vector3(),
  })
  const tmp = useRef({ center: new THREE.Vector3(), surf: new THREE.Vector3(), goalCam: new THREE.Vector3(), goalTarget: new THREE.Vector3() })
  /**
   * Đèn phụ theo camera khi đang xem một địa danh: địa danh có thể đang ở phía đêm của thiên thể
   * (đúng vật lý nhưng không thấy gì). Ánh nắng thật vẫn là nguồn chính, đèn này chỉ đủ để đọc địa hình.
   */
  const lightRef = useRef<THREE.DirectionalLight>(null)
  const lightTarget = useMemo(() => new THREE.Object3D(), [])
  const { camera } = useThree()

  useEffect(() => {
    const l = leg.current
    l.active = Boolean(selectedId)
    l.started = false
    l.t = 0
    l.waited = 0
  }, [selectedId, viewDistance])

  useEffect(() => {
    const c = controlsRef.current
    if (!c) return
    const abort = () => {
      if (!programmaticMoveRef.current) leg.current.active = false
    }
    c.addEventListener('start', abort)
    return () => c.removeEventListener('start', abort)
  }, [controlsRef, programmaticMoveRef])

  useFrame((_, delta) => {
    const light = lightRef.current
    if (light) {
      const marker = selectedId ? registry.current.get(selectedId) : null
      light.visible = Boolean(marker?.parent)
      if (marker?.parent) {
        light.position.copy(camera.position)
        marker.parent.getWorldPosition(lightTarget.position)
        lightTarget.updateMatrixWorld()
      }
    }
    const l = leg.current
    const c = controlsRef.current
    if (!l.active || !selectedId || !c) return
    const marker = registry.current.get(selectedId)
    if (!marker?.parent) {
      // Thiên thể chưa mount (vừa đổi entity / đang tải texture) — chờ tối đa 8 s.
      l.waited += delta
      if (l.waited > 8) l.active = false
      return
    }
    const { center, surf, goalCam, goalTarget } = tmp.current
    marker.parent.getWorldPosition(center)
    marker.getWorldPosition(surf)
    const radius = Number(marker.userData.surfaceRadius) || surf.distanceTo(center)
    const normal = surf.clone().sub(center).normalize()
    const dist = Math.max(radius * viewDistance, radius + 0.32)
    goalCam.copy(normal).multiplyScalar(dist)
    goalTarget.set(0, 0, 0)

    if (!l.started) {
      l.started = true
      l.startCamRel.copy(c.object.position).sub(center)
      l.startTargetRel.copy(c.target).sub(center)
      // Bay xa thì lâu hơn chút, nhưng không quá 3 s.
      l.duration = THREE.MathUtils.clamp(1.2 + Math.log10(1 + l.startCamRel.length() / Math.max(radius, 0.05)) * 0.6, 1.2, 3)
      useShowcaseStore.getState().setShowcaseCameraUserOverride(true)
    }
    l.t = Math.min(1, l.t + delta / l.duration)
    const e = 1 - Math.pow(1 - l.t, 3)
    programmaticMoveRef.current = true
    // Nội suy theo hướng (slerp-ish) để camera vòng quanh thay vì xuyên qua hành tinh.
    const fromLen = l.startCamRel.length()
    const len = THREE.MathUtils.lerp(fromLen, dist, e)
    const dir = l.startCamRel.clone().normalize().lerp(normal, e)
    if (dir.lengthSq() < 1e-6) dir.copy(normal)
    dir.normalize()
    c.object.position.copy(center).addScaledVector(dir, Math.max(len, radius * 1.08))
    c.target.copy(center).add(l.startTargetRel.clone().lerp(goalTarget, e))
    c.update()
    programmaticMoveRef.current = false
    if (l.t >= 1) l.active = false
  })

  return (
    <>
      <primitive object={lightTarget} />
      <directionalLight ref={lightRef} visible={false} intensity={0.45} color="#fff4e6" target={lightTarget} />
    </>
  )
}
