'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useAuthStore } from '@/features/auth/public'
import { useShowcaseStore } from '@/features/content3d/showcase/public'
import { useExploreModeState } from './useExploreModeState'
import { useExploreShowcaseCatalog } from './useExploreShowcaseCatalog'
import { useExploreEarthMode } from './useExploreEarthMode'
import { useExplorePlanetHistoryMode } from './useExplorePlanetHistoryMode'
import { useExploreRewards } from './useExploreRewards'
import { useExploreLearningBridge } from './useExploreLearningBridge'
import { useExploreShowcaseNav } from './useExploreShowcaseNav'
import { useExploreShowcaseGamification } from './useExploreShowcaseGamification'
import { useActiveEntityDeepHistoryAvailable } from './useActiveEntityDeepHistoryAvailable'
import { useExplorePassport } from './useExplorePassport'
import { useExploreSkyCatalog } from './useExploreSkyCatalog'
import { useExploreViewNavigation } from './useExploreViewNavigation'
import { useExploreSkyObserver } from './useExploreSkyObserver'
import { useExploreSurfaceAnchors } from './useExploreSurfaceAnchors'
import { useSkyWeather } from '@/features/astronomy-calendar/public'
import { expandVisibleOrbitEntitiesForFocus } from '@/features/content3d/showcase/public'
import {
  formatObserverTimeParam,
  parseObserverTimeParam,
  preloadHipBrightCatalog,
  EXPLORE_SOLAR_ONLY_PARAMS,
  EXPLORE_SOLAR_OVERVIEW_ENTITY_ID,
  isConstellationTargetId,
  resolveSolarEntityIdForTarget,
  skyLocationToParams,
} from '@/features/explore/public'

