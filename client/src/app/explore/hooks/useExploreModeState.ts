'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  parseExploreView,
  buildExploreHref,
  mergeExplorePreservedParams,
  normalizeSkyTargetId,
  EXPLORE_SOLAR_OVERVIEW_ENTITY_ID,
  isSolarOverviewEntityId,
} from '@/features/explore/public'
import { useShowcaseStore } from '@/features/content3d/showcase/public'
import { DEFAULT_WESTERN_SKY_TARGET_ID } from '@/features/explore/public'
import type { ExploreSceneMode } from './types'

const DEFAULT_SKY_TARGET = DEFAULT_WESTERN_SKY_TARGET_ID
const EARTH_HISTORY_ENTITY_ID = 'planet-earth'

export function useExploreModeState() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const exploreView = useMemo(
    () => parseExploreView(searchParams.get('view')),
    [searchParams],
  )

  const stageParam = searchParams.get('stage')
  const stageTime = stageParam != null ? parseFloat(stageParam) : null
  const bridgeDebugOn = searchParams.get('bridgeDebug') === '1'

  const historyEntityFromUrl = useMemo(() => {
    const e = searchParams.get('entity')?.trim()
    if (searchParams.get('history') === '1' && e) return e
    return null
  }, [searchParams])

  /** Mở Lịch sử sâu ngay khi bấm — tránh race với URL sync trước khi `?history=1` kịp apply. */
  const [planetHistoryPendingId, setPlanetHistoryPendingId] = useState<string | null>(null)

  const planetHistoryEntityId = historyEntityFromUrl ?? planetHistoryPendingId
  const planetHistoryOpen = planetHistoryEntityId != null

  const targetFromUrl = useMemo(() => {
    if (exploreView !== 'sky') {
      const t = searchParams.get('target')?.trim()
      return t || null
    }
    return normalizeSkyTargetId(searchParams.get('target'))
  }, [searchParams, exploreView])

  const entityFromUrl = useMemo(() => {
    const e = searchParams.get('entity')?.trim() || null
    // Chuẩn hoá biến thể chữ hoa (`?entity=Overview`) về mã toàn cảnh chuẩn.
    return e && isSolarOverviewEntityId(e) ? EXPLORE_SOLAR_OVERVIEW_ENTITY_ID : e
  }, [searchParams])

  /** Mở trang thẳng vào Toàn cảnh (reload / link chia sẻ): khởi tạo state đúng ngay khung đầu, khỏi bay qua Trái Đất. */
  const openedInOverview = exploreView === 'solar' && isSolarOverviewEntityId(searchParams.get('entity'))

  /**
   * Chế độ Earth cũ (`?stage=` → ExploreEarthOverlay) đã gộp vào Lịch sử sâu Trái Đất:
   * `?stage=<Ma>` được chuyển thành `?history=1&entity=planet-earth&stage=<Ma>` (effect bên dưới) và
   * useExplorePlanetHistoryMode chọn beat gần nhất theo tuổi. State giữ lại để không đổi API của trang.
   */
  const [earthHistoryOpen, setEarthHistoryOpen] = useState(false)
  const [showcaseMenuOpen, setShowcaseMenuOpen] = useState(false)
  const [showcaseActiveItemId, setShowcaseActiveItemId] = useState(() =>
    openedInOverview ? EXPLORE_SOLAR_OVERVIEW_ENTITY_ID : 'planet-earth',
  )
  const [skyActiveTargetId, setSkyActiveTargetId] = useState(DEFAULT_SKY_TARGET)
  /** Sao/hành tinh chọn tạm trên canvas — không thay chòm đang ghim từ HUD. */
  const [skySceneHighlightId, setSkySceneHighlightId] = useState<string | null>(null)
  const [selectedSolarPlanetIndex, setSelectedSolarPlanetIndex] = useState<number | null>(() =>
    openedInOverview ? null : 2,
  )

  /** `?stage=` (link cũ, agent tool, bài học) → mở Lịch sử sâu Trái Đất tại mốc gần nhất. */
  const legacyStageRedirect =
    stageParam != null && stageParam !== '' && Number.isFinite(stageTime) && !historyEntityFromUrl

  useEffect(() => {
    if (!legacyStageRedirect) return
    setPlanetHistoryPendingId(EARTH_HISTORY_ENTITY_ID)
    setShowcaseActiveItemId(EARTH_HISTORY_ENTITY_ID)
    const next = new URLSearchParams(searchParams.toString())
    next.set('view', 'solar')
    next.set('entity', EARTH_HISTORY_ENTITY_ID)
    next.set('history', '1')
    next.delete('target')
    next.delete('beat')
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }, [legacyStageRedirect, pathname, router, searchParams])

  useEffect(() => {
    if (historyEntityFromUrl) {
      setPlanetHistoryPendingId(null)
    }
    if (historyEntityFromUrl) {
      setShowcaseActiveItemId(historyEntityFromUrl)
    }
    if (entityFromUrl && exploreView === 'solar' && !useShowcaseStore.getState().storyTourActive) {
      setShowcaseActiveItemId(entityFromUrl)
    }
    if (targetFromUrl && exploreView === 'sky') {
      setSkyActiveTargetId(targetFromUrl)
      setSkySceneHighlightId(null)
    }
  }, [stageParam, historyEntityFromUrl, entityFromUrl, targetFromUrl, exploreView])

  useEffect(() => {
    if (exploreView !== 'sky') return
    const hasSolarNoise =
      searchParams.get('entity') ||
      searchParams.get('mode') ||
      searchParams.get('group') ||
      searchParams.get('dist') ||
      searchParams.get('history')
    const rawTarget = searchParams.get('target')
    const normalized = normalizeSkyTargetId(rawTarget)
    const targetMismatch = rawTarget && rawTarget !== normalized
    if (!hasSolarNoise && !targetMismatch && searchParams.get('view') === 'sky') return
    router.replace(
      mergeExplorePreservedParams(
        // Mã cần chuẩn hoá (moon-luna → planet-moon): dùng mã đã chuẩn hoá, không phải state cũ (Lạp Hộ mặc định).
        buildExploreHref({ view: 'sky', targetId: targetMismatch ? normalized : skyActiveTargetId }),
        searchParams,
      ),
      { scroll: false },
    )
  }, [exploreView, pathname, router, searchParams, skyActiveTargetId])

  const sceneMode: ExploreSceneMode =
    exploreView === 'sky'
      ? 'showcase'
      : earthHistoryOpen
        ? 'earth'
        : planetHistoryOpen
          ? 'planet-history'
          : 'showcase'

  const activeTargetId = exploreView === 'sky' ? skyActiveTargetId : showcaseActiveItemId

  /** Toàn cảnh Hệ Mặt Trời (`?entity=overview`): cảnh không focus thiên thể, panel trái hiện tổng quan. */
  const solarOverviewActive =
    exploreView === 'solar' && !planetHistoryOpen && isSolarOverviewEntityId(showcaseActiveItemId)

  const openPlanetHistory = useCallback(
    (entityId: string, focus?: { beatId?: number; pinId?: string }) => {
      const id = String(entityId || '').trim()
      if (!id) return
      setEarthHistoryOpen(false)
      setPlanetHistoryPendingId(id)
      setShowcaseActiveItemId(id)
      const next = new URLSearchParams(searchParams.toString())
      next.set('view', 'solar')
      next.set('entity', id)
      next.set('history', '1')
      next.delete('stage')
      next.delete('target')
      if (focus?.beatId != null && Number.isFinite(focus.beatId)) {
        next.set('beat', String(Math.round(focus.beatId)))
      } else {
        next.delete('beat')
      }
      if (focus?.pinId?.trim()) next.set('pin', focus.pinId.trim())
      else next.delete('pin')
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const closePlanetHistory = useCallback(() => {
    setPlanetHistoryPendingId(null)
    const next = new URLSearchParams(searchParams.toString())
    next.delete('history')
    next.delete('beat')
    next.delete('pin')
    next.delete('stage')
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }, [pathname, router, searchParams])

  const setPlanetHistoryOpen = useCallback(
    (open: boolean) => {
      if (!open) closePlanetHistory()
    },
    [closePlanetHistory],
  )

  return {
    pathname,
    router,
    searchParams,
    exploreView,
    activeTargetId,
    stageTime,
    bridgeDebugOn,
    earthHistoryOpen,
    setEarthHistoryOpen,
    planetHistoryOpen,
    setPlanetHistoryOpen,
    planetHistoryEntityId,
    showcaseMenuOpen,
    setShowcaseMenuOpen,
    showcaseActiveItemId,
    setShowcaseActiveItemId,
    skyActiveTargetId,
    setSkyActiveTargetId,
    skySceneHighlightId,
    setSkySceneHighlightId,
    selectedSolarPlanetIndex,
    setSelectedSolarPlanetIndex,
    sceneMode,
    solarOverviewActive,
    openPlanetHistory,
    closePlanetHistory,
  }
}
