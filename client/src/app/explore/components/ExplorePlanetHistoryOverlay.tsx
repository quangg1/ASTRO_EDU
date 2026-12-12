'use client'

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { clsx } from 'clsx'
import { ArrowLeft, BookOpen, ChevronsRight, CircleHelp, Gem, Leaf, Wind, X } from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import { FOSSIL_HIGHLIGHTS, FossilDetailDock, useFossilHighlightStore, useSceneCommandStore } from '@/features/content3d/earth/public'
import {
  NarrativeBeatDetailLeft,
  NarrativeBeatDetailRight,
  NarrativeBottomDock,
  NarrativeEarthFossilPanel,
  usePlanetNarrativeStore,
} from '@/features/content3d/narrative/public'
import type { ExploreLessonLink } from '../hooks/types'
import { useDeepHistoryGemRewards } from '../hooks/useDeepHistoryGemRewards'

type Props = {
  planetHistoryLabel: string
  planetHistoryLessonLinks: ExploreLessonLink[]
  planetHistoryEntityId: string | null
  onClose: () => void
}

const EARTH_ENTITY_ID = 'planet-earth'
/** Khớp breakpoint CSS `.explore-deep-history-shell` (globals.css). */
const NARROW_QUERY = '(max-width: 900px)'
const HINT_KEY = 'explore.deepHistory.hintSeen.v1'

/** Ngăn chi tiết: bên phải (desktop) / tab của tấm dưới (màn hẹp). Mỗi lần chỉ mở một. */
type DrawerId = 'atmosphere' | 'fossils' | 'lessons'
type SheetTab = 'stage' | DrawerId

/** Layout effect: chọn bố cục trước khi vẽ để màn hẹp không nháy bố cục desktop. */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function useNarrowViewport(): boolean {
  const [narrow, setNarrow] = useState(false)
  useIsoLayoutEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY)
    const update = () => setNarrow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return narrow
}

/** Gợi ý một lần cho người mới (đóng thì nhớ trong localStorage; nút ? mở lại). */
function useFirstVisitHint(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    try {
      if (!window.localStorage.getItem(HINT_KEY)) setOpen(true)
    } catch {
      // localStorage bị chặn — không hiện gợi ý tự động
    }
  }, [])
  const set = (next: boolean) => {
    setOpen(next)
    if (!next) {
      try {
        window.localStorage.setItem(HINT_KEY, '1')
      } catch {
        // bỏ qua
      }
    }
  }
  return [open, set]
}

/** Nhãn catalog có thể chưa tải (offline) → tránh hiện id thô “planet-earth”. */
function displayLabel(label: string, entityId: string | null): string {
  if (entityId === EARTH_ENTITY_ID && (!label || label === entityId)) return 'Trái Đất'
  if (entityId && label === entityId) {
    return entityId.replace(/^(planet|moon|sc)-/, '').replace(/-/g, ' ')
  }
  return label
}

