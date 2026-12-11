'use client'

import { CosmicBackdrop } from '@/design-system/primitives/CosmicBackdrop'
import { OrbitLoader } from '@/design-system/primitives/OrbitLoader'

type Props = {
  /** Dòng chữ dưới loader — mặc định chung cho mọi cảnh 3D. */
  message?: string
}

/** Màn chờ toàn trang cho cảnh 3D: nền sao + loader quỹ đạo. */
export function Loading({ message = 'Đang tải không gian 3D…' }: Props) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-ds-base">
      <CosmicBackdrop variant="page" />
      <OrbitLoader label={message} size="lg" className="relative" />
    </div>
  )
}
