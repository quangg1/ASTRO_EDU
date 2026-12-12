'use client'

import dynamic from 'next/dynamic'

/**
 * Widget Cosmo và hộp quiz khái niệm được gắn ở layout gốc, tức là có mặt trên mọi trang.
 * Nạp chúng sau khi trang hiện xong (chunk riêng) để mã của chúng — khung chat, markdown,
 * và chuỗi phụ thuộc tới thư viện 3D — không nằm trong JS bắt buộc của mọi trang.
 */
export const CosmoAssistantWidgetLazy = dynamic(
  () => import('./ui/CosmoAssistantWidget').then((m) => m.CosmoAssistantWidget),
  { ssr: false },
)

export const CosmoConceptQuizHostLazy = dynamic(
  () => import('./ui/CosmoConceptQuizHost').then((m) => m.CosmoConceptQuizHost),
  { ssr: false },
)
