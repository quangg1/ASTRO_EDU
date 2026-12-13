'use client'

import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import { ArrowRight, BookOpen, ChevronsLeft, ChevronsRight, History, MapPin, Orbit, Sparkles, Stars, Weight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ResolvedNasaCatalogItem } from '@/features/content3d/showcase/lib/mergeShowcaseCatalog'
import type { ShowcaseOrbitEntity } from '@/features/content3d/showcase/lib/showcaseEntities'
import type { ShowcasePanelBlockDTO, ShowcasePanelConfigDTO } from '@/features/content3d/showcase/public'
import { entityHasFossilsTab } from '@/app/studio/showcase-entities/entityHistoryCapability'
import type { ShowcaseStoryViewModel } from '@/app/explore/hooks/useExploreShowcaseGamification'
import { useT } from '@/i18n/public'

type LessonLink = { lessonId: string; title: string; href: string }
type ConceptChip = { id: string; title?: string | null }
/** Tab CMS (overview/physical/sky) + tab "Địa danh" khi thiên thể có điểm neo bề mặt. */
export type ShowcasePanelTabId = 'overview' | 'anchors' | 'physical' | 'sky'

export type ShowcaseSatellitePickerItem = {
  id: string
  name: string
  active: boolean
}

export type ShowcaseGamificationStrip = {
  gemBalance: number
  storyCost?: number
  orbitCost?: number
  storyUnlocked?: boolean
  orbitUnlocked?: boolean
  planetStories?: ShowcaseStoryViewModel[]
  unlockPending?: 'story' | 'orbit' | null
  showOrbitUnlock?: boolean
  onUnlockStory?: (unlockEntityId: string) => void
  onUnlockOrbit?: (entityId: string) => void
  onPlayStory?: (storyId: string) => void
}

const TAB_ICONS: Record<ShowcasePanelTabId, typeof BookOpen> = {
  overview: BookOpen,
  anchors: MapPin,
  physical: Weight,
  sky: Stars,
}

function formatGroupLabel(
  group: string | undefined,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  if (!group) return t('explore.showcaseEntityLabel')
  const map: Record<string, string> = {
    planets_moons: t('explore.showcaseGroupPlanetsMoons'),
    dwarf_asteroids: t('explore.showcaseGroupDwarfAsteroids'),
    comets: t('explore.showcaseGroupCometsUpper'),
    spacecraft: t('explore.showcaseGroupSpacecraftUpper'),
  }
  return map[group] || group.replace(/_/g, ' · ').toUpperCase()
}

function blockHasRenderableContent(block: ShowcasePanelBlockDTO): boolean {
  return Boolean(
    String(block.body || '').trim() ||
      String(block.title || '').trim() ||
      String(block.imageUrl || '').trim() ||
      (Array.isArray(block.points) && block.points.length > 0),
  )
}

function firstTextBlock(blocks: ShowcasePanelBlockDTO[] | undefined): { title?: string; body?: string } | null {
  if (!Array.isArray(blocks)) return null
  for (const block of blocks) {
    if (block?.body?.trim()) return { title: block.title, body: block.body.trim() }
    if (block?.title?.trim() && block.type === 'text') return { title: block.title, body: block.title.trim() }
  }
  return null
}

/** Tiêu đề nhỏ của một mục trong panel. */
function SectionLabel({ icon: Icon, children }: { icon?: typeof BookOpen; children: ReactNode }) {
  return (
    <h3 className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ds-subtle">
      {Icon ? <Icon className="h-3.5 w-3.5 text-ds-accent" strokeWidth={1.75} /> : null}
      {children}
    </h3>
  )
}

/**
 * Panel thiên thể của Explore (cột trái).
 * Bố cục: header gọn (nút thu gọn trong header) → thanh tab ngang → MỘT vùng cuộn → footer hành động.
 * Chiều cao bám theo màn hình (top dưới thanh công cụ, đáy trên thanh thời gian) để màn thấp vẫn đọc được.
 */
