'use client'

import { Component, type ReactNode } from 'react'

/**
 * Error boundary cục bộ cho một vật 3D: texture/model tải lỗi thì chỉ vật đó bị ẩn
 * (hoặc dùng `fallback`), không làm sập cả trang.
 */
export class AssetBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode; label?: string },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    if (typeof console !== 'undefined') {
      console.warn(`[3d] asset failed${this.props.label ? ` (${this.props.label})` : ''}:`, error)
    }
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}
