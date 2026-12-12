'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  fetchSkyExploreTargets,
  getBundledSkyExploreTargets,
  type SkyExploreTarget,
  mergeSkyTargetContent,
  type SkyTargetContentDTO,
  loadWesternExploreTargets,
  fetchHipCatalogIndex,
  getHipCatalogIndexSync,
  preloadHipCatalogIndex,
  type HipCatalogEntry,
  getDeepSkyTargets,
} from '@/features/explore/public'

function mergeSkyTargets(
  base: SkyExploreTarget[],
  western: SkyExploreTarget[],
): SkyExploreTarget[] {
  const bodies = base.filter((t) => t.kind === 'body')
  const constellations =
    western.length > 0
      ? western
      : base.filter((t) => t.kind === 'constellation')
  return [...constellations, ...bodies, ...getDeepSkyTargets()]
}

export function useExploreSkyCatalog(skyActiveTargetId: string) {
  const [baseTargets, setBaseTargets] = useState<SkyExploreTarget[]>(
    () => getBundledSkyExploreTargets().targets,
  )
  const [contentById, setContentById] = useState<Record<string, SkyTargetContentDTO>>({})
  const [westernTargets, setWesternTargets] = useState<SkyExploreTarget[]>([])
  const [dataSource, setDataSource] = useState<'api' | 'bundled' | 'loading'>('loading')
  const [cultureReady, setCultureReady] = useState(false)
  const [cultureFailed, setCultureFailed] = useState(false)
  const [cultureAttempt, setCultureAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    void fetchSkyExploreTargets().then((data) => {
      if (cancelled) return
      setBaseTargets(data.targets)
      setContentById(data.contentById || {})
      setDataSource(data.source === 'api' ? 'api' : 'bundled')
    })
    return () => {
      cancelled = true
    }
  }, [])

  /** 88 chòm sao phương Tây: chỉ số sao HIP + skyculture. Thử lại 3 lần (1 s, 3 s, 8 s) rồi báo lỗi. */
  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const DELAYS = [1000, 3000, 8000]
    setCultureFailed(false)

    const attempt = async (n: number) => {
      preloadHipCatalogIndex()
      const map = getHipCatalogIndexSync() ?? (await fetchHipCatalogIndex())
      const targets = map?.size ? await loadWesternExploreTargets(map).catch(() => []) : []
      if (cancelled) return
      if (targets.length) {
        setWesternTargets(targets)
        setCultureReady(true)
        return
      }
      if (n < DELAYS.length) {
        timer = setTimeout(() => void attempt(n + 1), DELAYS[n])
        return
      }
      setCultureFailed(true)
    }
    void attempt(0)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [cultureAttempt])

  const skyTargets = useMemo(() => {
    const merged = mergeSkyTargets(baseTargets, westernTargets)
    return mergeSkyTargetContent(merged, contentById)
  }, [baseTargets, westernTargets, contentById])

  const activeSkyTarget = useMemo(
    () => skyTargets.find((t) => t.id === skyActiveTargetId) ?? null,
    [skyTargets, skyActiveTargetId],
  )

  const constellationTargets = useMemo(
    () => skyTargets.filter((t) => t.kind === 'constellation'),
    [skyTargets],
  )

  const bodyTargets = useMemo(() => skyTargets.filter((t) => t.kind === 'body'), [skyTargets])
  const deepSkyTargets = useMemo(() => skyTargets.filter((t) => t.kind === 'deepsky'), [skyTargets])

  return {
    skyTargets,
    activeSkyTarget,
    constellationTargets,
    bodyTargets,
    deepSkyTargets,
    skyDataSource: dataSource,
    westernCultureReady: cultureReady,
    westernCultureFailed: cultureFailed,
    retryWesternCulture: () => setCultureAttempt((n) => n + 1),
  }
}
