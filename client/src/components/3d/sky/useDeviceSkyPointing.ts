'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { clampViewAltRad, wrapViewAzRad, type SkyViewState } from './skyViewState'

/**
 * "Giơ điện thoại lên trời": dùng con quay hồi chuyển + la bàn để bầu trời trên màn hình xoay theo
 * hướng camera sau của điện thoại đang chỉ.
 *
 * Toán: W3C DeviceOrientation — R = Rz(α)·Rx(β)·Ry(γ) đưa trục máy về trục Trái Đất (x Đông, y Bắc, z Lên).
 * Camera sau là trục −z của máy → hướng nhìn = R·(0, 0, −1).
 */

type IOSOrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number }
type PermissionCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

export type DevicePointingStatus = 'off' | 'on' | 'denied' | 'unsupported' | 'no-compass'

const DEG = Math.PI / 180

/** Hướng camera sau (độ cao, phương vị — rad) từ α β γ (độ). Phương vị tính từ Bắc, theo chiều kim đồng hồ. */
export function backCameraAltAz(alphaDeg: number, betaDeg: number, gammaDeg: number): { altRad: number; azRad: number } {
  const a = alphaDeg * DEG
  const b = betaDeg * DEG
  const g = gammaDeg * DEG
  const east = -Math.sin(g) * Math.cos(a) - Math.cos(g) * Math.sin(b) * Math.sin(a)
  const north = -Math.sin(g) * Math.sin(a) + Math.cos(g) * Math.sin(b) * Math.cos(a)
  const up = -Math.cos(g) * Math.cos(b)
  return { altRad: Math.asin(Math.max(-1, Math.min(1, up))), azRad: Math.atan2(east, north) }
}

export function deviceOrientationSupported(): boolean {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false
  // Chỉ máy cảm ứng (điện thoại / máy tính bảng) — laptop có cảm biến cũng không giơ lên trời được.
  return window.matchMedia?.('(pointer: coarse)').matches ?? false
}

/** Góc lệch giữa hai phương vị (rad, −π..π) — để lọc nhiễu không bị nhảy khi qua hướng Bắc. */
function azDelta(from: number, to: number): number {
  let d = to - from
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return d
}

export function useDeviceSkyPointing(onView: (v: SkyViewState) => void) {
  const [status, setStatus] = useState<DevicePointingStatus>('off')
  const smoothRef = useRef<{ az: number; alt: number } | null>(null)
  const onViewRef = useRef(onView)
  onViewRef.current = onView
  const sawAbsoluteRef = useRef(false)

  useEffect(() => {
    if (status !== 'on') return
    smoothRef.current = null
    sawAbsoluteRef.current = false

    const handle = (ev: DeviceOrientationEvent, absolute: boolean) => {
      const { beta, gamma } = ev
      if (beta == null || gamma == null) return
      const ios = (ev as IOSOrientationEvent).webkitCompassHeading
      let alpha: number | null
      if (typeof ios === 'number' && Number.isFinite(ios)) alpha = 360 - ios
      else if (absolute || ev.absolute) alpha = ev.alpha
      else return // α tương đối (không biết hướng Bắc) — chờ sự kiện absolute
      if (alpha == null) return
      sawAbsoluteRef.current = true

      const { altRad, azRad } = backCameraAltAz(alpha, beta, gamma)
      const prev = smoothRef.current
      // Lọc thông thấp nhẹ — cảm biến điện thoại rung, đi thẳng vào sẽ làm bầu trời giật.
      const k = 0.25
      const next = prev
        ? { az: prev.az + azDelta(prev.az, azRad) * k, alt: prev.alt + (altRad - prev.alt) * k }
        : { az: azRad, alt: altRad }
      smoothRef.current = next
      onViewRef.current({ viewAzRad: wrapViewAzRad(next.az), viewAltRad: clampViewAltRad(next.alt) })
    }

    const onAbs = (ev: Event) => handle(ev as DeviceOrientationEvent, true)
    const onRel = (ev: Event) => handle(ev as DeviceOrientationEvent, false)
    window.addEventListener('deviceorientationabsolute', onAbs)
    window.addEventListener('deviceorientation', onRel)
    // Máy không có la bàn → không bao giờ có hướng Bắc; báo cho người dùng sau vài giây.
    const timer = window.setTimeout(() => {
      if (!sawAbsoluteRef.current) setStatus('no-compass')
    }, 3500)
    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbs)
      window.removeEventListener('deviceorientation', onRel)
      window.clearTimeout(timer)
    }
  }, [status])

  /** Phải gọi trong sự kiện bấm (iOS chỉ hỏi quyền khi người dùng chạm). */
  const toggle = useCallback(async () => {
    if (status === 'on') {
      setStatus('off')
      return
    }
    if (!deviceOrientationSupported()) {
      setStatus('unsupported')
      return
    }
    const ctor = window.DeviceOrientationEvent as PermissionCtor
    if (typeof ctor.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission()
        if (res !== 'granted') {
          setStatus('denied')
          return
        }
      } catch {
        setStatus('denied')
        return
      }
    }
    setStatus('on')
  }, [status])

  const stop = useCallback(() => setStatus('off'), [])

  return { status, toggle, stop }
}
