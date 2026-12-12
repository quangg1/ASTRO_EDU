'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookMarked, Clapperboard, HelpCircle, LayoutGrid, Telescope, X, ZoomOut } from 'lucide-react'
import { RelatedRail, urnOf } from '@/features/graph/public'
import { AnchorList } from '@/features/anchors/public'
import { FEATURE_COURSES } from '@/lib/featureFlags'
import { ShowcaseEntityPanel } from '@/components/3d/showcase/ShowcaseEntityPanel'
import {
  listShowcaseSatellitesForPlanet,
  resolveExplorePanelConfig,
  resolveShowcaseHostPlanetName,
  getShowcaseStoryById,
  useShowcaseCatalogGen,
  entityNeedsOrbitUnlock,
  resolveStoryUnlockEntityId,
} from '@/features/content3d/showcase/public'
import { useToast } from '@/design-system'
import type { ExplorePageModel } from '../hooks/useExplorePage'
import { useExplorePanelLearning } from '../hooks/useExplorePanelLearning'
import { ExploreShowcaseMenu } from './ExploreShowcaseMenu'
import { ExploreViewToggle } from './ExploreViewToggle'
import { ExploreSolarOverviewPanel } from './ExploreSolarOverviewPanel'
import { isSkyOnlyTarget, mergeExplorePreservedParams, completeStoryTour } from '@/features/explore/public'
import { ExploreBridgeQuiz } from './ExploreBridgeQuiz'
import { ExploreLearningSteps } from './ExploreLearningSteps'
import { ExploreConceptChips } from './ExploreConceptChips'
import { ExploreStoryTourOverlay } from './ExploreStoryTourOverlay'
import { ExploreStoryTourPicker } from './ExploreStoryTourPicker'
import { ExplorePassportOverlay } from './ExplorePassportOverlay'
import { ExploreJourneyCta } from './ExploreJourneyCta'

/** Nút HUD kính mờ dùng chung cho thanh công cụ Explore. */
const HUD_BTN =
  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.1] bg-[rgba(6,9,20,0.62)] px-3 text-[12px] font-medium text-ds-muted shadow-[0_6px_20px_rgba(0,0,0,0.3)] backdrop-blur-xl transition-colors hover:border-white/25 hover:text-ds-text'

type Props = Pick<
  ExplorePageModel,
  | 'user'
  | 'gemBalance'
  | 'bridgeDebugOn'
  | 'bridgeDebugEntries'
  | 'showcaseActiveItemId'
  | 'effectiveLessonLinks'
  | 'courseLessonLinks'
  | 'bridgeVisitedLessonsForEntity'
  | 'activeResolved'
  | 'activeEntityHasDeepHistory'
  | 'openPlanetHistory'
  | 'showcaseMenuOpen'
  | 'setShowcaseMenuOpen'
  | 'resolvedCatalog'
  | 'showcaseContent'
  | 'handleShowcaseEntityClicked'
  | 'syncSelectedPlanetFromItem'
  | 'activeOrbitEntity'
  | 'museumLabelVi'
  | 'effectiveConceptCards'
  | 'activeContentRow'
  | 'gamificationStrip'
  | 'storyViewModels'
  | 'unlockStory'
  | 'unlockOrbit'
  | 'isOrbitUnlocked'
  | 'unlockPending'
  | 'orbitCost'
  | 'orbitCostFor'
  | 'storyCost'
  | 'refreshGemBalance'
  | 'visibleOrbitEntities'
  | 'summary'
  | 'router'
  | 'pathname'
  | 'searchParams'
  | 'bridgeQuizPromptOpen'
  | 'setBridgeQuizPromptOpen'
  | 'bridgeQuizQuestions'
  | 'handleQuizComplete'
  | 'mergedOrbitEntities'
  | 'modules'
  | 'panelReadComplete'
  | 'markPanelReadComplete'
  | 'openBridgeQuiz'
  | 'entityQuizCompleted'
  | 'exploreView'
  | 'navigateExploreView'
  | 'openSkyForEntity'
  | 'skyActiveTargetId'
  | 'surfaceAnchorList'
  | 'selectedSurfaceAnchorId'
  | 'selectSurfaceAnchor'
  | 'solarOverviewActive'
  | 'openSolarOverview'
