'use client'

import { useSkyEventStore } from '@/components/3d/sky/skyEventStore'
import { useCallback } from 'react'
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useAuthStore } from '@/features/auth/public'
import {
  dispatchExplorePassportChanged,
  markPassportSkyTarget,
  buildExploreHref,
  EXPLORE_SOLAR_ONLY_PARAMS,
  isSkyOnlyTarget,
  mergeExplorePreservedParams,
  type ExploreView,
  formatObserverTimeParam,
  skyTimeForPreset,
  type SkyTimePreset,
  normalizeSkyTargetId,
  SKY_FREE_LOOK_TARGET_ID,
  resolveObserverTimeZoneFromParams,
  resolveSkyLocationFromParams,
  resolveSkyTimePreset,
  saveSkyLocation,
  skyLocationToParams,
  SKY_LOCATION_PARAM_KEYS,
  type SkyLocation,
} from '@/features/explore/public'
import type { AstronomyCalendarEvent } from '@/features/astronomy-calendar/types'

type Args = {
  pathname: string
  router: AppRouterInstance
  searchParams: URLSearchParams
  setShowcaseActiveItemId: (id: string) => void
  setSkyActiveTargetId: (id: string) => void
  setSkySceneHighlightId: (id: string | null) => void
  setEarthHistoryOpen: (open: boolean) => void
  closePlanetHistory: () => void
}

