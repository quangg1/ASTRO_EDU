'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { planetsData } from '@/features/content3d/showcase/public'
import { getNasaCatalogItemById } from '@/features/content3d/showcase/public'
import { resolvePlanetAccent, useShowcaseStore } from '@/features/content3d/showcase/public'
import { trackLearningPathBehavior } from '@/features/learning-path/public'
import { EXPLORE_SOLAR_OVERVIEW_ENTITY_ID, isSolarOverviewEntityId } from '@/features/explore/public'
import type { ShowcaseCameraSpherical } from '@/components/3d/showcase/ShowcaseCameraManager'
import type { ResolvedNasaCatalogItem } from '@/features/content3d/showcase/public'
import type { ReadonlyURLSearchParams } from 'next/navigation'

type NavArgs = {
  pathname: string
  router: { replace: (url: string, opts?: { scroll?: boolean }) => void }
  searchParams: ReadonlyURLSearchParams
  exploreView: import('@/features/explore/public').ExploreView
  showcaseActiveItemId: string
  setShowcaseActiveItemId: (id: string) => void
  setEarthHistoryOpen: (open: boolean) => void
  closePlanetHistory: () => void
  selectedSolarPlanetIndex: number | null
  setSelectedSolarPlanetIndex: (idx: number | null) => void
  activeResolved: ResolvedNasaCatalogItem | null
  planetHistoryOpen: boolean
  earthHistoryOpen: boolean
  planetBeatAccent: string
  pushBridgeDebug: (msg: string) => void
}