> & {
  tourOpen: boolean
  onOpenTour?: () => void
}

export function ExploreShowcaseOverlay(props: Props) {
  const {
    user,
    gemBalance,
    bridgeDebugOn,
    bridgeDebugEntries,
    showcaseActiveItemId,
    effectiveLessonLinks,
    courseLessonLinks,
    bridgeVisitedLessonsForEntity,
    activeResolved,
    activeEntityHasDeepHistory,
    openPlanetHistory,
    showcaseMenuOpen,
    setShowcaseMenuOpen,
    resolvedCatalog,
    showcaseContent,
    handleShowcaseEntityClicked,
    syncSelectedPlanetFromItem,
    activeOrbitEntity,
    museumLabelVi,
    effectiveConceptCards,
    activeContentRow,
    gamificationStrip,
    storyViewModels,
    unlockStory,
    unlockOrbit,
    isOrbitUnlocked,
    unlockPending,
    orbitCostFor,
    storyCost,
    refreshGemBalance,
    visibleOrbitEntities,
    summary,
    router,
    pathname,
    searchParams,
    bridgeQuizPromptOpen,
    setBridgeQuizPromptOpen,
    bridgeQuizQuestions,
    handleQuizComplete,
    mergedOrbitEntities,
    tourOpen,
    onOpenTour,
    modules,
    panelReadComplete,
    markPanelReadComplete,
    openBridgeQuiz,
    entityQuizCompleted,
    exploreView,
    navigateExploreView,
    openSkyForEntity,
    skyActiveTargetId,
    surfaceAnchorList,
    selectedSurfaceAnchorId,
    selectSurfaceAnchor,
    solarOverviewActive,
    openSolarOverview,
  } = props
  /** Danh sách địa danh chỉ hợp lệ khi đúng thiên thể đang focus (lúc đổi thiên thể list cũ còn trễ). */
  const bodyAnchors = surfaceAnchorList[0]?.bodyId === showcaseActiveItemId ? surfaceAnchorList : []

  const toast = useToast()
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null)
  const [storyPickerOpen, setStoryPickerOpen] = useState(false)
  const [passportOpen, setPassportOpen] = useState(false)
  // `?passport=1` (vd. từ dashboard) → mở Sổ thám hiểm ngay khi vào.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('passport') === '1') setPassportOpen(true)
  }, [])
  // Số trong Sổ thám hiểm đọc từ localStorage → chỉ hiện sau khi mount, tránh lệch hydration (server luôn 0).
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // Danh mục story nạp sau (catalog từ API) → tính lại khi catalog đổi, không chỉ khi đổi id.
  const catalogGen = useShowcaseCatalogGen()
  const activeStory = useMemo(
    () => (activeStoryId ? getShowcaseStoryById(activeStoryId) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeStoryId, catalogGen],
  )

  const onOpenBridgeQuiz = useCallback(() => {
    if (!panelReadComplete) {
      toast.show('Đọc panel và bấm «Xong» ở bước «Đọc panel» trước', { tone: 'info' })
      return
    }
    if (openBridgeQuiz()) return
    toast.show('Giữ focus trên thiên thể vài giây để tải quiz ngữ cảnh', { tone: 'info' })
  }, [panelReadComplete, openBridgeQuiz, toast])

  const onMarkPanelRead = useCallback(() => {
    if (panelReadComplete) return
    markPanelReadComplete()
    toast.show('Đã ghi nhận — bạn có thể làm quiz ngữ cảnh', { tone: 'success' })
  }, [panelReadComplete, markPanelReadComplete, toast])

  const panelLearning = useExplorePanelLearning({
    userId: user?.id,
    entityDisplayName: activeResolved?.displayName ?? showcaseActiveItemId,
    conceptChips: effectiveConceptCards,
    lessonLinks: effectiveLessonLinks,
    modules,
    panelReadComplete,
    entityQuizCompleted,
    bridgeQuizOpen: bridgeQuizPromptOpen,
    onOpenBridgeQuiz,
    onMarkPanelRead,
    visitedLessonCount: bridgeVisitedLessonsForEntity,
  })

  const onBridgeQuizComplete = useCallback(
    (result: { correct: number; total: number; allCorrect: boolean }) => {
      handleQuizComplete(result)
      panelLearning.refreshConceptStates()
    },
    [handleQuizComplete, panelLearning],
  )

  const onMenuSelect = (entityId: string, source: string, syncPlanet?: boolean) => {
    const orbitLocked =
      Boolean(user) &&
      source !== 'story-tour' &&
      entityNeedsOrbitUnlock(entityId) &&
      !isOrbitUnlocked(entityId)

    handleShowcaseEntityClicked(entityId, source)
    if (syncPlanet) syncSelectedPlanetFromItem(entityId)

    if (orbitLocked) {
      toast.show(
        'Đã mở panel — bấm Mở quỹ đạo (gem) bên dưới để xem thiên thể này trong scene 3D.',
        { tone: 'info' },
      )
    }
  }

  const hostPlanetName = useMemo(
    () => resolveShowcaseHostPlanetName(activeResolved, activeOrbitEntity),
    [activeResolved, activeOrbitEntity],
  )

  const satelliteChildren = useMemo(() => {
    if (!hostPlanetName) return []
    return listShowcaseSatellitesForPlanet(visibleOrbitEntities, hostPlanetName).map((e) => ({
      id: e.id,
      name: e.name,
      active: showcaseActiveItemId === e.id,
    }))
  }, [hostPlanetName, visibleOrbitEntities, showcaseActiveItemId])

  const effectivePanelConfig = useMemo(
    () =>
      resolveExplorePanelConfig(
        activeResolved,
        activeOrbitEntity,
        activeContentRow?.panelConfig ?? null,
        museumLabelVi,
      ),
    [activeResolved, activeOrbitEntity, activeContentRow?.panelConfig, museumLabelVi],
  )

  const planetStories = useMemo(() => {
    if (!hostPlanetName) return []
    const key = hostPlanetName.toLowerCase()
    return storyViewModels.filter((s) => s.targetPlanetName.toLowerCase() === key)
  }, [hostPlanetName, storyViewModels])

  const enrichedGamification = useMemo(() => {
    if (!gamificationStrip || !activeResolved) return gamificationStrip
    return {
      ...gamificationStrip,
      storyCost,
      orbitCost: orbitCostFor(activeResolved.id),
      orbitUnlocked: isOrbitUnlocked(activeResolved.id),
      showOrbitUnlock: entityNeedsOrbitUnlock(activeResolved.id),
      planetStories,
      unlockPending,
      onUnlockStory: async (unlockEntityId: string) => {
        const res = await unlockStory(unlockEntityId)
        if (res.ok) {
          refreshGemBalance()
          toast.show('Đã mở story tour — bấm Phát tour để xem', { tone: 'success' })
        } else {
          toast.show(res.error || 'Không mở được story', { tone: 'danger' })
        }
      },
      onUnlockOrbit: async (entityId: string) => {
        const res = await unlockOrbit(entityId)
        if (res.ok) {
          refreshGemBalance()
          toast.show('Đã mở quỹ đạo trong scene 3D', { tone: 'success' })
          handleShowcaseEntityClicked(entityId, 'post-orbit-unlock')
          syncSelectedPlanetFromItem(entityId)
        } else {
          toast.show(res.error || 'Không mở được quỹ đạo', { tone: 'danger' })
        }
      },
      onPlayStory: (storyId: string) => setActiveStoryId(storyId),
    }
  }, [
    gamificationStrip,
    activeResolved,
    storyCost,
    orbitCostFor,
    isOrbitUnlocked,
    planetStories,
    unlockPending,
    unlockStory,
    unlockOrbit,
    refreshGemBalance,
    toast,
    handleShowcaseEntityClicked,
    syncSelectedPlanetFromItem,
  ])

  const navigateExploreHref = useCallback(
    (href: string) => {
      router.replace(mergeExplorePreservedParams(href, searchParams), { scroll: false })
      setPassportOpen(false)
    },
    [router, searchParams],
  )

  /** Khoảng cách quỹ đạo trong cảnh theo tỉ lệ AU thật chỉ khi catalog có quỹ đạo `planet-*` (xem ShowcaseScene). */
  const overviewDistancesToScale = useMemo(
    () => visibleOrbitEntities.some((e) => String(e.id || '').startsWith('planet-')),
    [visibleOrbitEntities],
  )

  // Phím tắt O: Toàn cảnh Hệ Mặt Trời (bỏ qua khi đang gõ chữ / có phím bổ trợ / đang chạy story tour).
  const storyTourRunning = Boolean(activeStoryId)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'o' && e.key !== 'O') return
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (storyTourRunning) return
      e.preventDefault()
      openSolarOverview()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openSolarOverview, storyTourRunning])

  const handleStoryPickerUnlock = useCallback(
    async (unlockEntityId: string) => {
      const res = await unlockStory(unlockEntityId)
      if (res.ok) {
        refreshGemBalance()
        toast.show('Đã mở story — bấm Phát tour', { tone: 'success' })
      } else {
        toast.show(res.error || 'Không mở được story', { tone: 'danger' })
      }
    },
    [unlockStory, refreshGemBalance, toast],
  )

  return (
    <>
      <div
        className={`fixed top-14 left-0 right-0 bg-gradient-to-b from-[rgba(4,6,15,0.7)] to-transparent pointer-events-auto ${
          showcaseMenuOpen ? 'z-[40]' : 'z-[22]'
        }`}
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2 text-[11px] sm:px-4">
          <div className="flex shrink-0 items-center gap-1.5">
            <ExploreViewToggle
              exploreView={exploreView}
              onSelectView={(v) =>
                navigateExploreView(
                  v,
                  v === 'sky'
                    ? isSkyOnlyTarget(showcaseActiveItemId) || solarOverviewActive
                      ? skyActiveTargetId
                      : showcaseActiveItemId
                    : skyActiveTargetId,
                )
              }
            />
            <button
              type="button"
              data-explore-tour="explore-overview-btn"
              onClick={openSolarOverview}
              disabled={storyTourRunning}
              aria-pressed={solarOverviewActive}
              title="Toàn cảnh Hệ Mặt Trời — thấy cả 8 hành tinh (phím O)"
              className={`${HUD_BTN} disabled:opacity-40 ${
                solarOverviewActive ? '!border-amber-300/45 !bg-amber-400/15 !text-amber-50' : ''
              }`}
            >
              <ZoomOut className="h-3.5 w-3.5 text-amber-300" aria-hidden />
              <span className="hidden sm:inline">Toàn cảnh</span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {(user || effectiveLessonLinks.length > 0) && (
              <div
                data-explore-tour="explore-progress-strip"
                className="flex items-center gap-2"
              >
                {user ? (
                  <span className="inline-flex h-8 items-center rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 font-mono text-[11px] tabular-nums text-cyan-100 backdrop-blur-md">
                    {gemBalance} Gem
                  </span>
                ) : null}
                {effectiveLessonLinks.length > 0 ? (
                  <span className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 text-[12px] font-medium text-emerald-100 backdrop-blur-md">
                    Tiến độ {bridgeVisitedLessonsForEntity}/{effectiveLessonLinks.length}
                  </span>
                ) : null}
              </div>
            )}
            {!tourOpen && onOpenTour ? (
              <button
                type="button"
                onClick={onOpenTour}
                className={HUD_BTN}
              >
                <HelpCircle className="h-3.5 w-3.5 text-ds-accent" aria-hidden />
                <span className="hidden sm:inline">Hướng dẫn</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setStoryPickerOpen(true)}
              className={HUD_BTN}
            >
              <Clapperboard className="h-3.5 w-3.5 text-violet-300" aria-hidden />
              <span className="hidden sm:inline">Story tour</span>
            </button>
            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className={HUD_BTN}
            >
              <BookMarked className="h-3.5 w-3.5 text-amber-300" aria-hidden />
              <span className="hidden sm:inline">Sổ thám hiểm</span>
              <span className="rounded-full bg-amber-400/15 px-1.5 font-mono text-[10px] tabular-nums text-amber-200">{mounted ? summary.counts.total : 0}</span>
            </button>
            <button
              type="button"
              data-explore-tour="explore-catalog-btn"
              onClick={() => setShowcaseMenuOpen((open) => !open)}
              className={`${HUD_BTN} ${
                showcaseMenuOpen ? '!border-cyan-300/45 !bg-cyan-400/15 !text-cyan-50' : ''
              }`}
              aria-expanded={showcaseMenuOpen}
            >
              {showcaseMenuOpen ? <X className="h-3.5 w-3.5" aria-hidden /> : <LayoutGrid className="h-3.5 w-3.5 text-ds-accent" aria-hidden />}
              {showcaseMenuOpen ? 'Đóng' : 'Danh mục'}
            </button>
          </div>
        </div>
      </div>

      <ExploreShowcaseMenu
        open={showcaseMenuOpen}
        activeEntityId={showcaseActiveItemId}
        resolvedCatalog={resolvedCatalog}
        showcaseContent={showcaseContent}
        onSelect={onMenuSelect}
        onClose={() => setShowcaseMenuOpen(false)}
      />

      {bridgeDebugOn ? (
        <aside className="fixed right-4 top-24 z-[24] w-[21rem] rounded-xl border border-white/15 bg-black/55 p-2.5 backdrop-blur">
          <p className="text-[10px] uppercase tracking-[0.16em] text-slate-300">Gỡ lỗi cầu nối</p>
          <p className="mt-1 text-[10px] text-slate-500">
            entity={showcaseActiveItemId} | lessons={effectiveLessonLinks.length}
          </p>
          <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
            {bridgeDebugEntries.length > 0 ? (
              bridgeDebugEntries.map((line, idx) => (
                <p key={`${line}-${idx}`} className="text-[10px] text-slate-300">
                  {line}
                </p>
              ))
            ) : (
              <p className="text-[10px] text-slate-500">Chưa có event runtime.</p>
            )}
          </div>
        </aside>
      ) : null}

      {/* Story tour đang chạy: chế độ điện ảnh — ẩn panel thiên thể và thẻ bước tiếp theo để không chồng lên tour. */}
      {!bridgeDebugOn && !storyTourRunning ? (
        <>
          {/* Cửa sổ quan sát địa danh chiếm cột phải — ẩn thẻ "bước tiếp theo" cho khỏi chồng. */}
          {!selectedSurfaceAnchorId ? (
            <ExploreJourneyCta
              entityLabel={activeResolved?.displayName}
              lessonHref={effectiveLessonLinks[0]?.href}
              lessonTitle={effectiveLessonLinks[0]?.title}
              exploreHref={`/explore?view=solar&entity=${encodeURIComponent(showcaseActiveItemId)}`}
            />
          ) : null}
          {solarOverviewActive ? (
            <ExploreSolarOverviewPanel
              distancesToScale={overviewDistancesToScale}
              onSelectPlanet={(entityId) => onMenuSelect(entityId, 'overview-panel', true)}
            />
          ) : (
            <ShowcaseEntityPanel
              item={activeResolved}
              orbit={activeOrbitEntity}
              museumLabelVi={museumLabelVi}
              conceptChips={effectiveConceptCards}
              learningLinks={effectiveLessonLinks}
              courseLessonLinks={FEATURE_COURSES ? courseLessonLinks : []}
              panelConfig={effectivePanelConfig ?? undefined}
              gamification={enrichedGamification}
              hasDeepHistory={Boolean(activeResolved && activeEntityHasDeepHistory)}
              onOpenDeepHistory={
                activeResolved && activeEntityHasDeepHistory
                  ? () => openPlanetHistory(activeResolved.id)
                  : undefined
              }
              hostPlanetName={hostPlanetName}
              satelliteChildren={satelliteChildren}
              activeEntityId={showcaseActiveItemId}
              onSelectSatellite={(entityId) => onMenuSelect(entityId, 'panel-satellite', false)}
              anchorsSlot={
                bodyAnchors.length > 0 ? (
                  <AnchorList anchors={bodyAnchors} activeId={selectedSurfaceAnchorId} onSelect={selectSurfaceAnchor} />
                ) : null
              }
              anchorCount={bodyAnchors.length}
              preferredTab={selectedSurfaceAnchorId ? 'anchors' : null}
              hideBelowLg={Boolean(selectedSurfaceAnchorId)}
              crossViewSlot={
                activeResolved && !isSkyOnlyTarget(showcaseActiveItemId) ? (
                  <button
                    type="button"
                    onClick={() => openSkyForEntity(showcaseActiveItemId)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-violet-400/25 bg-violet-500/[0.08] px-3.5 py-3 text-left text-[13.5px] text-violet-100 transition hover:border-violet-300/45 hover:bg-violet-500/15"
                  >
                    <Telescope className="h-5 w-5 shrink-0 text-violet-300" aria-hidden />
                    <span className="flex-1">Xem trên bầu trời đêm (La bàn chòm sao)</span>
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                  </button>
                ) : null
              }
              learningStepsSlot={
                <ExploreLearningSteps
                  steps={panelLearning.steps}
                  onStepAction={panelLearning.onStepAction}
                  loggedIn={Boolean(user)}
                />
              }
              relatedSlot={
                activeResolved ? (
                  <RelatedRail urn={urnOf('entity', showcaseActiveItemId)} variant="panel" exclude={['path', 'anchor']} />
                ) : null
              }
              conceptChipsSlot={
                <ExploreConceptChips
                  chips={panelLearning.chipViews}
                  loading={panelLearning.conceptsLoading}
                  quizLoadingId={panelLearning.conceptQuizLoadingId}
                  loggedIn={Boolean(user)}
                  onChipClick={panelLearning.onConceptChipClick}
                />
              }
            />
          )}
        </>
      ) : null}

      <div
        data-explore-tour="explore-quiz-zone"
        className="pointer-events-none fixed bottom-6 right-4 z-[23] h-44 w-[min(20rem,calc(100vw-2rem))]"
        aria-hidden
      />

      <ExploreBridgeQuiz
        open={bridgeQuizPromptOpen}
        entityLabel={activeResolved?.displayName ?? ''}
        entityId={showcaseActiveItemId}
        questions={bridgeQuizQuestions}
        loggedIn={Boolean(user)}
        onDismiss={() => setBridgeQuizPromptOpen(false)}
        onComplete={onBridgeQuizComplete}
      />

      {activeStory && activeStory.waypoints && activeStory.waypoints.length > 0 ? (
        <ExploreStoryTourOverlay
          story={activeStory}
          orbitEntities={mergedOrbitEntities}
          onClose={() => setActiveStoryId(null)}
          onFocusEntity={(entityId) => onMenuSelect(entityId, 'story-tour', true)}
          onFinished={() => {
            completeStoryTour({
              userId: user?.id ?? null,
              storyId: activeStory.id,
              storyTitle: activeStory.title,
              unlockEntityId: resolveStoryUnlockEntityId(activeStory),
            })
            toast.show('Đã thêm stamp story tour vào sổ thám hiểm', { tone: 'success' })
          }}
          onOpenPassport={() => setPassportOpen(true)}
        />
      ) : null}

      <ExploreStoryTourPicker
        open={storyPickerOpen}
        stories={storyViewModels}
        loggedIn={Boolean(user)}
        unlockPending={unlockPending}
        onClose={() => setStoryPickerOpen(false)}
        onPlay={setActiveStoryId}
        onUnlock={(id) => void handleStoryPickerUnlock(id)}
        onFocusPlanet={(entityId) => {
          onMenuSelect(entityId, 'story-picker', true)
          setStoryPickerOpen(false)
        }}
      />

      <ExplorePassportOverlay
        open={passportOpen}
        summary={summary}
        loggedIn={Boolean(user)}
        userDisplayName={user?.displayName}
        userId={user?.id}
        onClose={() => setPassportOpen(false)}
        onNavigate={navigateExploreHref}
      />
    </>
  )
}
