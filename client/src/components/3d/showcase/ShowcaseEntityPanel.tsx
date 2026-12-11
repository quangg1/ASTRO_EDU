'use client'

import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import { BookOpen, ChevronsLeft, ChevronsRight, History, Orbit, Sparkles, Stars, Weight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ResolvedNasaCatalogItem } from '@/features/content3d/showcase/lib/mergeShowcaseCatalog'
import type { ShowcaseOrbitEntity } from '@/features/content3d/showcase/lib/showcaseEntities'
import type { ShowcasePanelBlockDTO, ShowcasePanelConfigDTO } from '@/features/content3d/showcase/public'
import { entityHasFossilsTab } from '@/app/studio/showcase-entities/entityHistoryCapability'

type LessonLink = { lessonId: string; title: string; href: string }
type ConceptChip = { id: string; title?: string | null }
type TabId = 'overview' | 'physical' | 'sky'

export type ShowcaseSatellitePickerItem = {
  id: string
  name: string
  active: boolean
}

import type { ShowcaseStoryViewModel } from '@/app/explore/hooks/useExploreShowcaseGamification'
import { useT } from '@/i18n/public'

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

function tabHint(
  t: (key: string, vars?: Record<string, string | number>) => string,
  tab: TabId,
  ctx: { blocks: number; concepts: number; lessons: number },
): string {
  if (tab === 'overview') {
    if (ctx.concepts > 0) return `${ctx.concepts} ${t('explore.showcaseTabConcepts')}`
    if (ctx.blocks > 0) return t('explore.showcaseHintItems', { count: ctx.blocks })
    return t('explore.showcaseTabOverview')
  }
  if (tab === 'physical') {
    if (ctx.blocks > 0) return `${ctx.blocks} ${t('explore.showcaseTabMetrics')}`
    return t('explore.showcaseTabPhysics')
  }
  if (ctx.lessons > 0) return `${ctx.lessons} ${t('explore.showcaseTabLessons')}`
  if (ctx.blocks > 0) return t('explore.showcaseHintItems', { count: ctx.blocks })
  return t('explore.showcaseTabSky')
}

