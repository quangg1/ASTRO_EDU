'use client'

import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/**
 * Người dùng bật "giảm chuyển động" (Windows: tắt Animation effects; macOS: Reduce motion):
 * framer bỏ chuyển động vị trí/tỉ lệ nhưng vẫn hiện nội dung (chỉ mờ dần). Trước đây các section
 * dùng `initial={reduce ? false : …}` → client không bao giờ chạy animate, chữ kẹt ở opacity 0 do
 * server vẽ sẵn → cả trang chủ trống trơn.
 */
export function LandingMotionConfig({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
