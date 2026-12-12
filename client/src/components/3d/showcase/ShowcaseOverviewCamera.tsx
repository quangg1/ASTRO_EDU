'use client'

import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { useShowcaseStore } from '@/features/content3d/showcase/public'
import type { ShowcaseCameraSpherical } from '@/features/content3d/showcase/types'
import { validateInitialSpherical } from './ShowcaseCameraManager'
import { measureExplorePanelInset } from './ShowcasePanelViewOffset'

/** Góc nhìn xiên từ trên xuống (độ) — đủ thấy hình elip quỹ đạo mà vẫn có chiều sâu. */
export const SHOWCASE_OVERVIEW_ELEVATION_DEG = 42
/** Thời gian bay vào toàn cảnh (giây). */
const OVERVIEW_FLIGHT_SEC = 1.7
/** Vùng bị thanh công cụ (trên) / thanh thời gian (dưới) che, cộng lề thở (px). */
const OVERVIEW_PAD_TOP_PX = 124
const OVERVIEW_PAD_BOTTOM_PX = 108
const OVERVIEW_PAD_SIDE_PX = 36

const WORLD_UP = new THREE.Vector3(0, 1, 0)

function sphericalDir(azRad: number, elRad: number, out: THREE.Vector3): THREE.Vector3 {
  const ce = Math.cos(elRad)
  return out.set(ce * Math.sin(azRad), Math.sin(elRad), ce * Math.cos(azRad))
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * Khoảng cách camera nhỏ nhất (nhìn vào Mặt Trời ở gốc, hướng `az/el`) để vòng tròn bán kính `radius`
 * trên mặt phẳng hoàng đạo nằm gọn trong vùng màn hình còn trống (trừ panel trái, thanh trên/dưới).
 * Tính trên camera chưa dịch tâm — ShowcasePanelViewOffset dịch tâm hình vào giữa vùng trống bên phải panel,
 * nên điều kiện ngang là |x| ≤ (rộng − panel)/2.
 */
export function fitSolarOverviewDistance(opts: {
  radius: number
  azRad: number
  elRad: number
  vFovDeg: number
  width: number
  height: number
  insetLeftPx: number
}): number {
  const { radius, azRad, elRad, vFovDeg, width, height, insetLeftPx } = opts
  const R = Math.max(1, radius)
  const dir = sphericalDir(azRad, elRad, new THREE.Vector3())
  const forward = dir.clone().negate()
  const right = new THREE.Vector3().crossVectors(forward, WORLD_UP)
  if (right.lengthSq() < 1e-8) right.set(1, 0, 0)
  right.normalize()
  const up = new THREE.Vector3().crossVectors(right, forward).normalize()
  const f = height / 2 / Math.tan(THREE.MathUtils.degToRad(Math.max(10, vFovDeg)) / 2)
  const halfW = Math.max(80, (width - insetLeftPx) / 2 - OVERVIEW_PAD_SIDE_PX)
  const halfUp = Math.max(60, height / 2 - OVERVIEW_PAD_TOP_PX)
  const halfDown = Math.max(60, height / 2 - OVERVIEW_PAD_BOTTOM_PX)

  const SAMPLES = 72
  const pts: THREE.Vector3[] = []
  for (let i = 0; i < SAMPLES; i++) {
    const a = (i / SAMPLES) * Math.PI * 2
    pts.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R))
  }
  const v = new THREE.Vector3()
  const cam = new THREE.Vector3()
  const fits = (d: number) => {
    cam.copy(dir).multiplyScalar(d)
    for (const p of pts) {
      v.subVectors(p, cam)
      const z = v.dot(forward)
      if (z <= R * 0.05) return false
      const sx = (f * v.dot(right)) / z
      const sy = (f * v.dot(up)) / z
      if (Math.abs(sx) > halfW || sy > halfUp || -sy > halfDown) return false
    }
    return true
  }
  let lo = R * 0.4
  let hi = R * 24
  if (!fits(hi)) return hi
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) hi = mid
    else lo = mid
  }
  return hi
}

type Flight = {
  startMs: number
  startTarget: THREE.Vector3
  startDist: number
  startEl: number
  az: number
  endDist: number
  endEl: number
}

type Props = {
  /** Đang ở chế độ Toàn cảnh Hệ Mặt Trời. */
  active: boolean
  controlsRef: React.RefObject<OrbitControlsImpl | null>
  /** Bán kính hệ cần khung (vd. viễn điểm quỹ đạo Sao Hải Vương, đơn vị cảnh). */
  systemRadius: number
  /** Trần khoảng cách của OrbitControls — khung không được vượt (controls sẽ kẹp lại). */
  maxDistance: number
  /** Góc camera từ URL (`dist/az/el`) — chỉ áp khi trang mở thẳng vào toàn cảnh (reload / link chia sẻ). */
  initialSpherical?: ShowcaseCameraSpherical | null
  onCameraSettled?: (spherical: ShowcaseCameraSpherical) => void
}

/**
 * Camera Toàn cảnh: tâm = Mặt Trời (gốc toạ độ), bay êm (ease in-out, khoảng cách nội suy theo log)
 * từ khung hiện tại tới góc xiên SHOWCASE_OVERVIEW_ELEVATION_DEG, giữ nguyên phương vị để không "xoay ngợp".
 * ShowcaseCameraManager không có thiên thể focus nên đứng yên (idle) suốt chế độ này.
 * Người dùng kéo / cuộn giữa chừng → dừng bay ngay, trả quyền cho OrbitControls.
 */