/** Composes explore orchestration hooks — keeps `page.tsx` thin. */
export function useExplorePage() {
  const user = useAuthStore((s) => s.user)
  const userId = user?.id

  const mode = useExploreModeState()

  useEffect(() => {
    preloadHipBrightCatalog()
  }, [])

  const skyObserver = useExploreSkyObserver(mode.searchParams)
  const skyWeatherState = useSkyWeather(
    skyObserver.observer.latDeg,
    skyObserver.observer.lonDeg,
    mode.exploreView === 'sky',
  )

  /** Chuẩn hóa `?time=` hỏng (`+07:00` → space) thành ISO UTC để parse ổn định. */
  useEffect(() => {
    if (mode.exploreView !== 'sky') return
    const timeRaw = mode.searchParams.get('time')
    if (!timeRaw) return
    const parsed = parseObserverTimeParam(timeRaw)
    if (!parsed) return
    const canonical = formatObserverTimeParam(parsed)
    if (timeRaw === canonical) return

    const next = new URLSearchParams(mode.searchParams.toString())
    next.set('time', canonical)
    const qs = next.toString()
    const href = qs ? `${mode.pathname}?${qs}` : mode.pathname
    const current = `${mode.pathname}?${mode.searchParams.toString()}`
    if (href !== current) mode.router.replace(href, { scroll: false })
  }, [mode.exploreView, mode.pathname, mode.router, mode.searchParams])

  useEffect(() => {
    if (mode.exploreView !== 'sky') return
    if (!skyObserver.observerResolved) return

    const sp = mode.searchParams
    if (sp.get('lat') && sp.get('lon')) return

    // URL chưa có nơi quan sát (hoặc chỉ có `?site=`) → ghi đủ site/lat/lon/bortle/tz để link chia sẻ được.
    const next = new URLSearchParams(sp.toString())
    next.set('view', 'sky')
    for (const [k, v] of Object.entries(skyLocationToParams(skyObserver.skyLocation))) {
      if (!next.get(k)) next.set(k, v)
    }
    // Giữ `target` trên URL (state có thể chưa kịp đồng bộ ở lần render đầu).
    if (!next.get('target') && mode.skyActiveTargetId) next.set('target', mode.skyActiveTargetId)
    for (const k of EXPLORE_SOLAR_ONLY_PARAMS) next.delete(k)

    const qs = next.toString()
    const nextHref = qs ? `${mode.pathname}?${qs}` : mode.pathname
    const currentHref = `${mode.pathname}?${sp.toString()}`
    if (nextHref === currentHref) return

    mode.router.replace(nextHref, { scroll: false })
  }, [
    mode.exploreView,
    mode.pathname,
    mode.router,
    mode.searchParams,
    mode.skyActiveTargetId,
    skyObserver.observerResolved,
    skyObserver.skyLocation,
  ])

  const sky = useExploreSkyCatalog(mode.skyActiveTargetId)
  const catalog = useExploreShowcaseCatalog(mode.planetHistoryEntityId)

  useExploreEarthMode(mode.earthHistoryOpen, mode.planetHistoryOpen, mode.stageTime)

  const planet = useExplorePlanetHistoryMode(
    mode.planetHistoryOpen,
    mode.planetHistoryEntityId,
    mode.searchParams,
    mode.closePlanetHistory,
  )

  const bridgeEntityId = useMemo(() => {
    if (mode.exploreView === 'sky') {
      if (isConstellationTargetId(mode.skyActiveTargetId)) return mode.skyActiveTargetId
      const solar = resolveSolarEntityIdForTarget(sky.activeSkyTarget)
      return solar || mode.skyActiveTargetId
    }
    // Toàn cảnh không phải thiên thể: không tải liên kết bài học / quiz, không ghi "Khám phá mới".
    if (mode.solarOverviewActive) return ''
    return mode.showcaseActiveItemId
  }, [
    mode.exploreView,
    mode.showcaseActiveItemId,
    mode.skyActiveTargetId,
    mode.solarOverviewActive,
    sky.activeSkyTarget,
  ])

  const activeResolved = useMemo(
    () => catalog.resolvedCatalog.find((i) => i.id === bridgeEntityId) ?? null,
    [catalog.resolvedCatalog, bridgeEntityId],
  )

  const activeOrbitEntity = useMemo(
    () => catalog.mergedOrbitEntities.find((e) => e.id === bridgeEntityId) ?? null,
    [catalog.mergedOrbitEntities, bridgeEntityId],
  )

  const activeContentRow = useMemo(
    () => catalog.showcaseContent.find((r) => r.entityId === bridgeEntityId) ?? null,
    [catalog.showcaseContent, bridgeEntityId],
  )

  const viewNav = useExploreViewNavigation({
    pathname: mode.pathname,
    router: mode.router,
    searchParams: mode.searchParams,
    setShowcaseActiveItemId: mode.setShowcaseActiveItemId,
    setSkyActiveTargetId: mode.setSkyActiveTargetId,
    setSkySceneHighlightId: mode.setSkySceneHighlightId,
    setEarthHistoryOpen: mode.setEarthHistoryOpen,
    closePlanetHistory: mode.closePlanetHistory,
  })

  const handleSkyScenePick = useCallback(
    (pickedId: string) => {
      const id = String(pickedId || '').trim()
      if (!id) return
      // Sao lẻ: đánh dấu sao, giữ chòm đang xem. Hành tinh / chòm khác: chuyển sang đối tượng đó.
      // (Trước đây đang ghim chòm thì bấm hành tinh / chòm khác bị bỏ qua — "bấm không được".)
      if (id.startsWith('star-hip-') && isConstellationTargetId(mode.skyActiveTargetId)) {
        viewNav.pickSkySceneObject(id)
        return
      }
      if (id === mode.skyActiveTargetId) {
        // Đang đánh dấu một sao trong chòm → về lại chòm; không thì chạm lại lần nữa = bỏ chọn.
        if (mode.skySceneHighlightId) mode.setSkySceneHighlightId(null)
        else viewNav.clearSkyTarget()
        return
      }
      viewNav.selectSkyTarget(id)
    },
    [mode.skyActiveTargetId, mode.skySceneHighlightId, viewNav],
  )

  const bridge = useExploreLearningBridge({
    userId,
    bridgeDebugOn: mode.bridgeDebugOn,
    earthHistoryOpen: mode.earthHistoryOpen,
    planetHistoryOpen: mode.planetHistoryOpen,
    exploreView: mode.exploreView,
    activeTargetId: mode.solarOverviewActive ? '' : mode.activeTargetId,
    bridgeEntityId,
    activeSkyTarget: sky.activeSkyTarget,
    skyTargets: sky.skyTargets,
    modules: planet.modules,
    concepts: planet.concepts,
    activeContentRow,
    activeResolved,
    activeOrbitEntity,
    resolvedCatalog: catalog.resolvedCatalog,
  })

  const rewards = useExploreRewards(userId)
  const showcaseGamification = useExploreShowcaseGamification(userId)
  const explorePassport = useExplorePassport(userId)
  const storyTourAllowOrbitIds = useShowcaseStore((s) => s.storyTourAllowOrbitIds)
  const activeEntityHasDeepHistory = useActiveEntityDeepHistoryAvailable(
    mode.solarOverviewActive ? '' : mode.showcaseActiveItemId,
  )

  // Quỹ đạo chưa mở bằng gem bị ẩn — nhưng thiên thể đang chọn (từ Danh mục, link, panel) và hệ hành tinh
  // của nó luôn được vẽ tạm. Trước đây chỉ story tour được mở rộng → người đã đăng nhập chọn vệ tinh/tàu
  // chưa mở khóa (vd. Miranda) thì cảnh trống trơn, camera không có gì để bay tới.
  const focusEntityId = mode.solarOverviewActive ? null : mode.showcaseActiveItemId
  const visibleOrbitEntities = useMemo(() => {
    const gated = showcaseGamification.filterOrbits(catalog.mergedOrbitEntities)
    if (!focusEntityId && !storyTourAllowOrbitIds.length) return gated
    return expandVisibleOrbitEntitiesForFocus(
      catalog.mergedOrbitEntities,
      gated,
      focusEntityId,
      storyTourAllowOrbitIds,
    )
  }, [catalog.mergedOrbitEntities, showcaseGamification, storyTourAllowOrbitIds, focusEntityId])

  const nav = useExploreShowcaseNav({
    pathname: mode.pathname,
    router: mode.router,
    searchParams: mode.searchParams,
    exploreView: mode.exploreView,
    showcaseActiveItemId: mode.showcaseActiveItemId,
    setShowcaseActiveItemId: mode.setShowcaseActiveItemId,
    setEarthHistoryOpen: mode.setEarthHistoryOpen,
    closePlanetHistory: mode.closePlanetHistory,
    selectedSolarPlanetIndex: mode.selectedSolarPlanetIndex,
    setSelectedSolarPlanetIndex: mode.setSelectedSolarPlanetIndex,
    activeResolved,
    planetHistoryOpen: mode.planetHistoryOpen,
    earthHistoryOpen: mode.earthHistoryOpen,
    planetBeatAccent: planet.planetBeatAccent,
    pushBridgeDebug: bridge.pushBridgeDebug,
  })

  const surfaceAnchors = useExploreSurfaceAnchors({
    enabled:
      mode.exploreView === 'solar' &&
      !mode.planetHistoryOpen &&
      !mode.earthHistoryOpen &&
      !mode.solarOverviewActive,
    bodyId: mode.showcaseActiveItemId,
    searchParams: mode.searchParams,
    pathname: mode.pathname,
    router: mode.router,
  })

  // Vào Toàn cảnh bằng bất kỳ đường nào (URL, chuyển từ La bàn chòm sao…) → bỏ chọn hành tinh (accent, cảnh).
  const { solarOverviewActive, setSelectedSolarPlanetIndex } = mode
  useEffect(() => {
    if (solarOverviewActive) setSelectedSolarPlanetIndex(null)
  }, [solarOverviewActive, setSelectedSolarPlanetIndex])

  const { openSolarOverview: openSolarOverviewInSolar } = nav
  const { navigateExploreView } = viewNav
  /** Nút "Toàn cảnh" / phím O. Đang ở La bàn chòm sao thì chuyển view rồi vào toàn cảnh. */
  const openSolarOverview = useCallback(() => {
    if (mode.exploreView !== 'solar') {
      navigateExploreView('solar', EXPLORE_SOLAR_OVERVIEW_ENTITY_ID)
      return
    }
    openSolarOverviewInSolar()
  }, [mode.exploreView, navigateExploreView, openSolarOverviewInSolar])

  return {
    user,
    activeEntityHasDeepHistory,
    ...surfaceAnchors,
    ...mode,
    ...skyObserver,
    skyWeather: skyWeatherState.data,
    skyWeatherLoading: skyWeatherState.loading,
    ...sky,
    ...viewNav,
    handleSkyScenePick,
    skySceneHighlightId: mode.skySceneHighlightId,
    clearSkySceneHighlight: () => mode.setSkySceneHighlightId(null),
    ...catalog,
    ...planet,
    ...bridge,
    ...rewards,
    ...showcaseGamification,
    ...explorePassport,
    visibleOrbitEntities,
    ...nav,
    openSolarOverview,
    bridgeEntityId,
    activeResolved,
    activeOrbitEntity,
    activeContentRow,
  }
}

export type ExplorePageModel = ReturnType<typeof useExplorePage>
