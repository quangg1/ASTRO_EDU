'use client'

import { useEffect, useMemo, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { usePlanetNarrativeStore } from '@/features/content3d/narrative/public'
import { nearestBeatIndexByMa } from '@/features/content3d/earth/public'
import { resolveLessonsForNarrativeEntity } from '@/features/content3d/showcase/public'
import { useLearningPath } from '@/features/learning-path/public'
import type { ReadonlyURLSearchParams } from 'next/navigation'

export function useExplorePlanetHistoryMode(
  planetHistoryOpen: boolean,
  planetHistoryEntityId: string | null,
  searchParams: ReadonlyURLSearchParams,
  closePlanetHistory: () => void,
) {
  const loadPlanetNarrative = usePlanetNarrativeStore((s) => s.loadForEntity)
  const narrativeLoading = usePlanetNarrativeStore((s) => s.loading)
  const narrativeBeats = usePlanetNarrativeStore((s) => s.beats)
  const linkedLessonIds = usePlanetNarrativeStore((s) => s.linkedLessonIds)
  const currentBeatId = usePlanetNarrativeStore((s) => s.currentBeat.id)
  const focusBeatAndSite = usePlanetNarrativeStore((s) => s.focusBeatAndSite)
  const planetBeatAccent = usePlanetNarrativeStore((s) => s.currentBeat.accentColor)
  const appliedHistoryFocusRef = useRef<string | null>(null)
  const historyLoadStartedRef = useRef(false)
  const { modules, concepts } = useLearningPath()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!planetHistoryOpen || !planetHistoryEntityId) {
      historyLoadStartedRef.current = false
      return
    }
    appliedHistoryFocusRef.current = null
    historyLoadStartedRef.current = true
    void loadPlanetNarrative(planetHistoryEntityId)
  }, [planetHistoryOpen, planetHistoryEntityId, loadPlanetNarrative])

  useEffect(() => {
    if (!planetHistoryOpen || !planetHistoryEntityId || !historyLoadStartedRef.current) return
    if (narrativeLoading) return
    const store = usePlanetNarrativeStore.getState()
    if (store.entityId !== planetHistoryEntityId) return
    if (store.loading) return
    if (narrativeBeats.length > 0) return
    closePlanetHistory()
  }, [
    planetHistoryOpen,
    planetHistoryEntityId,
    narrativeLoading,
    narrativeBeats.length,
    closePlanetHistory,
  ])

  useEffect(() => {
    if (!planetHistoryOpen || narrativeLoading || narrativeBeats.length === 0) return
    const beatRaw = searchParams.get('beat')
    const pinRaw = searchParams.get('pin')?.trim() || null
    const stageRaw = searchParams.get('stage')
    const key = `${planetHistoryEntityId}:${beatRaw ?? ''}:${pinRaw ?? ''}:${stageRaw ?? ''}`
    if (appliedHistoryFocusRef.current === key) return
    if (beatRaw == null) {
      // Deep-link cũ `?stage=<Ma>` (Earth): chọn mốc gần nhất theo tuổi rồi đổi URL sang `beat=`.
      const stageMa = stageRaw != null ? parseFloat(stageRaw) : NaN
      if (planetHistoryEntityId !== 'planet-earth' || !Number.isFinite(stageMa)) {
        appliedHistoryFocusRef.current = key
        return
      }
      const store = usePlanetNarrativeStore.getState()
      if (store.entityId !== planetHistoryEntityId) return
      appliedHistoryFocusRef.current = key
      const idx = nearestBeatIndexByMa(
        store.beats.map((b) => b.timeMa),
        stageMa,
      )
      const target = store.beats[idx]
      if (!target) return
      store.setBeatIndex(idx)
      const next = new URLSearchParams(searchParams.toString())
      next.delete('stage')
      next.set('beat', String(target.id))
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
      return
    }
    const beatId = parseInt(beatRaw, 10)
    if (!Number.isFinite(beatId)) return
    focusBeatAndSite(beatId, pinRaw)
    appliedHistoryFocusRef.current = key
  }, [
    planetHistoryOpen,
    planetHistoryEntityId,
    narrativeLoading,
    narrativeBeats.length,
    searchParams,
    focusBeatAndSite,
    router,
    pathname,
  ])

  const planetHistoryLessonLinks = useMemo(() => {
    if (!planetHistoryEntityId) return []
    return resolveLessonsForNarrativeEntity(modules, concepts, planetHistoryEntityId, {
      linkedLessonIds,
      beatId: currentBeatId,
    })
  }, [planetHistoryEntityId, modules, concepts, linkedLessonIds, currentBeatId])

  return {
    modules,
    concepts,
    planetBeatAccent,
    planetHistoryLessonLinks,
  }
}