export function ShowcaseEntityPanel({
  item,
  orbit: _orbit,
  museumLabelVi,
  conceptChips,
  learningLinks,
  courseLessonLinks = [],
  panelConfig,
  gamification,
  hasDeepHistory,
  onOpenDeepHistory,
  satelliteChildren = [],
  hostPlanetName,
  activeEntityId,
  onSelectSatellite,
  learningStepsSlot,
  conceptChipsSlot,
  crossViewSlot,
  liveSlot,
  relatedSlot,
  anchorsSlot,
  anchorCount = 0,
  preferredTab,
  hideBelowLg = false,
}: {
  item: ResolvedNasaCatalogItem | null
  orbit: ShowcaseOrbitEntity | null
  museumLabelVi: string
  conceptChips: ConceptChip[]
  learningLinks: LessonLink[]
  /** Bài Khóa học khai báo entity này (sceneContext) — tách khỏi tiến độ Lộ trình. */
  courseLessonLinks?: LessonLink[]
  panelConfig?: ShowcasePanelConfigDTO
  gamification?: ShowcaseGamificationStrip | null
  hasDeepHistory?: boolean
  onOpenDeepHistory?: () => void
  /** Vệ tinh quanh `hostPlanetName` — chọn từ panel thay vì bắt trong 3D. */
  satelliteChildren?: ShowcaseSatellitePickerItem[]
  hostPlanetName?: string | null
  activeEntityId?: string | null
  onSelectSatellite?: (entityId: string) => void
  /** Explore: bước học + chip concept. */
  learningStepsSlot?: ReactNode
  conceptChipsSlot?: ReactNode
  /** Explore: chuyển sang La bàn chòm sao / hệ Mặt Trời. */
  crossViewSlot?: ReactNode
  /** Explore: số liệu trực tiếp (khoảng cách tới Trái Đất…) + công cụ so sánh kích thước. */
  liveSlot?: ReactNode
  /** Explore: "Liên quan" từ đồ thị tri thức (bài học, khái niệm, thiên thể lân cận). */
  relatedSlot?: ReactNode
  /** Explore: danh sách địa danh bề mặt (tab riêng). */
  anchorsSlot?: ReactNode
  anchorCount?: number
  /** Mở sẵn tab này khi đổi thiên thể (vd. link `?anchor=` → tab Địa danh). */
  preferredTab?: ShowcasePanelTabId | null
  /** Màn hẹp: nhường chỗ cho cửa sổ khác (vd. cửa sổ quan sát địa danh dạng tấm dưới). */
  hideBelowLg?: boolean
}) {
  const { t } = useT()
  const hasAnchors = Boolean(anchorsSlot) && anchorCount > 0
  const tabs = useMemo(() => {
    const next: Array<{ id: ShowcasePanelTabId; label: string }> = []
    const wanted = Array.isArray(panelConfig?.tabs) ? panelConfig?.tabs : null
    const include = (id: 'physical' | 'sky') => !!wanted && wanted.includes(id)
    const lbl = panelConfig?.tabLabels || {}
    // Nhãn tab soạn trong CMS đôi khi dính dấu ngoặc kép thừa ("Bầu trời & lộ trình\"").
    const clean = (v: unknown, fallback: string) => String(v || fallback).replace(/^["'“”\s]+|["'“”\s]+$/g, '') || fallback
    next.push({ id: 'overview', label: clean(lbl.overview, t('explore.showcaseTabOverview')) })
    if (hasAnchors) next.push({ id: 'anchors', label: 'Địa danh' })
    if (include('physical')) next.push({ id: 'physical', label: clean(lbl.physical, t('explore.showcaseTabPhysics')) })
    if (include('sky')) next.push({ id: 'sky', label: clean(lbl.sky, t('explore.showcaseTabSky')) })
    return next
  }, [panelConfig?.tabs, panelConfig?.tabLabels, hasAnchors, t])

  const [activeTab, setActiveTab] = useState<ShowcasePanelTabId>('overview')
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  // Điện thoại: khung mở sẵn sẽ che kín thiên thể (mở Sao Thổ mà không thấy Sao Thổ) → thu gọn lúc đầu,
  // người dùng bấm vào tên để mở.
  useEffect(() => {
    if (window.matchMedia('(max-width: 767px)').matches) setPanelCollapsed(true)
  }, [])
  const safeTab = tabs.some((x) => x.id === activeTab) ? activeTab : 'overview'

  const tabCounts: Partial<Record<ShowcasePanelTabId, number>> = {
    anchors: anchorCount,
    physical: (panelConfig?.physicalBlocks || []).length,
    sky: (panelConfig?.skyBlocks || []).length + learningLinks.length + courseLessonLinks.length,
  }

  useEffect(() => {
    setActiveTab(preferredTab ?? 'overview')
    // Chỉ đặt lại khi đổi thiên thể; preferredTab đổi giữa chừng (bấm địa danh) không giật tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id])

  useEffect(() => {
    if (preferredTab === 'anchors' && hasAnchors) setActiveTab('anchors')
  }, [preferredTab, hasAnchors])

  if (panelCollapsed) {
    return (
      <button
        type="button"
        data-explore-tour="explore-panel-expand"
        onClick={() => setPanelCollapsed(false)}
        className="ds-glass-strong fixed left-4 top-28 z-[24] flex h-12 items-center gap-2 rounded-full pl-3 pr-4 text-sm font-medium text-ds-text transition hover:border-ds-accent/50"
        aria-label={t('explore.showcaseOpenPanel')}
        title={t('explore.showcaseOpenPanelTitle')}
      >
        <ChevronsRight className="h-5 w-5 text-ds-accent" strokeWidth={1.75} />
        <span className="max-w-[12rem] truncate">{item?.displayName || t('explore.showcaseOpenPanel')}</span>
      </button>
    )
  }

  const badge = String(panelConfig?.stateBadge || '').trim()
  const overviewBlocks = panelConfig?.overviewBlocks || []
  const hasOverviewBlocks = overviewBlocks.some(blockHasRenderableContent)
  const overviewLead = firstTextBlock(overviewBlocks)
  const subtitle = badge || museumLabelVi || overviewLead?.title || ''
  const museumBlurb = item?.museumBlurbVi?.trim() || ''
  const leadBody = overviewLead?.body?.trim() || ''
  /** Đoạn lead — không lặp body của overviewBlocks (CMS đã render qua PanelBlock). */
  const description = hasOverviewBlocks
    ? museumBlurb && museumBlurb !== leadBody
      ? museumBlurb
      : ''
    : museumBlurb || leadBody

  const isEarth = item ? entityHasFossilsTab(item.id) : false
  const showDeepHistory = Boolean(hasDeepHistory && onOpenDeepHistory && item)
  const showSatellites = satelliteChildren.length > 0 && Boolean(hostPlanetName)

  return (
    <aside
      data-explore-tour="explore-panel"
      className={clsx(
        'ds-glass-strong ds-fade-up fixed z-[24] flex min-h-0 flex-col overflow-hidden rounded-ds-panel',
        // Mobile: tấm nửa trên; md+: cột trái cao theo màn (dưới thanh công cụ, trên thanh thời gian).
        'left-2 right-2 top-[6.75rem] max-h-[52dvh]',
        'sm:left-4 sm:right-auto sm:w-[min(420px,calc(100vw-2rem))]',
        'md:top-[7rem] md:bottom-[5.75rem] md:max-h-none',
        hideBelowLg && 'max-lg:hidden',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{ background: 'radial-gradient(ellipse 80% 100% at 20% 0%, color-mix(in srgb, var(--color-accent) 22%, transparent), transparent 70%)' }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-ds-accent to-transparent opacity-70" />

      {/* Header */}
      <header className="relative shrink-0 px-5 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ds-accent shadow-[0_0_10px_var(--color-accent)]" />
          <p className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-ds-accent">
            {/* Danh mục chỉ có ở client → nhãn nhóm hiện sau mount, tránh lệch hydration. */}
            <span suppressHydrationWarning>{formatGroupLabel(item?.group, t)}</span>
          </p>
          <button
            type="button"
            onClick={() => setPanelCollapsed(true)}
            className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] text-ds-muted transition hover:border-white/25 hover:bg-white/[0.06] hover:text-ds-text"
            aria-label={t('explore.showcaseCollapse')}
            title={t('explore.showcaseCollapseTitle')}
          >
            <ChevronsLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        <h2 className="mt-2 font-display text-[1.9rem] font-semibold uppercase leading-[1.05] tracking-[-0.02em] text-ds-text [text-shadow:0_0_32px_color-mix(in_srgb,var(--color-accent)_35%,transparent)]">
          {item?.displayName || (subtitle ? 'Đang tải…' : t('explore.showcaseNoneSelected'))}
        </h2>
        {subtitle ? <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-ds-muted">{subtitle}</p> : null}
      </header>

      {/* Tabs */}
      {tabs.length > 1 ? (
        <nav
          className="relative shrink-0 border-y border-white/[0.06] px-3"
          data-explore-tour="explore-panel-tabs"
          aria-label="Nội dung thiên thể"
        >
          <div role="tablist" className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
            {tabs.map((tab) => {
              const active = tab.id === safeTab
              const Icon = TAB_ICONS[tab.id]
              const count = tabCounts[tab.id]
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={clsx(
                    'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors',
                    active ? 'bg-ds-accent-soft text-ds-text shadow-[inset_0_0_0_1px_var(--color-accent-strong)]' : 'text-ds-muted hover:bg-white/[0.06] hover:text-ds-text',
                  )}
                >
                  <Icon className={clsx('h-4 w-4', active ? 'text-ds-accent' : 'text-white/45')} strokeWidth={1.75} />
                  {tab.label}
                  {count ? (
                    <span className={clsx('rounded-full px-1.5 font-mono text-[11px] tabular-nums', active ? 'bg-ds-accent/25 text-ds-text' : 'bg-white/[0.08] text-ds-subtle')}>
                      {count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </nav>
      ) : (
        <div className="shrink-0 border-t border-white/[0.06]" />
      )}

      {/* Một vùng cuộn duy nhất */}
      <section className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4" role="tabpanel">
        {safeTab === 'overview' ? (
          <>
            {liveSlot ? <div>{liveSlot}</div> : null}
            {learningStepsSlot ? <div>{learningStepsSlot}</div> : null}
            {description ? <p className="text-[15px] leading-[1.7] text-ds-text/85">{description}</p> : null}
            {overviewBlocks.length ? (
              <div className="space-y-3">
                {overviewBlocks.map((b, idx) => (
                  <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
                ))}
              </div>
            ) : null}

            {hasAnchors ? (
              <button
                type="button"
                onClick={() => setActiveTab('anchors')}
                className="group flex w-full items-center gap-3 rounded-xl border border-orange-300/25 bg-orange-300/[0.07] px-3.5 py-3 text-left transition hover:border-orange-300/50 hover:bg-orange-300/[0.12]"
              >
                <MapPin className="h-5 w-5 shrink-0 text-orange-300" strokeWidth={1.75} />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold text-ds-text">{anchorCount} địa danh trên bề mặt</span>
                  <span className="block text-[12.5px] text-ds-muted">Bay tới tận nơi, xem ảnh thật và kiểm tra nhanh</span>
                </span>
                <ArrowRight className="h-4 w-4 text-orange-200 transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : null}

            {showSatellites ? (
              <div>
                <SectionLabel icon={Orbit}>{t('explore.showcaseSatellitesOf', { planet: hostPlanetName ?? '' })}</SectionLabel>
                <div className="flex flex-wrap gap-1.5">
                  {satelliteChildren.map((child) => {
                    const selected = child.active || activeEntityId === child.id
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => onSelectSatellite?.(child.id)}
                        className={clsx(
                          'rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition',
                          selected
                            ? 'border-ds-accent-strong bg-ds-accent-soft text-white'
                            : 'border-white/[0.1] bg-ds-surface/50 text-white/80 hover:border-white/25 hover:bg-white/[0.08]',
                        )}
                      >
                        {child.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {conceptChipsSlot ??
              (conceptChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {conceptChips.slice(0, 8).map((c) => (
                    <span key={c.id} className="rounded-lg border border-white/[0.08] bg-ds-surface/50 px-2.5 py-1 text-[12px] text-white/70">
                      {c.title || c.id}
                    </span>
                  ))}
                </div>
              ) : null)}

            {crossViewSlot ? <div>{crossViewSlot}</div> : null}

            {gamification && item ? <GamificationSection gamification={gamification} itemId={item.id} t={t} /> : null}

            {relatedSlot ? <div className="border-t border-white/[0.06] pt-4">{relatedSlot}</div> : null}
          </>
        ) : null}

        {safeTab === 'anchors' ? anchorsSlot : null}

        {safeTab === 'physical' ? (
          <div className="space-y-3">
            {(panelConfig?.physicalBlocks || []).map((b, idx) => (
              <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
            ))}
          </div>
        ) : null}

        {safeTab === 'sky' ? (
          <div className="space-y-2.5">
            {(panelConfig?.skyBlocks || []).map((b, idx) => (
              <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
            ))}
            {learningLinks.map((row) => (
              <a
                key={row.lessonId}
                href={row.href}
                className="block rounded-xl border border-white/[0.08] bg-ds-surface/50 px-3.5 py-3 text-[14px] text-ds-accent transition hover:border-ds-accent-strong hover:bg-ds-accent-soft"
              >
                {row.title}
              </a>
            ))}
            {courseLessonLinks.map((row) => (
              <a
                key={row.lessonId}
                href={row.href}
                className="block rounded-xl border border-amber-300/20 bg-ds-surface/50 px-3.5 py-3 text-[14px] text-amber-200 transition hover:border-amber-300/50"
              >
                <span className="mr-1.5 text-[11px] uppercase tracking-wide text-amber-300/70">Khóa học</span>
                {row.title}
              </a>
            ))}
          </div>
        ) : null}

        {safeTab === 'overview' && !description && !overviewBlocks.length && !hasAnchors && !showSatellites ? (
          <p className="text-[13px] text-white/50">{t('explore.showcaseEmptyPanel')}</p>
        ) : null}
      </section>

      {/* Footer hành động */}
      <footer data-explore-tour="explore-panel-lessons" className="shrink-0 space-y-2 border-t border-white/[0.06] px-5 py-2.5 sm:py-3">
        {showDeepHistory ? (
          <button
            type="button"
            data-explore-tour="explore-deep-history"
            onClick={onOpenDeepHistory}
            title={isEarth ? t('explore.showcaseEarthFossilsHint') : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ds-accent px-4 py-2 sm:py-2.5 text-[12px] font-bold uppercase tracking-[0.14em] text-ds-accent-fg shadow-[0_8px_28px_color-mix(in_srgb,var(--color-accent)_35%,transparent)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <History className="h-4 w-4" strokeWidth={2} />
            {t('explore.showcaseDeepHistory')}
          </button>
        ) : null}
        {/* Màn hẹp: dòng này nhường chỗ cho nội dung (bài học vẫn có ở tab Bầu trời & lộ trình). */}
        <div className="hidden items-center justify-between gap-2 sm:flex">
          <p className="text-[12.5px] text-ds-subtle">{learningLinks.length} bài trên lộ trình của bạn</p>
          {learningLinks[0] ? (
            <a
              href={learningLinks[0].href}
              className="rounded-full border border-ds-accent-strong px-3.5 py-1.5 text-[12.5px] font-medium text-ds-accent transition hover:bg-ds-accent-soft"
            >
              Lộ trình học →
            </a>
          ) : null}
        </div>
      </footer>
    </aside>
  )
}

function GamificationSection({
  gamification,
  itemId,
  t,
}: {
  gamification: ShowcaseGamificationStrip
  itemId: string
  t: (key: string, vars?: Record<string, string | number>) => string
}) {
  const hasStories = Boolean(gamification.planetStories?.length)
  const showOrbit = Boolean(gamification.showOrbitUnlock && gamification.orbitUnlocked === false)
  if (!hasStories && !showOrbit) return null
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <SectionLabel icon={Sparkles}>{t('explore.showcaseStoryTour')}</SectionLabel>
        <span className="mb-2.5 text-[12px] text-white/55">
          {t('explore.showcaseYourGems')} <span className="font-semibold tabular-nums text-ds-gem">{gamification.gemBalance}</span>
        </span>
      </div>
      {showOrbit ? (
        <button
          type="button"
          disabled={gamification.unlockPending === 'orbit'}
          onClick={() => gamification.onUnlockOrbit?.(itemId)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-950/30 px-3 py-2.5 text-[12px] font-semibold text-amber-100 transition hover:bg-amber-900/35 disabled:opacity-50"
        >
          <Orbit className="h-4 w-4" strokeWidth={1.75} />
          {(gamification.orbitCost ?? 55) > 0
            ? t('explore.showcaseUnlockOrbit', { cost: gamification.orbitCost ?? 55 })
            : t('explore.showcaseUnlockOrbitFree')}
        </button>
      ) : null}
      {gamification.planetStories?.map((story) => (
        <div key={story.id} className="rounded-xl border border-white/[0.08] bg-ds-surface/40 px-3.5 py-3">
          <p className="text-[14px] font-semibold text-white">{story.title}</p>
          <p className="mt-0.5 line-clamp-2 text-[12.5px] text-white/55">{story.detail}</p>
          {story.storyUnlocked ? (
            <button
              type="button"
              disabled={!story.hasWaypoints}
              onClick={() => gamification.onPlayStory?.(story.id)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-ds-accent-strong bg-ds-accent-soft px-3 py-1.5 text-[12px] font-semibold text-ds-accent transition hover:brightness-110 disabled:opacity-40"
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              {story.hasWaypoints ? t('explore.playTour') : t('explore.comingSoon')}
            </button>
          ) : (
            <button
              type="button"
              disabled={gamification.unlockPending === 'story' || !story.hasWaypoints}
              onClick={() => gamification.onUnlockStory?.(story.unlockEntityId)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-[12px] font-semibold text-white/80 transition hover:bg-white/[0.06] disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5 text-ds-accent" strokeWidth={1.75} />
              {story.storyCost > 0
                ? t('explore.showcaseUnlockStory', { cost: story.storyCost })
                : t('explore.showcaseUnlockStoryFree')}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

function PanelBlock({ block }: { block: ShowcasePanelBlockDTO }) {
  if (!block) return null
  const variant = block.style?.variant || 'glass'
  const align = block.style?.align || 'left'
  const baseClass =
    variant === 'minimal'
      ? 'rounded-xl border border-transparent bg-transparent p-1'
      : variant === 'solid'
        ? 'rounded-xl border p-3.5'
        : 'rounded-xl border border-white/[0.07] bg-white/[0.03] p-4'
  const textAlignClass = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
  const style: React.CSSProperties = {
    backgroundColor: block.style?.bgColor || undefined,
    borderColor: block.style?.borderColor || undefined,
    color: block.style?.textColor || undefined,
  }
  const accent = block.style?.accentColor || 'var(--color-accent)'

  if (block.type === 'image' && block.imageUrl) {
    return (
      <div className={`${baseClass} ${textAlignClass}`} style={style}>
        {block.title ? <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p> : null}
        {block.body ? <p className="mb-2 text-[13.5px] leading-relaxed text-white/70">{block.body}</p> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={block.imageUrl}
          alt={block.title || 'panel image'}
          className="mx-auto w-full max-h-[min(320px,45vh)] rounded-lg border border-white/[0.08] bg-black/25 object-contain"
        />
      </div>
    )
  }

  if (block.type === 'chart' && Array.isArray(block.points) && block.points.length > 0) {
    const max = Math.max(...block.points.map((p: { label: string; value: number }) => Number(p.value || 0)), 1)
    return (
      <div className={`${baseClass} ${textAlignClass}`} style={style}>
        {block.title ? <p className="mb-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p> : null}
        <div className="space-y-2.5">
          {block.points.map((p: { label: string; value: number }) => (
            <div key={`${p.label}-${p.value}`}>
              <div className="flex justify-between text-[13px] text-white/65">
                <span>{p.label}</span>
                <span className="font-semibold text-white">{p.value}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{ backgroundColor: accent, width: `${Math.max(4, Math.min(100, (Number(p.value) / max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        {block.body ? <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/70">{block.body}</p> : null}
      </div>
    )
  }

  if (block.type === 'text' || block.body || block.title) {
    return (
      <div className={`${baseClass} ${textAlignClass}`} style={style}>
        {block.title ? <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p> : null}
        {block.body ? <p className="mt-1.5 text-[14.5px] leading-[1.7] text-ds-text/85">{block.body}</p> : null}
      </div>
    )
  }

  return null
}
