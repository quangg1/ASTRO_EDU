'use client'

import { useEffect, useState } from 'react'
import type { SurfaceAnchor, SurfaceAnchorSummary } from '@galaxies/contracts'
import { fetchAnchor, fetchBodyAnchors } from '../api/anchorsApi'

export type LoadState<T> = { data: T; loading: boolean }

/** Danh sách điểm neo của thiên thể (rỗng khi chưa có). */
export function useBodyAnchors(bodyId: string | null | undefined): LoadState<SurfaceAnchorSummary[]> {
  const [state, setState] = useState<LoadState<SurfaceAnchorSummary[]>>({ data: [], loading: false })
  useEffect(() => {
    if (!bodyId) {
      setState({ data: [], loading: false })
      return
    }
    let alive = true
    setState({ data: [], loading: true })
    fetchBodyAnchors(bodyId)
      .then((data) => alive && setState({ data, loading: false }))
      .catch(() => alive && setState({ data: [], loading: false }))
    return () => {
      alive = false
    }
  }, [bodyId])
  return state
}

export function useAnchorDetail(bodyId: string | null | undefined, anchorId: string | null | undefined): LoadState<SurfaceAnchor | null> {
  const [state, setState] = useState<LoadState<SurfaceAnchor | null>>({ data: null, loading: false })
  useEffect(() => {
    if (!bodyId || !anchorId) {
      setState({ data: null, loading: false })
      return
    }
    let alive = true
    setState({ data: null, loading: true })
    fetchAnchor(bodyId, anchorId)
      .then((data) => alive && setState({ data, loading: false }))
      .catch(() => alive && setState({ data: null, loading: false }))
    return () => {
      alive = false
    }
  }, [bodyId, anchorId])
  return state
}
