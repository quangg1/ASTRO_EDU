'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  equatorialToHorizontal,
  fetchHipCatalogIndex,
  getHipCatalogIndexSync,
  STAR_NAME_VI,
  type HipCatalogEntry,
  type SkyObserver,
} from '@/features/explore/public'

export type HighlightedStarInfo = {
  id: string
  name: string
  nameVi: string | null
  mag: number
  altDeg: number
}

/** Thông tin sao đang được chọn trên bầu trời (`star-hip-<n>`) — tên, độ sáng, độ cao hiện tại. */
export function useHighlightedStar(id: string | null, observer: SkyObserver): HighlightedStarInfo | null {
  const [index, setIndex] = useState<Map<number, HipCatalogEntry> | null>(() => getHipCatalogIndexSync())
  useEffect(() => {
    if (index?.size) return
    let cancelled = false
    void fetchHipCatalogIndex().then((m) => {
      if (!cancelled && m) setIndex(m)
    })
    return () => {
      cancelled = true
    }
  }, [index])

  return useMemo(() => {
    const m = /^star-hip-(\d+)$/.exec(id || '')
    if (!m || !index) return null
    const entry = index.get(Number(m[1]))
    if (!entry) return null
    const name = entry.name || `HIP ${m[1]}`
    const hor = equatorialToHorizontal(entry.raDeg, entry.decDeg, observer)
    return {
      id: id as string,
      name,
      nameVi: entry.name ? STAR_NAME_VI[entry.name] ?? null : null,
      mag: entry.mag,
      altDeg: hor.altDeg,
    }
  }, [id, index, observer])
}
