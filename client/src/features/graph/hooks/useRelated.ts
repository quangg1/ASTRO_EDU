'use client'

import { useEffect, useState } from 'react'
import type { NeighborsOptions, UrnKind } from '@galaxies/contracts'
import { fetchRelated, type RelatedResult } from '../api/graphApi'

export type UseRelatedState = { status: 'idle' | 'loading' | 'ready' | 'empty'; data: RelatedResult | null }

/** Hàng xóm của một URN trong đồ thị tri thức; `urn` rỗng/null → idle. */
export function useRelated(
  urn: string | null | undefined,
  opts: { kinds?: UrnKind[]; limitPerGroup?: number } = {},
): UseRelatedState {
  const [state, setState] = useState<UseRelatedState>({ status: urn ? 'loading' : 'idle', data: null })
  const kindsKey = opts.kinds?.join(',') ?? ''
  const limit = opts.limitPerGroup

  useEffect(() => {
    if (!urn) {
      setState({ status: 'idle', data: null })
      return
    }
    let alive = true
    setState((prev) => ({ status: 'loading', data: prev.data?.node?.urn === urn ? prev.data : null }))
    const query: NeighborsOptions = { limitPerGroup: limit }
    if (kindsKey) query.kinds = kindsKey.split(',') as UrnKind[]
    fetchRelated(urn, query).then((data) => {
      if (!alive) return
      setState({ status: data && data.groups.length ? 'ready' : 'empty', data })
    })
    return () => {
      alive = false
    }
  }, [urn, kindsKey, limit])

  return state
}
