'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Cloud, Compass, GraduationCap, MapPin, MoonStar, Sparkles, Sun, Telescope } from 'lucide-react'
import {
  countSkyHudEvents,
  ExploreSkyCalendarPanel,
} from '@/features/astronomy-calendar/public'
import { useUpcomingAstronomyCalendar } from '@/features/astronomy-calendar/public'
import {
  computeSunSkyState,
  equatorialToHorizontal,
  isFeaturedConstellation,
  showScreenWeatherLayers,
  getSkyTargetLabel,
  resolveSolarEntityIdForTarget,
  skyLocationDisplayName,
  timeZoneOffsetMinutes,
  SKY_FREE_LOOK_TARGET_ID,
} from '@/features/explore/public'
import type { ExplorePageModel } from '../hooks/useExplorePage'
import { ExploreViewToggle } from './ExploreViewToggle'
import { ExploreBridgeQuiz } from './ExploreBridgeQuiz'
import { useExplorePanelLearning } from '../hooks/useExplorePanelLearning'
import { useSkyTargetVisibility } from '../hooks/useSkyTargetVisibility'
import { ExploreSkyHudClock } from './ExploreSkyHudClock'
import { ExploreSkyLearnPanel } from './ExploreSkyLearnPanel'
import { useSkyOcclusionStore } from '@/components/3d/sky/skyOcclusionStore'
import { SkyFirstRunGuide } from './SkyFirstRunGuide'
import { ExploreSkyCatalogSheet } from './ExploreSkyCatalogSheet'
import { ExploreSkyLocationPicker, BortleBadge } from './ExploreSkyLocationPicker'
import { ExploreSkyTargetCard } from './ExploreSkyTargetCard'
import { useHighlightedStar } from '../hooks/useHighlightedStar'
import { ExploreSkyWelcome } from './ExploreSkyWelcome'
import { ExploreSkyTonightPanel } from './ExploreSkyTonightPanel'
import { ExploreSkyEventBanner } from './ExploreSkyEventBanner'

type Props = Pick<
  ExplorePageModel,
  | 'user'
  | 'gemBalance'
  | 'exploreView'
  | 'navigateExploreView'
  | 'openSolarForTarget'
  | 'selectSkyTarget'
  | 'jumpToSkyEvent'
  | 'skyActiveTargetId'
  | 'activeSkyTarget'
  | 'constellationTargets'
  | 'bodyTargets'
  | 'deepSkyTargets'
  | 'effectiveConceptCards'
  | 'effectiveLessonLinks'
  | 'bridgeVisitedLessonsForEntity'
  | 'museumLabelVi'
  | 'modules'
  | 'panelReadComplete'
  | 'markPanelReadComplete'
  | 'openBridgeQuiz'
  | 'entityQuizCompleted'
  | 'bridgeQuizPromptOpen'
  | 'setBridgeQuizPromptOpen'
  | 'bridgeQuizQuestions'
  | 'handleQuizComplete'
  | 'activeResolved'
  | 'bridgeEntityId'
  | 'locationLabel'
  | 'observer'
  | 'skyLocation'
  | 'setSkyLocation'
  | 'ephemerisBodies'
  | 'westernCultureReady'
  | 'westernCultureFailed'
  | 'retryWesternCulture'
  | 'skyTimePreset'
  | 'setSkyTimePreset'
  | 'skyWeather'
  | 'skyWeatherLoading'
  | 'skySceneHighlightId'
  | 'clearSkySceneHighlight'
  | 'clearSkyTarget'
>

type HudTab = 'none' | 'tonight' | 'objects' | 'learn' | 'events'

