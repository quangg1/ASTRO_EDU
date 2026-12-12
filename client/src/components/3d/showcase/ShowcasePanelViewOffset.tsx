'use client'

import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

export const EXPLORE_PANEL_SELECTOR = '[data-explore-tour="explore-panel"]'

/**
 * Bề rộng (px) phần khung 3D bị panel trái che — 0 khi không có panel, màn hẹp (< 900 px)
 * hoặc panel là tấm dưới đáy (điện thoại). Dùng chung cho dịch tâm hình và khung Toàn cảnh.
 */
export function measureExplorePanelInset(canvas: HTMLElement, selector = EXPLORE_PANEL_SELECTOR): number {
  if (typeof document === 'undefined') return 0
  const panel = document.querySelector(selector) as HTMLElement | null
  const canvasRect = canvas.getBoundingClientRect()
  if (!panel || canvasRect.width < 900) return 0
  const r = panel.getBoundingClientRect()
  const visible = r.width > 0 && r.height > 0 && getComputedStyle(panel).visibility !== 'hidden'
  // Chỉ khi panel thật sự nằm đè cạnh trái khung (không phải sheet dưới đáy trên điện thoại).
  if (visible && r.left - canvasRect.left < 80 && r.height > canvasRect.height * 0.4) {
    return Math.max(0, Math.min(r.right - canvasRect.left, canvasRect.width * 0.45))
  }
  return 0
}

/**
 * Panel thông tin bên trái che mất một phần khung 3D → dịch tâm hình sang phải nửa bề rộng panel
 * (camera.setViewOffset), để thiên thể đang xem nằm giữa vùng còn trống. Thu gọn panel → trượt về giữa.
 */
export function ShowcasePanelViewOffset({ selector = EXPLORE_PANEL_SELECTOR }: { selector?: string }) {
  const { camera, gl, size } = useThree()
  const current = useRef(0)
  const lastCheck = useRef(0)
  const target = useRef(0)

  useFrame((state, delta) => {
    const cam = camera as THREE.PerspectiveCamera
    if (!cam.isPerspectiveCamera) return
    const now = state.clock.elapsedTime
    if (now - lastCheck.current > 0.25) {
      lastCheck.current = now
      target.current = measureExplorePanelInset(gl.domElement, selector)
    }
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 8)
    const next = current.current + (target.current - current.current) * k
    const w = size.width
    const h = size.height
    const view = cam.view
    const applied = view && view.enabled ? -view.offsetX * 2 : 0
    const sizeOk = !view || !view.enabled || (view.fullWidth === w && view.fullHeight === h)
    // Ổn định + camera đang đúng trạng thái (code khác có thể clearViewOffset, cửa sổ đổi cỡ) → bỏ qua.
    if (Math.abs(next - current.current) < 0.05 && Math.abs(applied - next) < 0.5 && sizeOk) return
    current.current = next
    if (next < 0.5) cam.clearViewOffset()
    else cam.setViewOffset(w, h, -next / 2, 0, w, h)
    cam.updateProjectionMatrix()
  })

  return null
}