export function ShowcaseOverviewCamera({
  active,
  controlsRef,
  systemRadius,
  maxDistance,
  initialSpherical,
  onCameraSettled,
}: Props) {
  const { gl } = useThree()
  const wasActiveRef = useRef(false)
  /** Góc trong URL chỉ hợp lệ nếu toàn cảnh đang bật ngay khi cảnh mount (mở trang bằng link). */
  const urlAllowedRef = useRef(active)
  const flightRef = useRef<Flight | null>(null)
  /** Bán kính đã dùng để khung — catalog nạp xong có thể đổi khoảng cách hành tinh (vd. sang tỉ lệ AU thật). */
  const framedRadiusRef = useRef(0)
  const reframeKeyRef = useRef(useShowcaseStore.getState().overviewReframeKey)
  const scratchDir = useRef(new THREE.Vector3())
  const scratchOff = useRef(new THREE.Vector3())

  useFrame((state) => {
    const c = controlsRef.current
    if (!c) return
    if (!active) {
      reframeKeyRef.current = useShowcaseStore.getState().overviewReframeKey
      wasActiveRef.current = false
      flightRef.current = null
      urlAllowedRef.current = false
      return
    }

    // Bấm lại "Toàn cảnh" / phím O khi đang ở toàn cảnh → bay lại khung chuẩn.
    const reframeKey = useShowcaseStore.getState().overviewReframeKey
    if (reframeKey !== reframeKeyRef.current) {
      reframeKeyRef.current = reframeKey
      wasActiveRef.current = false
      urlAllowedRef.current = false
    }

    // Kích thước hệ đổi đáng kể khi đang toàn cảnh (dữ liệu quỹ đạo về muộn) và người dùng chưa tự chỉnh → khung lại.
    if (
      wasActiveRef.current &&
      framedRadiusRef.current > 0 &&
      Math.abs(systemRadius - framedRadiusRef.current) / framedRadiusRef.current > 0.2 &&
      !useShowcaseStore.getState().showcaseCameraUserOverride
    ) {
      wasActiveRef.current = false
    }

    const cam = state.camera as THREE.PerspectiveCamera
    if (!wasActiveRef.current) {
      wasActiveRef.current = true
      framedRadiusRef.current = systemRadius
      const safeUrl = urlAllowedRef.current ? validateInitialSpherical(initialSpherical) : null
      urlAllowedRef.current = false
      if (safeUrl) {
        const dist = Math.min(safeUrl.distance, maxDistance * 0.98)
        const dir = sphericalDir(
          THREE.MathUtils.degToRad(safeUrl.az),
          THREE.MathUtils.degToRad(safeUrl.el),
          scratchDir.current,
        )
        c.target.set(0, 0, 0)
        c.object.position.copy(dir).multiplyScalar(dist)
        c.update()
        flightRef.current = null
        return
      }

      const off = scratchOff.current.subVectors(c.object.position, c.target)
      const startDist = Math.max(0.5, Number.isFinite(off.length()) ? off.length() : 60)
      const startEl = Math.asin(THREE.MathUtils.clamp(off.y / startDist, -1, 1))
      // Phương vị gần như không xác định khi nhìn thẳng từ trên xuống → dùng 0.
      const az = Math.abs(Math.cos(startEl)) < 1e-3 ? 0 : Math.atan2(off.x, off.z)
      const endEl = THREE.MathUtils.degToRad(SHOWCASE_OVERVIEW_ELEVATION_DEG)
      const fitted = fitSolarOverviewDistance({
        radius: systemRadius,
        azRad: az,
        elRad: endEl,
        vFovDeg: cam.fov ?? 45,
        width: state.size.width,
        height: state.size.height,
        insetLeftPx: measureExplorePanelInset(gl.domElement),
      })
      flightRef.current = {
        startMs: performance.now(),
        startTarget: c.target.clone(),
        startDist,
        startEl,
        az,
        endDist: Math.min(fitted, maxDistance * 0.98),
        endEl,
      }
    }

    const flight = flightRef.current
    if (!flight) return
    // Người dùng xoay / cuộn (OrbitControls onStart) → nhường quyền ngay.
    if (useShowcaseStore.getState().showcaseCameraUserOverride) {
      flightRef.current = null
      return
    }

    const t = THREE.MathUtils.clamp((performance.now() - flight.startMs) / (OVERVIEW_FLIGHT_SEC * 1000), 0, 1)
    const e = easeInOutCubic(t)
    // Tâm trượt từ thiên thể cũ về Mặt Trời; khoảng cách nội suy theo log (zoom đều mắt).
    c.target.copy(flight.startTarget).multiplyScalar(1 - e)
    const dist = Math.exp(THREE.MathUtils.lerp(Math.log(flight.startDist), Math.log(flight.endDist), e))
    const el = THREE.MathUtils.lerp(flight.startEl, flight.endEl, e)
    const dir = sphericalDir(flight.az, el, scratchDir.current)
    c.object.position.copy(c.target).addScaledVector(dir, dist)
    c.update()

    if (t >= 1) {
      flightRef.current = null
      if (onCameraSettled) {
        const settled: ShowcaseCameraSpherical = {
          distance: flight.endDist,
          az: THREE.MathUtils.radToDeg(flight.az),
          el: THREE.MathUtils.radToDeg(flight.endEl),
        }
        window.setTimeout(() => onCameraSettled(settled), 220)
      }
    }
  })

  return null
}