const TAB_ICONS: Record<TabId, typeof BookOpen> = {
  overview: BookOpen,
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
  relatedSlot,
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
  /** Explore: bước học + chip concept (trên tabs). */
  learningStepsSlot?: ReactNode
  conceptChipsSlot?: ReactNode
  /** Explore: chuyển sang La bàn chòm sao / hệ Mặt Trời. */
  crossViewSlot?: ReactNode
  /** Explore: "Liên quan" từ đồ thị tri thức (bài học, khái niệm, thiên thể lân cận). */
  relatedSlot?: ReactNode
}) {
  const { t } = useT()
  const tabs = useMemo(() => {
    const next: Array<{ id: TabId; label: string }> = []
    const wanted = Array.isArray(panelConfig?.tabs) ? panelConfig?.tabs : null
    const include = (id: TabId) => !!wanted && wanted.includes(id)
    const lbl = panelConfig?.tabLabels || {}
    if (include('overview')) next.push({ id: 'overview', label: String(lbl.overview || t('explore.showcaseTabOverview')) })
    if (include('physical')) next.push({ id: 'physical', label: String(lbl.physical || t('explore.showcaseTabPhysics')) })
    if (include('sky')) next.push({ id: 'sky', label: String(lbl.sky || t('explore.showcaseTabSky')) })
    return next
  }, [panelConfig?.tabs, panelConfig?.tabLabels, t])

  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const safeTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0]?.id ?? 'overview'

  const tabCounts = useMemo(
    () => ({
      overview: (panelConfig?.overviewBlocks || []).length,
      physical: (panelConfig?.physicalBlocks || []).length,
      sky: (panelConfig?.skyBlocks || []).length,
    }),
    [panelConfig?.overviewBlocks, panelConfig?.physicalBlocks, panelConfig?.skyBlocks],
  )

  useEffect(() => {
    setActiveTab('overview')
  }, [item?.id])

  if (panelCollapsed) {
    return (
      <button
        type="button"
        data-explore-tour="explore-panel-expand"
        onClick={() => setPanelCollapsed(false)}
        className="ds-glass-strong fixed left-4 top-28 z-[24] flex h-11 w-11 items-center justify-center rounded-full text-ds-muted transition hover:border-ds-accent/50 hover:text-ds-text"
        aria-label={t('explore.showcaseOpenPanel')}
        title={t('explore.showcaseOpenPanelTitle')}
      >
        <ChevronsRight className="h-5 w-5" strokeWidth={1.75} />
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

  return (
    <aside
      data-explore-tour="explore-panel"
      className="ds-glass-strong ds-fade-up fixed left-3 top-28 z-[24] flex max-h-[42dvh] w-[min(392px,calc(100vw-1.5rem))] md:max-h-[calc(100dvh-8.5rem)] min-h-0 flex-col overflow-hidden rounded-ds-panel sm:left-4"
    >
      {/* vệt màu hành tinh phía trên — đổi theo --planet-accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{ background: 'radial-gradient(ellipse 80% 100% at 20% 0%, color-mix(in srgb, var(--color-accent) 22%, transparent), transparent 70%)' }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-ds-accent to-transparent opacity-70" />
      <header className="relative shrink-0 px-5 pb-4 pt-5">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ds-accent shadow-[0_0_10px_var(--color-accent)]" />
          <p className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-ds-accent">
            {formatGroupLabel(item?.group, t)}
          </p>
        </div>
        <h2 className="mt-2.5 font-display text-[1.75rem] font-semibold uppercase leading-[1.02] tracking-[-0.02em] text-ds-text [text-shadow:0_0_32px_color-mix(in_srgb,var(--color-accent)_35%,transparent)]">
          {item?.displayName || t('explore.showcaseNoneSelected')}
        </h2>
        {subtitle ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ds-muted">{subtitle}</p>
        ) : null}
      </header>

      {satelliteChildren.length > 0 && hostPlanetName ? (
        <div className="shrink-0 border-b border-white/[0.06] px-5 pb-2.5">
          <div className="mb-1.5 flex items-center gap-2">
            <Orbit className="h-3.5 w-3.5 text-ds-accent" strokeWidth={1.75} />
            <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-ds-subtle">
              {t('explore.showcaseSatellitesOf', { planet: hostPlanetName })}
            </p>
          </div>
          <div className="flex max-h-[4.25rem] flex-wrap gap-1 overflow-y-auto pr-0.5">
            {satelliteChildren.map((child) => {
              const selected = child.active || activeEntityId === child.id
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectSatellite?.(child.id)}
                  className={clsx(
                    'rounded-full border px-2.5 py-1 text-left transition',
                    selected
                      ? 'border-ds-accent-strong bg-ds-accent-soft text-white shadow-[inset_0_0_0_1px_var(--color-accent-strong)]'
                      : 'border-white/[0.1] bg-ds-surface/50 text-white/75 hover:border-white/25 hover:bg-white/[0.08]',
                  )}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.08em]">{child.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {tabs.length > 0 ? (
        <div
          className="relative shrink-0 border-b border-white/[0.06] px-5 py-2.5"
          data-explore-tour="explore-panel-tabs"
        >
          <div className="mb-2 flex items-center justify-end">
            <button
              type="button"
              onClick={() => setPanelCollapsed(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] text-ds-muted transition hover:border-white/25 hover:bg-white/[0.06] hover:text-ds-text"
              aria-label={t('explore.showcaseCollapse')}
              title={t('explore.showcaseCollapseTitle')}
            >
              <ChevronsLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <div
            className={clsx(
              'grid gap-2',
              tabs.length >= 3 ? 'grid-cols-3' : tabs.length === 2 ? 'grid-cols-2' : 'grid-cols-1',
            )}
          >
            {tabs.map((tab) => {
              const active = tab.id === safeTab
              const Icon = TAB_ICONS[tab.id]
              const hint = tabHint(t, tab.id, {
                blocks: tabCounts[tab.id],
                concepts: conceptChips.length,
                lessons: learningLinks.length,
              })
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={clsx(
                    'group rounded-xl border px-2.5 py-2 text-left transition-[background-color,border-color,box-shadow] duration-200',
                    active
                      ? 'border-ds-accent-strong bg-ds-accent-soft shadow-[inset_0_0_0_1px_var(--color-accent-strong)]'
                      : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]',
                  )}
                >
                  <Icon
                    className={clsx(
                      'mb-2 h-3.5 w-3.5',
                      active ? 'text-ds-accent' : 'text-white/35 group-hover:text-white/55',
                    )}
                    strokeWidth={1.75}
                  />
                  <p
                    className={clsx(
                      'text-[9px] font-medium uppercase tracking-[0.14em]',
                      active ? 'text-ds-accent' : 'text-white/40',
                    )}
                  >
                    {tab.label}
                  </p>
                  <p className={clsx('mt-0.5 truncate text-[11px] font-semibold', active ? 'text-white' : 'text-white/70')}>
                    {hint}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="shrink-0 border-b border-white/[0.06] px-5 py-2">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPanelCollapsed(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] text-ds-muted transition hover:border-white/25 hover:bg-white/[0.06] hover:text-ds-text"
              aria-label={t('explore.showcaseCollapse')}
              title={t('explore.showcaseCollapseTitle')}
            >
              <ChevronsLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}

      <section className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-5 py-3">
        {crossViewSlot ? <div className="shrink-0">{crossViewSlot}</div> : null}
        {learningStepsSlot ? <div className="shrink-0">{learningStepsSlot}</div> : null}

        {safeTab === 'overview' && description ? (
          <p className="text-[13.5px] leading-[1.7] text-ds-text/80">{description}</p>
        ) : null}

        {safeTab === 'overview' ? (
          <>
            {(panelConfig?.overviewBlocks || []).map((b, idx) => (
              <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
            ))}
            {conceptChipsSlot ??
              (conceptChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {conceptChips.slice(0, 8).map((c) => (
                    <span
                      key={c.id}
                      className="rounded-lg border border-white/[0.08] bg-ds-surface/50 px-2 py-1 text-[10px] text-white/55"
                    >
                      {c.title || c.id}
                    </span>
                  ))}
                </div>
              ) : null)}
            {relatedSlot ? <div className="border-t border-white/[0.06] pt-3">{relatedSlot}</div> : null}
          </>
        ) : null}

        {safeTab === 'physical' ? (
          <div className="space-y-2.5">
            {(panelConfig?.physicalBlocks || []).map((b, idx) => (
              <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
            ))}
          </div>
        ) : null}

        {safeTab === 'sky' ? (
          <div className="space-y-2">
            {(panelConfig?.skyBlocks || []).map((b, idx) => (
              <PanelBlock key={b.id || `${b.type}-${idx}`} block={b} />
            ))}
            {learningLinks.map((row) => (
              <a
                key={row.lessonId}
                href={row.href}
                className="block rounded-xl border border-white/[0.08] bg-ds-surface/50 px-3 py-2.5 text-sm text-ds-accent transition hover:border-ds-accent-strong hover:bg-ds-accent-soft"
              >
                {row.title}
              </a>
            ))}
            {courseLessonLinks.map((row) => (
              <a
                key={row.lessonId}
                href={row.href}
                className="block rounded-xl border border-amber-300/20 bg-ds-surface/50 px-3 py-2.5 text-sm text-amber-200 transition hover:border-amber-300/50"
              >
                <span className="mr-1.5 text-[10px] uppercase tracking-wide text-amber-300/70">Khóa học</span>
                {row.title}
              </a>
            ))}
          </div>
        ) : null}

        {tabs.length === 0 &&
        !(panelConfig?.overviewBlocks || []).length &&
        !(panelConfig?.physicalBlocks || []).length &&
        !(panelConfig?.skyBlocks || []).length &&
        !description ? (
          <p className="text-[12px] text-white/45">{t('explore.showcaseEmptyPanel')}</p>
        ) : null}
      </section>

      {gamification && item ? (
        <div className="shrink-0 space-y-2.5 border-t border-white/[0.06] px-5 py-3">
          <div className="flex items-center justify-between text-[11px] text-white/45">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-ds-accent" strokeWidth={1.75} />
              {t('explore.showcaseYourGems')}
            </span>
            <span className="tabular-nums font-semibold text-ds-gem">{gamification.gemBalance}</span>
          </div>

          {gamification.showOrbitUnlock && gamification.orbitUnlocked === false ? (
            <button
              type="button"
              disabled={gamification.unlockPending === 'orbit'}
              onClick={() => gamification.onUnlockOrbit?.(item.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-950/30 px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-100 transition hover:bg-amber-900/35 disabled:opacity-50"
            >
              <Orbit className="h-3.5 w-3.5" strokeWidth={1.75} />
              {t('explore.showcaseUnlockOrbit', { cost: gamification.orbitCost ?? 55 })}
            </button>
          ) : null}

          {gamification.planetStories && gamification.planetStories.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">
                {t('explore.showcaseStoryTour')}
              </p>
              {gamification.planetStories.map((story) => (
                <div
                  key={story.id}
                  className="rounded-xl border border-white/[0.08] bg-ds-surface/40 px-3 py-2.5"
                >
                  <p className="text-[11px] font-semibold text-white">{story.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-white/45">{story.detail}</p>
                  {story.storyUnlocked ? (
                    <button
                      type="button"
                      disabled={!story.hasWaypoints}
                      onClick={() => gamification.onPlayStory?.(story.id)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-ds-accent-strong bg-ds-accent-soft px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ds-accent transition hover:brightness-110 disabled:opacity-40"
                    >
                      <BookOpen className="h-3 w-3" strokeWidth={1.75} />
                      {story.hasWaypoints ? t('explore.playTour') : t('explore.comingSoon')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        gamification.unlockPending === 'story' || !story.hasWaypoints
                      }
                      onClick={() => gamification.onUnlockStory?.(story.unlockEntityId)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white/75 transition hover:bg-white/[0.06] disabled:opacity-40"
                    >
                      <Sparkles className="h-3 w-3 text-ds-accent" strokeWidth={1.75} />
                      {t('explore.showcaseUnlockStory', { cost: story.storyCost })}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {showDeepHistory ? (
        <div className="shrink-0 px-5 pb-4 pt-1">
          <button
            type="button"
            data-explore-tour="explore-deep-history"
            onClick={onOpenDeepHistory}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ds-accent px-4 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-ds-accent-fg shadow-[0_8px_28px_color-mix(in_srgb,var(--color-accent)_35%,transparent)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <History className="h-4 w-4" strokeWidth={2} />
            {t('explore.showcaseDeepHistory')}
          </button>
          {isEarth ? (
            <p className="mt-2 text-center text-[10px] leading-snug text-white/40">
              {t('explore.showcaseEarthFossilsHint')}
            </p>
          ) : null}
        </div>
      ) : null}

      <footer
        data-explore-tour="explore-panel-lessons"
        className="flex shrink-0 items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-2.5"
      >
        <p className="text-[11px] text-ds-subtle">
          {learningLinks.length} bài trên lộ trình của bạn
        </p>
        {learningLinks[0] ? (
          <a
            href={learningLinks[0].href}
            className="rounded-full border border-ds-accent-strong px-3 py-1 text-[11px] font-medium text-ds-accent transition hover:bg-ds-accent-soft"
          >
            Lộ trình học →
          </a>
        ) : null}
      </footer>
    </aside>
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
        ? 'rounded-xl border p-3'
        : 'rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5'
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
        {block.title ? <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p> : null}
        {block.body ? <p className="mb-2 text-[12px] leading-relaxed text-white/60">{block.body}</p> : null}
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
        {block.title ? <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p> : null}
        <div className="space-y-2">
          {block.points.map((p: { label: string; value: number }) => (
            <div key={`${p.label}-${p.value}`}>
              <div className="flex justify-between text-[11px] text-white/55">
                <span>{p.label}</span>
                <span className="font-semibold text-white">{p.value}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: accent,
                    width: `${Math.max(4, Math.min(100, (Number(p.value) / max) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        {block.body ? <p className="mt-2 text-[12px] leading-relaxed text-white/60">{block.body}</p> : null}
      </div>
    )
  }

  if (block.type === 'text' || block.body || block.title) {
    return (
      <div className={`${baseClass} ${textAlignClass}`} style={style}>
        {block.title ? (
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ds-subtle">{block.title}</p>
        ) : null}
        {block.body ? <p className="mt-1 text-[13px] leading-[1.65] text-ds-text/85">{block.body}</p> : null}
      </div>
    )
  }

  return null
}