export function ExploreSkyOverlay(props: Props) {
  const {
    user,
    gemBalance,
    exploreView,
    navigateExploreView,
    openSolarForTarget,
    selectSkyTarget,
    jumpToSkyEvent,
    skyActiveTargetId,
    activeSkyTarget,
    constellationTargets,
    bodyTargets,
    deepSkyTargets,
    effectiveConceptCards,
    effectiveLessonLinks,
    bridgeVisitedLessonsForEntity,
    museumLabelVi,
    modules,
    panelReadComplete,
    markPanelReadComplete,
    openBridgeQuiz,
    entityQuizCompleted,
    bridgeQuizPromptOpen,
    setBridgeQuizPromptOpen,
    bridgeQuizQuestions,
    handleQuizComplete,
    activeResolved,
    bridgeEntityId,
    locationLabel,
    observer,
    skyLocation,
    setSkyLocation,
    ephemerisBodies,
    westernCultureReady,
    westernCultureFailed,
    retryWesternCulture,
    skyTimePreset,
    setSkyTimePreset,
    skyWeather,
    skyWeatherLoading,
    skySceneHighlightId,
    clearSkySceneHighlight,
    clearSkyTarget,
  } = props
  const highlightStar = useHighlightedStar(skySceneHighlightId, observer)

  const [hudTab, setHudTab] = useState<HudTab>('none')

  // Vào Bầu trời mà không chỉ định mục tiêu: nếu chòm mặc định (Lạp Hộ) đang thấp / khuất thì chọn chòm nổi tiếng
  // đang lên cao nhất — ấn tượng đầu không phải là một chòm sao nấp sau hàng cây.
  const [cameWithoutTarget] = useState(
    () => typeof window !== 'undefined' && !new URLSearchParams(window.location.search).has('target'),
  )
  const autoPickedRef = useRef(false)
  useEffect(() => {
    if (!cameWithoutTarget || autoPickedRef.current || !westernCultureReady) return
    autoPickedRef.current = true
    const altOf = (t: { raDeg: number; decDeg: number }) => equatorialToHorizontal(t.raDeg, t.decDeg, observer).altDeg
    const current = constellationTargets.find((t) => t.id === skyActiveTargetId)
    if (!current || altOf(current) >= 35) return
    let best: (typeof constellationTargets)[number] | null = null
    let bestAlt = 35
    for (const t of constellationTargets) {
      if (!isFeaturedConstellation(t.id)) continue
      const alt = altOf(t)
      if (alt > bestAlt && alt < 80) {
        best = t
        bestAlt = alt
      }
    }
    if (best) selectSkyTarget(best.id)
    // Chỉ chạy một lần khi dữ liệu chòm sao sẵn sàng.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameWithoutTarget, westernCultureReady])
  const [locationOpen, setLocationOpen] = useState(false)
  const sunSky = computeSunSkyState(observer)
  const showWeatherClouds = showScreenWeatherLayers(sunSky)
  const daylight = sunSky.altDeg > 0
  const freeLook = skyActiveTargetId === SKY_FREE_LOOK_TARGET_ID
  const occlusion = useSkyOcclusionStore()
  const label = getSkyTargetLabel(activeSkyTarget, skyActiveTargetId)

  // Esc: đang đánh dấu sao → bỏ đánh dấu; còn lại → bỏ chọn (nhìn tự do). Không cướp Esc của ô nhập liệu.
  useEffect(() => {
    if (freeLook) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (document.querySelector('[role="dialog"]')) return
      if (skySceneHighlightId) clearSkySceneHighlight()
      else clearSkyTarget()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [freeLook, skySceneHighlightId, clearSkySceneHighlight, clearSkyTarget])
  const solarId = resolveSolarEntityIdForTarget(activeSkyTarget)
  const placeLabel = skyLocationDisplayName(skyLocation) || locationLabel
  const visibility = useSkyTargetVisibility(skyActiveTargetId, activeSkyTarget, observer, ephemerisBodies)

  const tzOffsetMinutes = observer.timeZone
    ? timeZoneOffsetMinutes(observer.at, observer.timeZone)
    : -observer.at.getTimezoneOffset()
  const calendarQuery = useMemo(
    () => ({
      lat: observer.latDeg,
      lon: observer.lonDeg,
      tzOffsetMinutes,
    }),
    [observer.latDeg, observer.lonDeg, tzOffsetMinutes],
  )

  const { data: eventsData, loading: eventsLoading } = useUpcomingAstronomyCalendar({
    days: 30,
    ...calendarQuery,
  })
  const eventBadge = countSkyHudEvents(eventsData)

  const panelLearning = useExplorePanelLearning({
    userId: user?.id,
    entityDisplayName: label,
    conceptChips: effectiveConceptCards,
    lessonLinks: effectiveLessonLinks,
    modules,
    panelReadComplete,
    entityQuizCompleted,
    bridgeQuizOpen: bridgeQuizPromptOpen,
    onOpenBridgeQuiz: () => {
      if (!panelReadComplete) return
      openBridgeQuiz()
    },
    onMarkPanelRead: markPanelReadComplete,
    visitedLessonCount: bridgeVisitedLessonsForEntity,
  })

  const toggleTab = (tab: HudTab) => setHudTab((t) => (t === tab ? 'none' : tab))
  const closeLocation = useCallback(() => setLocationOpen(false), [])

  return (
    <>
      <div className="pointer-events-none fixed left-0 right-0 top-14 z-[22] flex justify-center px-3 pt-2">
        <div className="pointer-events-auto">
          <ExploreViewToggle
            exploreView={exploreView}
            className="border-white/10 bg-black/50 shadow-lg shadow-black/40"
            onSelectView={(v) => {
              if (v === 'solar') {
                navigateExploreView('solar', solarId || 'planet-earth')
                return
              }
              navigateExploreView('sky', skyActiveTargetId)
            }}
          />
        </div>
      </div>

      <SkyFirstRunGuide />
      <ExploreSkyEventBanner observer={observer} />

      {freeLook ? (
        <section
          aria-label="Nhìn tự do"
          className="pointer-events-auto fixed left-2 right-2 top-[6.4rem] z-[22] rounded-2xl border border-white/10 bg-[#060a14]/75 px-3.5 py-3 text-xs text-slate-300 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md sm:left-4 sm:right-auto sm:top-[4.6rem] sm:w-[20.5rem]"
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">Nhìn tự do</p>
          <p className="mt-1 leading-relaxed">
            Chạm vào một chòm sao, ngôi sao hoặc hành tinh để xem thông tin. Chạm lại lần nữa hoặc bấm Esc để bỏ chọn.
          </p>
        </section>
      ) : (
        <ExploreSkyTargetCard
          target={activeSkyTarget}
          highlightStar={highlightStar}
          catalogReady={westernCultureReady || westernCultureFailed}
          onClearHighlight={clearSkySceneHighlight}
          onClose={clearSkyTarget}
        occludedFraction={occlusion.targetId === skyActiveTargetId ? occlusion.occludedFraction : 0}
          targetId={skyActiveTargetId}
          fallbackLabel={label}
          observer={observer}
          info={visibility}
          daylight={daylight}
          placeLabel={placeLabel}
          learnOpen={hudTab === 'learn'}
          onOpenLearn={() => setHudTab('learn')}
          onOpenCatalog={() => setHudTab('objects')}
          onOpenLocation={() => setLocationOpen(true)}
          onShowEvening={() => setSkyTimePreset('evening')}
        />
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[24] pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-20 md:pb-3">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
          aria-hidden
        />

        <ExploreSkyCalendarPanel
          open={hudTab === 'events'}
          onClose={() => setHudTab('none')}
          query={calendarQuery}
          data={eventsData}
          loading={eventsLoading}
          onJumpToEvent={jumpToSkyEvent}
        />

        {hudTab === 'tonight' ? (
          <ExploreSkyTonightPanel
            onClose={() => setHudTab('none')}
            observer={observer}
            placeLabel={placeLabel}
            calendarQuery={calendarQuery}
            deepSkyTargets={deepSkyTargets}
            skyWeather={skyWeather}
            events={[...(eventsData?.live ?? []), ...(eventsData?.upcoming ?? [])]}
            onJump={(ev) => {
              jumpToSkyEvent(ev)
              setHudTab('none')
            }}
            onOpenEvents={() => setHudTab('events')}
          />
        ) : null}

        <ExploreSkyCatalogSheet
          open={hudTab === 'objects'}
          onClose={() => setHudTab('none')}
          constellationTargets={constellationTargets}
          bodyTargets={bodyTargets}
          deepSkyTargets={deepSkyTargets}
          activeId={skyActiveTargetId}
          observer={observer}
          ephemerisBodies={ephemerisBodies}
          loadingConstellations={!westernCultureReady && !westernCultureFailed}
          constellationsFailed={westernCultureFailed}
          onRetryConstellations={retryWesternCulture}
          onSelect={(id) => {
            selectSkyTarget(id)
            setHudTab('none')
          }}
        />

        <div className="pointer-events-auto relative mx-auto flex w-[min(42rem,calc(100vw-0.75rem))] flex-wrap items-end justify-between gap-2 px-1 max-sm:pr-[4.75rem] sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="group hidden min-w-0 flex-col items-start gap-1 sm:flex sm:max-w-[40%] rounded-xl border border-white/[0.1] bg-black/65 px-2.5 py-2 text-left backdrop-blur-md transition hover:border-sky-400/40 hover:bg-black/75"
            aria-label={`Nơi quan sát: ${placeLabel}. Bấm để đổi địa điểm`}
          >
            <span className="flex w-full min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              <span className="truncate text-[12px] font-medium text-slate-100">{placeLabel}</span>
              <ChevronDown className="h-3 w-3 shrink-0 text-slate-500 group-hover:text-slate-300" />
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <BortleBadge bortle={skyLocation.bortle} compact />
              {skyWeatherLoading ? null : skyWeather ? (
                <span className="hidden items-center gap-1 truncate text-[10px] text-slate-500 sm:flex">
                  <Cloud className="h-3 w-3 shrink-0" />
                  {showWeatherClouds ? `${skyWeather.cloudCoverPct}% mây` : skyWeather.labelVi}
                </span>
              ) : null}
            </span>
          </button>

          <div className="order-first flex items-center gap-0.5 max-sm:w-full max-sm:justify-around rounded-2xl border border-white/[0.08] bg-black/65 p-1 backdrop-blur-md sm:order-none">
            {(
              [
                { id: 'tonight' as const, icon: MoonStar, title: 'Tối nay', badge: 0 },
                { id: 'events' as const, icon: Telescope, title: 'Sự kiện', badge: eventBadge },
                { id: 'objects' as const, icon: Sparkles, title: 'Danh mục', badge: 0 },
                { id: 'learn' as const, icon: GraduationCap, title: 'Học', badge: 0 },
              ] as const
            ).map(({ id, icon: Icon, title, badge }) => (
              <button
                key={id}
                type="button"
                title={title}
                aria-pressed={hudTab === id}
                onClick={() => toggleTab(id)}
                className={`relative flex h-11 w-12 flex-col items-center justify-center gap-0.5 rounded-xl transition ${
                  hudTab === id
                    ? 'bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/30'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                }`}
              >
                <Icon className="h-[17px] w-[17px]" />
                <span className="text-[9px] font-medium leading-none">{title}</span>
                {badge > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[9px] font-bold text-white">
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </button>
            ))}
            {user ? (
              <span className="ml-0.5 hidden items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1.5 text-[10px] text-amber-100/90 sm:flex">
                <Sun className="h-3 w-3" />
                {gemBalance}
              </span>
            ) : null}
          </div>

          <div className="shrink-0 rounded-xl border border-white/[0.08] bg-black/65 px-2 py-1.5 backdrop-blur-md max-sm:flex-1">
            <ExploreSkyHudClock
              observer={observer}
              skyTimePreset={skyTimePreset}
              onSelectPreset={setSkyTimePreset}
            />
          </div>
        </div>

        <p className="pointer-events-none relative mt-2 hidden px-4 text-center text-[10px] text-slate-500 sm:block">
          <Compass className="mr-1 inline h-3 w-3 opacity-60" />
          Kéo để xoay · Cuộn hoặc nút +/− để phóng to · Chạm vào sao để xem tên
        </p>
      </div>

      <ExploreSkyLearnPanel
        open={hudTab === 'learn'}
        onClose={() => setHudTab('none')}
        target={activeSkyTarget}
        targetId={skyActiveTargetId}
        title={label}
        museumLabelVi={museumLabelVi}
        panelLearning={panelLearning}
        loggedIn={Boolean(user)}
        observer={observer}
        placeLabel={placeLabel}
        info={visibility}
        onOpenLocation={() => setLocationOpen(true)}
        lesson={
          effectiveLessonLinks[0]?.href
            ? { href: effectiveLessonLinks[0].href, title: effectiveLessonLinks[0].title }
            : null
        }
        lessonProgress={
          effectiveLessonLinks.length > 0
            ? {
                done: bridgeVisitedLessonsForEntity,
                total: effectiveLessonLinks.length,
              }
            : undefined
        }
        solarLink={
          solarId && activeResolved
            ? {
                label: `Mở ${activeResolved.displayName ?? solarId} trong Hệ Mặt Trời 3D →`,
                onOpen: () => openSolarForTarget(skyActiveTargetId, solarId),
              }
            : null
        }
      />

      <ExploreSkyLocationPicker
        open={locationOpen}
        onClose={closeLocation}
        current={skyLocation}
        onApply={(loc) => setSkyLocation(loc)}
      />

      <ExploreSkyWelcome
        placeLabel={placeLabel}
        onPickLocation={() => setLocationOpen(true)}
        onOpenCatalog={() => setHudTab('objects')}
      />

      <ExploreBridgeQuiz
        open={bridgeQuizPromptOpen}
        entityLabel={label}
        entityId={bridgeEntityId}
        questions={bridgeQuizQuestions}
        loggedIn={Boolean(user)}
        onDismiss={() => setBridgeQuizPromptOpen(false)}
        onComplete={(result) => {
          handleQuizComplete(result)
          panelLearning.refreshConceptStates()
        }}
      />
    </>
  )
}