export function useExploreShowcaseNav({
  pathname,
  router,
  searchParams,
  exploreView,
  showcaseActiveItemId,
  setShowcaseActiveItemId,
  setEarthHistoryOpen,
  closePlanetHistory,
  selectedSolarPlanetIndex,
  setSelectedSolarPlanetIndex,
  activeResolved,
  planetHistoryOpen,
  earthHistoryOpen,
  planetBeatAccent,
  pushBridgeDebug,
}: NavArgs) {
  const showcaseCameraUrlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastCameraQueryRef = useRef('')
  const activeEntityUrlRef = useRef(showcaseActiveItemId)
  activeEntityUrlRef.current = showcaseActiveItemId

  const distQ = searchParams.get('dist')
  const azQ = searchParams.get('az')
  const elQ = searchParams.get('el')

  const initialShowcaseSpherical = useMemo((): ShowcaseCameraSpherical | null => {
    if (distQ == null || azQ == null || elQ == null) return null
    const distance = parseFloat(distQ)
    const az = parseFloat(azQ)
    const el = parseFloat(elQ)
    if (!Number.isFinite(distance) || !Number.isFinite(az) || !Number.isFinite(el)) return null
    return { distance, az, el }
  }, [distQ, azQ, elQ])

  const planetAccent = useMemo(() => {
    if (planetHistoryOpen) return planetBeatAccent
    const focusedPlanet =
      selectedSolarPlanetIndex != null ? planetsData[selectedSolarPlanetIndex]?.name : null
    return resolvePlanetAccent(focusedPlanet ?? activeResolved?.linkedPlanetName ?? null)
  }, [planetHistoryOpen, planetBeatAccent, selectedSolarPlanetIndex, activeResolved?.linkedPlanetName])

  const syncSelectedPlanetFromItem = useCallback((entityId: string) => {
    if (entityId.startsWith('planet-')) {
      const slug = entityId.slice('planet-'.length)
      const idx = planetsData.findIndex((p) => p.name.toLowerCase() === slug)
      if (idx >= 0) setSelectedSolarPlanetIndex(idx)
      return
    }
    const item = getNasaCatalogItemById(entityId)
    const planetName = item?.linkedPlanetName
    if (!planetName) return
    const idx = planetsData.findIndex((p) => p.name === planetName)
    if (idx >= 0) setSelectedSolarPlanetIndex(idx)
  }, [setSelectedSolarPlanetIndex])

  /** Push `?entity=` immediately so URL→state effects cannot snap back to the previous body. */
  const syncShowcaseEntityUrl = useCallback(
    (entityId: string) => {
      if (exploreView !== 'solar') return
      if (useShowcaseStore.getState().storyTourActive) return
      const id = String(entityId || '').trim()
      if (!id) return

      const next = new URLSearchParams(searchParams.toString())
      next.set('view', 'solar')
      next.set('mode', 'showcase')
      next.set('entity', id)
      const item = getNasaCatalogItemById(id)
      if (item?.group) next.set('group', item.group)
      else next.delete('group')
      next.delete('stage')
      next.delete('target')
      next.delete('history')
      next.delete('beat')
      next.delete('pin')
      // Địa danh thuộc thiên thể cũ — không mang sang thiên thể mới.
      if (searchParams.get('entity') !== id) {
        next.delete('anchor')
        // Góc / khoảng cách camera của thiên thể cũ — áp cho thiên thể mới sẽ khung sai (Sao Thiên Vương tràn màn hình).
        next.delete('dist')
        next.delete('az')
        next.delete('el')
      }

      const updated = next.toString()
      if (updated === searchParams.toString()) return
      router.replace(`${pathname}?${updated}`, { scroll: false })
    },
    [exploreView, pathname, router, searchParams],
  )

  const handleShowcaseEntityClicked = useCallback(
    (entityId: string, source: string) => {
      const id = String(entityId || '').trim()
      if (!id) return

      setEarthHistoryOpen(false)
      if (planetHistoryOpen) closePlanetHistory()
      setShowcaseActiveItemId(id)
      activeEntityUrlRef.current = id
      syncSelectedPlanetFromItem(id)
      syncShowcaseEntityUrl(id)
      trackLearningPathBehavior({
        eventName: 'scene_entity_clicked',
        metadata: { schemaVersion: 'scene_event_v2', entityId: id, source },
      })
      pushBridgeDebug(`click ${id} (${source})`)
    },
    [
      setShowcaseActiveItemId,
      setEarthHistoryOpen,
      closePlanetHistory,
      planetHistoryOpen,
      syncSelectedPlanetFromItem,
      syncShowcaseEntityUrl,
      pushBridgeDebug,
    ],
  )

  /**
   * Toàn cảnh Hệ Mặt Trời: bỏ focus thiên thể (cảnh tự bay camera ra khung cả 8 quỹ đạo).
   * Thoát bằng cách chọn một thiên thể bất kỳ (nhãn / thân hành tinh, Danh mục, panel tổng quan).
   */
  const openSolarOverview = useCallback(() => {
    if (useShowcaseStore.getState().storyTourActive) return
    if (isSolarOverviewEntityId(showcaseActiveItemId) && !planetHistoryOpen) {
      // Đang ở toàn cảnh (có thể đã xoay / zoom) → chỉ bay lại khung chuẩn.
      useShowcaseStore.getState().requestOverviewReframe()
      return
    }
    setEarthHistoryOpen(false)
    if (planetHistoryOpen) closePlanetHistory()
    setShowcaseActiveItemId(EXPLORE_SOLAR_OVERVIEW_ENTITY_ID)
    activeEntityUrlRef.current = EXPLORE_SOLAR_OVERVIEW_ENTITY_ID
    setSelectedSolarPlanetIndex(null)
    syncShowcaseEntityUrl(EXPLORE_SOLAR_OVERVIEW_ENTITY_ID)
    pushBridgeDebug('open solar overview')
  }, [
    showcaseActiveItemId,
    setEarthHistoryOpen,
    planetHistoryOpen,
    closePlanetHistory,
    setShowcaseActiveItemId,
    setSelectedSolarPlanetIndex,
    syncShowcaseEntityUrl,
    pushBridgeDebug,
  ])

  const handleShowcaseCameraSettled = useCallback(
    (sph: ShowcaseCameraSpherical) => {
      if (useShowcaseStore.getState().storyTourActive) return
      if (showcaseCameraUrlTimerRef.current) clearTimeout(showcaseCameraUrlTimerRef.current)
      showcaseCameraUrlTimerRef.current = setTimeout(() => {
        showcaseCameraUrlTimerRef.current = null
        if (typeof window === 'undefined') return
        const next = new URLSearchParams(window.location.search)
        const dist = sph.distance.toFixed(2)
        const az = sph.az.toFixed(1)
        const el = sph.el.toFixed(1)
        if (next.get('dist') === dist && next.get('az') === az && next.get('el') === el) {
          return
        }
        const entityId = activeEntityUrlRef.current?.trim()
        if (entityId) next.set('entity', entityId)
        next.set('dist', dist)
        next.set('az', az)
        next.set('el', el)
        const updated = next.toString()
        if (updated === lastCameraQueryRef.current) return
        lastCameraQueryRef.current = updated
        window.history.replaceState(null, '', `${pathname}?${updated}`)
      }, 280)
    },
    [pathname],
  )

  useEffect(() => {
    if (useShowcaseStore.getState().storyTourActive) return
    const entityParam = searchParams.get('entity')?.trim()
    if (!entityParam) return
    if (getNasaCatalogItemById(entityParam)) {
      setShowcaseActiveItemId(entityParam)
      syncSelectedPlanetFromItem(entityParam)
    }
  }, [searchParams, setShowcaseActiveItemId, syncSelectedPlanetFromItem])

  useEffect(() => {
    if (exploreView !== 'solar') return
    if (earthHistoryOpen || planetHistoryOpen || searchParams.get('history') === '1') return
    /** `?stage=` đang được useExploreModeState chuyển sang Lịch sử sâu Trái Đất — đừng ghi đè URL. */
    if (searchParams.get('stage')) return
    if (useShowcaseStore.getState().storyTourActive) return

    const entityParam = searchParams.get('entity')?.trim()
    if (entityParam && entityParam !== showcaseActiveItemId) return

    const next = new URLSearchParams(searchParams.toString())
    next.set('view', 'solar')
    next.set('mode', 'showcase')
    if (showcaseActiveItemId) {
      next.set('entity', showcaseActiveItemId)
      const item = getNasaCatalogItemById(showcaseActiveItemId)
      if (item?.group) next.set('group', item.group)
      // Toàn cảnh không thuộc nhóm danh mục nào — bỏ `group` của thiên thể trước.
      else if (isSolarOverviewEntityId(showcaseActiveItemId)) next.delete('group')
    }
    next.delete('stage')
    next.delete('target')
    for (const key of ['history', 'beat', 'pin'] as const) {
      const v = searchParams.get(key)
      if (v) next.set(key, v)
    }
    const updated = next.toString()
    if (updated === searchParams.toString()) return
    router.replace(`${pathname}?${updated}`, { scroll: false })
  }, [pathname, router, searchParams, showcaseActiveItemId, earthHistoryOpen, planetHistoryOpen, exploreView])

  return {
    initialShowcaseSpherical,
    planetAccent,
    syncSelectedPlanetFromItem,
    handleShowcaseEntityClicked,
    handleShowcaseCameraSettled,
    openSolarOverview,
  }
}