export function useExploreViewNavigation({
  pathname,
  router,
  searchParams,
  setShowcaseActiveItemId,
  setSkyActiveTargetId,
  setSkySceneHighlightId,
  setEarthHistoryOpen,
  closePlanetHistory,
}: Args) {
  const replaceExploreUrl = useCallback(
    (href: string) => {
      router.replace(mergeExplorePreservedParams(href, searchParams), { scroll: false })
    },
    [router, searchParams],
  )

  const navigateExploreView = useCallback(
    (view: ExploreView, targetId?: string | null) => {
      setEarthHistoryOpen(false)
      closePlanetHistory()
      const tid = String(targetId || '').trim()
      if (view === 'sky') {
        if (tid) setSkyActiveTargetId(tid)
        replaceExploreUrl(buildExploreHref({ view: 'sky', targetId: tid || undefined }))
        return
      }
      if (tid && !isSkyOnlyTarget(tid)) {
        setShowcaseActiveItemId(tid)
        if (tid.startsWith('planet-') || tid.startsWith('moon-') || tid.startsWith('sc-')) {
          replaceExploreUrl(buildExploreHref({ view: 'solar', entityId: tid }))
          return
        }
      }
      if (tid && isSkyOnlyTarget(tid)) {
        replaceExploreUrl(buildExploreHref({ view: 'solar', entityId: 'planet-earth' }))
        return
      }
      replaceExploreUrl(buildExploreHref({ view: 'solar', entityId: tid || undefined }))
    },
    [
      replaceExploreUrl,
      setShowcaseActiveItemId,
      setSkyActiveTargetId,
      setEarthHistoryOpen,
      closePlanetHistory,
    ],
  )

  const selectSkyTarget = useCallback(
    (targetId: string) => {
      const id = String(targetId || '').trim()
      if (!id) return
      useSkyEventStore.getState().setEvent(null)
      setSkySceneHighlightId(null)
      setSkyActiveTargetId(id)
      markPassportSkyTarget(useAuthStore.getState().user?.id ?? null, id)
      dispatchExplorePassportChanged()
      replaceExploreUrl(buildExploreHref({ view: 'sky', targetId: id }))
    },
    [replaceExploreUrl, setSkyActiveTargetId, setSkySceneHighlightId],
  )

  /** Bỏ chọn: nhìn tự do, không ghim chòm / sao / hành tinh nào. */
  const clearSkyTarget = useCallback(() => {
    useSkyEventStore.getState().setEvent(null)
    setSkySceneHighlightId(null)
    setSkyActiveTargetId(SKY_FREE_LOOK_TARGET_ID)
    replaceExploreUrl(buildExploreHref({ view: 'sky', targetId: SKY_FREE_LOOK_TARGET_ID }))
  }, [replaceExploreUrl, setSkyActiveTargetId, setSkySceneHighlightId])

  const pickSkySceneObject = useCallback(
    (pickedId: string) => {
      const id = String(pickedId || '').trim()
      if (!id) return
      setSkySceneHighlightId(id)
    },
    [setSkySceneHighlightId],
  )

  const openSkyForEntity = useCallback(
    (entityId: string) => {
      navigateExploreView('sky', entityId)
    },
    [navigateExploreView],
  )

  const openSolarForTarget = useCallback(
    (targetId: string, solarEntityId?: string | null) => {
      const bodyId = String(solarEntityId || targetId || '').trim()
      if (!bodyId) return
      navigateExploreView('solar', bodyId)
    },
    [navigateExploreView],
  )

  const setSkyTimePreset = useCallback(
    (preset: SkyTimePreset) => {
      const next = new URLSearchParams(searchParams.toString())
      if (preset === 'live') {
        next.delete('time')
      } else {
        const tz = resolveObserverTimeZoneFromParams(searchParams)
        const place = resolveSkyLocationFromParams(searchParams)
        next.set('time', formatObserverTimeParam(skyTimeForPreset(preset, new Date(), tz, place)))
      }
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [searchParams, pathname, router],
  )

  /** Đổi nơi quan sát: lưu localStorage + ghi URL; giữ buổi Sáng/Chiều/Tối theo giờ địa phương mới. */
  const setSkyLocation = useCallback(
    (loc: SkyLocation) => {
      saveSkyLocation(loc)
      const next = new URLSearchParams(searchParams.toString())
      for (const k of SKY_LOCATION_PARAM_KEYS) next.delete(k)
      for (const [k, v] of Object.entries(skyLocationToParams(loc))) next.set(k, v)
      next.set('view', 'sky')
      const preset = resolveSkyTimePreset(searchParams)
      if (preset !== 'live') {
        next.set('time', formatObserverTimeParam(skyTimeForPreset(preset, new Date(), loc.timeZone, loc)))
      }
      for (const k of EXPLORE_SOLAR_ONLY_PARAMS) next.delete(k)
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [searchParams, pathname, router],
  )

  const jumpToSkyEvent = useCallback(
    (event: Pick<
      AstronomyCalendarEvent,
      'exploreTarget' | 'exploreView' | 'peakAt' | 'startAt' | 'lessonHref'
    > &
      Partial<Pick<AstronomyCalendarEvent, 'id' | 'titleVi' | 'type' | 'observing'>>) => {
      if (event.lessonHref && !event.exploreTarget) {
        router.push(event.lessonHref)
        return
      }

      if (event.exploreView === 'solar' && event.exploreTarget) {
        navigateExploreView('solar', event.exploreTarget)
        return
      }

      // Giờ ngắm đẹp nhất tại nơi quan sát (API đã tính: điểm phát xạ cao, trời tối) — không phải giờ cực đại
      // (cực đại có thể rơi lúc điểm phát xạ còn sát chân trời → bấm vào chẳng thấy gì).
      const obs = event.observing ?? null
      const visual = (obs?.visual ?? null) as
        | { at?: string | null; radiantRaDeg?: number; radiantDecDeg?: number; zhr?: number }
        | null
      const peakRaw = obs?.best?.at || visual?.at || event.peakAt || event.startAt
      const peakAt = peakRaw ? new Date(peakRaw) : null

      useSkyEventStore.getState().setEvent(
        event.titleVi
          ? {
              id: event.id ?? event.titleVi,
              titleVi: event.titleVi,
              type: event.type ?? 'other',
              atIso: peakAt ? peakAt.toISOString() : null,
              bestLabelVi: obs?.best?.labelVi ?? null,
              directionVi: obs?.direction?.labelVi ?? null,
              howToWatchVi: obs?.howToWatchVi ?? null,
              radiantRaDeg: typeof visual?.radiantRaDeg === 'number' ? visual.radiantRaDeg : undefined,
              radiantDecDeg: typeof visual?.radiantDecDeg === 'number' ? visual.radiantDecDeg : undefined,
              zhr: typeof visual?.zhr === 'number' ? visual.zhr : undefined,
            }
          : null,
      )

      const next = new URLSearchParams(searchParams.toString())
      next.set('view', 'sky')

      if (event.exploreTarget) {
        const tid = normalizeSkyTargetId(event.exploreTarget)
        setSkySceneHighlightId(null)
        setSkyActiveTargetId(tid)
        next.set('target', tid)
      }

      if (peakAt && !Number.isNaN(peakAt.getTime())) {
        next.set('time', formatObserverTimeParam(peakAt))
      }

      for (const k of EXPLORE_SOLAR_ONLY_PARAMS) next.delete(k)

      const qs = next.toString()
      replaceExploreUrl(qs ? `${pathname}?${qs}` : pathname)
    },
    [
      router,
      searchParams,
      pathname,
      replaceExploreUrl,
      navigateExploreView,
      setSkyActiveTargetId,
      setSkySceneHighlightId,
    ],
  )

  return {
    navigateExploreView,
    selectSkyTarget,
    clearSkyTarget,
    pickSkySceneObject,
    openSkyForEntity,
    openSolarForTarget,
    setSkyTimePreset,
    setSkyLocation,
    jumpToSkyEvent,
  }
}