function LessonsPanel({ links, onClose }: { links: ExploreLessonLink[]; onClose?: () => void }) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-black/60 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200">Bài học liên quan · {links.length}</h3>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-full p-1 text-ds-muted hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {links.length === 0 ? (
          <p className="px-1 text-[13px] text-ds-muted">Chưa có bài học gắn với giai đoạn này.</p>
        ) : (
          <ul className="space-y-1.5">
            {links.map((row) => (
              <li key={row.lessonId}>
                <Link
                  href={row.href}
                  className="flex items-start gap-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[13.5px] leading-snug text-slate-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.06]"
                >
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden />
                  <span>{row.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}

function FossilsPanel() {
  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2">
      <FossilDetailDock />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <NarrativeEarthFossilPanel />
      </div>
    </div>
  )
}

/** Gợi ý cách dùng — hiện lần đầu, mở lại bằng nút “?”. */
function FirstVisitHint({ isEarth, narrow, onClose }: { isEarth: boolean; narrow: boolean; onClose: () => void }) {
  return (
    <div className="pointer-events-auto mx-auto w-[min(34rem,calc(100%-1rem))] rounded-2xl border border-cyan-300/25 bg-[rgba(4,10,24,0.88)] p-4 shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-200">Cách khám phá</p>
        <button type="button" onClick={onClose} aria-label="Đóng gợi ý" className="-m-1 rounded-full p-1 text-ds-muted hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
      <ol className="mt-2 space-y-1.5 text-[14px] leading-snug text-slate-100">
        <li>
          <b className="text-white">1.</b> Bấm <b>▶</b> ở dòng thời gian bên dưới để xem {isEarth ? '4,6 tỷ năm' : 'các giai đoạn'} trôi qua — hoặc bấm từng mốc, phím ← →.
        </li>
        <li>
          <b className="text-white">2.</b> {narrow ? 'Tab “Giai đoạn” bên dưới' : 'Panel bên trái'} kể chuyện gì xảy ra ở giai đoạn đang xem.
        </li>
        <li>
          <b className="text-white">3.</b> Muốn sâu hơn, mở {narrow ? 'các tab' : 'các ngăn bên phải'}: {isEarth ? 'Khí quyển, Hóa thạch, Bài học' : 'Chi tiết, Bài học'}.
          {isEarth ? ' Chấm sáng trên quả cầu là nơi tìm thấy hóa thạch.' : ''}
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-3 rounded-full bg-cyan-300 px-4 py-1.5 text-[13px] font-semibold text-[#042028] hover:brightness-110"
      >
        Đã hiểu, bắt đầu
      </button>
    </div>
  )
}

/**
 * Deep History — mở dần cho người mới:
 * - Mặc định: quả cầu ở giữa, thẻ giai đoạn bên trái (thu gọn được), dòng thời gian dưới cùng.
 * - Chi tiết (Khí quyển / Hóa thạch / Bài học) nằm trong ngăn bên phải, mở MỘT ngăn mỗi lần từ thanh tab dọc.
 * - Màn hẹp (≤900px): quả cầu phía trên; tấm dưới có tab thu gọn được; dòng thời gian dưới cùng.
 * Trái Đất: đây là lối vào duy nhất cho lịch sử 4,6 tỷ năm (link `?stage=` cũ được chuyển về đây).
 */
/** Đang zoom vào một hóa thạch / một ngành → luôn có lối thoát rõ ràng (nút + phím Esc). */
function FossilFocusExitChip() {
  const focusedFossil = useSceneCommandStore((s) => s.focusedFossil)
  const flyToTarget = useSceneCommandStore((s) => s.flyToTarget)
  const exitFossilFocus = useSceneCommandStore((s) => s.exitFossilFocus)
  const highlightId = useFossilHighlightStore((s) => s.selectedId)
  const active = Boolean(focusedFossil || flyToTarget)
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return
      exitFossilFocus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, exitFossilFocus])
  if (!active) return null
  const highlightName = highlightId ? FOSSIL_HIGHLIGHTS.find((h) => h.id === highlightId)?.nameVi : null
  const name = highlightName || focusedFossil?.name || flyToTarget?.fossil?.name
  const label = name ? name : flyToTarget?.mode === 'phylum' ? 'một ngành hóa thạch' : 'hóa thạch'
  return (
    <button
      type="button"
      onClick={exitFossilFocus}
      className="pointer-events-auto absolute left-1/2 top-1 z-20 flex max-w-[92%] -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-300/35 bg-black/70 py-1.5 pl-3 pr-1.5 text-[12.5px] text-slate-100 shadow-lg backdrop-blur-md transition hover:border-emerald-300/70"
    >
      <span className="truncate">
        Đang xem <em className="font-medium text-emerald-200">{label}</em>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white">
        <X className="h-3.5 w-3.5" aria-hidden /> Xem toàn Trái Đất
        <kbd className="ml-1 hidden rounded border border-white/20 px-1 font-mono text-[10px] text-slate-300 sm:inline">Esc</kbd>
      </span>
    </button>
  )
}

export function ExplorePlanetHistoryOverlay({
  planetHistoryLabel,
  planetHistoryLessonLinks,
  planetHistoryEntityId,
  onClose,
}: Props) {
  const isEarth = planetHistoryEntityId === EARTH_ENTITY_ID
  useDeepHistoryGemRewards(Boolean(planetHistoryEntityId))
  const loggedIn = Boolean(useAuthStore((s) => s.user))
  const narrow = useNarrowViewport()
  const label = displayLabel(planetHistoryLabel, planetHistoryEntityId)
  const beatName = usePlanetNarrativeStore((s) => s.currentBeat?.name)

  const [drawer, setDrawer] = useState<DrawerId | null>(null)
  const [stageCollapsed, setStageCollapsed] = useState(false)
  const [sheetTab, setSheetTab] = useState<SheetTab | null>(null)
  const [hintOpen, setHintOpen] = useFirstVisitHint()
  const fossilDetailOpen = useSceneCommandStore((s) => s.fossilDetailOpen)
  const focusedFossil = useSceneCommandStore((s) => s.focusedFossil)

  /** Chạm chấm hóa thạch trên quả cầu → mở ngăn Hóa thạch để thấy chi tiết. */
  useEffect(() => {
    if (!isEarth || !fossilDetailOpen || !focusedFossil) return
    if (narrow) setSheetTab('fossils')
    else setDrawer('fossils')
  }, [narrow, isEarth, fossilDetailOpen, focusedFossil])

  const drawers: Array<{ id: DrawerId; label: string; icon: typeof Wind; count?: number }> = [
    { id: 'atmosphere', label: isEarth ? 'Khí quyển' : 'Chi tiết', icon: Wind },
    ...(isEarth ? [{ id: 'fossils' as const, label: 'Hóa thạch', icon: Leaf }] : []),
    { id: 'lessons', label: 'Bài học', icon: BookOpen, count: planetHistoryLessonLinks.length },
  ]

  const renderDrawer = (id: DrawerId, close?: () => void): ReactNode => {
    if (id === 'atmosphere') return <NarrativeBeatDetailRight entityLabel={label} onClose={close ?? (() => undefined)} />
    if (id === 'fossils') return <FossilsPanel />
    return <LessonsPanel links={planetHistoryLessonLinks} onClose={close} />
  }

  const header = (
    <header className="explore-deep-history-header flex items-center gap-3 rounded-xl border border-white/10 bg-black/55 px-2.5 py-2 backdrop-blur-md">
      <button
        type="button"
        onClick={onClose}
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[13px] text-slate-100 transition hover:bg-white/10"
      >
        <ArrowLeft className="h-4 w-4" />
        {narrow ? 'Quay lại' : 'Hệ Mặt Trời'}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[10.5px] uppercase tracking-[0.2em] text-cyan-200/80">Lịch sử sâu</p>
        <p className="truncate text-[14px] font-semibold text-white">
          {label}
          {beatName ? <span className="font-normal text-ds-muted"> · {beatName}</span> : null}
        </p>
      </div>
      {loggedIn ? (
        <span
          className="hidden shrink-0 items-center gap-1 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1 text-[12px] text-amber-100 lg:inline-flex"
          title={`Ở lại một mốc 30 giây → +4 Gem${isEarth ? ' · mở hóa thạch ngành mới → +2' : ''} (có trần theo tuần)`}
        >
          <Gem className="h-3.5 w-3.5" aria-hidden /> Gem khi khám phá
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => setHintOpen(!hintOpen)}
        aria-label="Cách khám phá"
        title="Cách khám phá"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-slate-200 transition hover:bg-white/10"
      >
        <CircleHelp className="h-5 w-5" />
      </button>
    </header>
  )

  const hint = hintOpen ? <FirstVisitHint isEarth={isEarth} narrow={narrow} onClose={() => setHintOpen(false)} /> : null

  // Màn hẹp: trợ lý Cosmo (portal ra body) đè lên dòng thời gian — globals.css ẩn theo cờ này.
  useEffect(() => {
    if (!narrow) return
    document.body.dataset.hideCosmoNarrow = '1'
    return () => {
      delete document.body.dataset.hideCosmoNarrow
    }
  }, [narrow])

  if (narrow) {
    const tabs: Array<{ id: SheetTab; label: string }> = [
      { id: 'stage', label: 'Giai đoạn' },
      ...drawers.map((d) => ({ id: d.id as SheetTab, label: d.count ? `${d.label} ${d.count}` : d.label })),
    ]
    return (
      <div className={clsx('explore-deep-history-shell explore-deep-history-shell--sheet', isEarth && 'explore-deep-history-shell--earth')}>
        {header}
        <div className="explore-deep-history-stage relative flex items-end">
          {isEarth ? <FossilFocusExitChip /> : null}
          {hint}
        </div>
        <div className="explore-deep-history-sheet flex min-h-0 flex-col gap-1.5">
          <div role="tablist" aria-label="Thông tin giai đoạn" className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/60 p-1 backdrop-blur-md [scrollbar-width:none]">
            {tabs.map((t) => {
              const active = sheetTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-expanded={active}
                  onClick={() => setSheetTab(active ? null : t.id)}
                  className={clsx(
                    // Không cắt chữ: tab cuộn ngang khi chật.
                    'flex-1 shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition',
                    active ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/5',
                  )}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
          {sheetTab ? (
            <div role="tabpanel" className="flex h-[38vh] min-h-0 flex-col gap-2">
              {sheetTab === 'stage' ? <NarrativeBeatDetailLeft entityLabel={label} /> : renderDrawer(sheetTab)}
            </div>
          ) : null}
        </div>
        <div className="explore-deep-history-dock">
          <NarrativeBottomDock />
        </div>
      </div>
    )
  }

  return (
    <div
      className={clsx(
        'explore-deep-history-shell explore-deep-history-shell--focus',
        isEarth && 'explore-deep-history-shell--earth',
        stageCollapsed && 'explore-deep-history-shell--stage-collapsed',
      )}
    >
      {header}

      <div className="explore-deep-history-detail-left">
        {stageCollapsed ? (
          <button
            type="button"
            onClick={() => setStageCollapsed(false)}
            className="flex h-fit items-center gap-2 rounded-full border border-white/15 bg-black/60 py-2 pl-2.5 pr-3.5 text-[13px] text-slate-100 backdrop-blur-md hover:border-white/30"
          >
            <ChevronsRight className="h-4 w-4 text-cyan-300" />
            {beatName || 'Giai đoạn'}
          </button>
        ) : (
          <NarrativeBeatDetailLeft entityLabel={label} onCollapse={() => setStageCollapsed(true)} />
        )}
      </div>

      {/* Giữa: quả cầu (canvas phía sau) — chỉ đặt gợi ý lần đầu ở mép dưới. */}
      <div className="explore-deep-history-stage relative flex items-end justify-center pb-2">
        {isEarth ? <FossilFocusExitChip /> : null}
        {hint}
      </div>

      <div className="explore-deep-history-detail-right">
        <div className="flex h-full min-h-0 items-start gap-2">
          {drawer ? (
            <div className="h-full min-h-0 w-[min(23rem,30vw)]" role="region" aria-label={drawers.find((d) => d.id === drawer)?.label}>
              {renderDrawer(drawer, () => setDrawer(null))}
            </div>
          ) : null}
          <nav aria-label="Ngăn chi tiết" className="flex shrink-0 flex-col gap-1.5 rounded-2xl border border-white/10 bg-black/55 p-1.5 backdrop-blur-md">
            {drawers.map((d) => {
              const active = drawer === d.id
              const Icon = d.icon
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDrawer(active ? null : d.id)}
                  title={d.label}
                  className={clsx(
                    'relative flex w-[4.25rem] flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11.5px] font-medium transition',
                    active ? 'bg-cyan-300/15 text-white shadow-[inset_0_0_0_1px_rgba(103,232,249,0.45)]' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white',
                  )}
                >
                  <Icon className={clsx('h-5 w-5', active ? 'text-cyan-300' : 'text-slate-400')} strokeWidth={1.75} />
                  {d.label}
                  {d.count ? (
                    <span className="absolute right-1 top-1 rounded-full bg-white/15 px-1.5 font-mono text-[10px] leading-4 text-slate-100">{d.count}</span>
                  ) : null}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      <div className="explore-deep-history-dock">
        <NarrativeBottomDock />
      </div>
    </div>
  )
}
