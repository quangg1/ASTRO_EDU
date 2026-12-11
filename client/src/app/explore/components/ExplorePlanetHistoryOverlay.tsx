'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import Link from 'next/link'
import { clsx } from 'clsx'
import { useAuthStore } from '@/features/auth/public'
import { FossilDetailDock, useSceneCommandStore } from '@/features/content3d/earth/public'
import {
  NarrativeBeatDetailLeft,
  NarrativeBeatDetailRight,
  NarrativeBottomDock,
  NarrativeEarthFossilPanel,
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

type SheetTab = 'stage' | 'atmosphere' | 'fossils'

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

/** Nhãn catalog có thể chưa tải (offline) → tránh hiện id thô “planet-earth”. */
function displayLabel(label: string, entityId: string | null): string {
  if (entityId === EARTH_ENTITY_ID && (!label || label === entityId)) return 'Trái Đất'
  if (entityId && label === entityId) {
    return entityId.replace(/^(planet|moon|sc)-/, '').replace(/-/g, ' ')
  }
  return label
}

/**
 * Deep History — kiến trúc dock:
 * - Desktop: panel trái/phải = chi tiết giai đoạn đang chọn · giữa = quả cầu 3D · dưới = timeline.
 * - Màn hẹp (≤900px): globe chiếm phần trên; một “bottom sheet” có tab (Giai đoạn / Khí quyển /
 *   Hóa thạch) thu gọn được, timeline luôn ở dưới cùng.
 * Trái Đất: đây là lối vào duy nhất cho lịch sử 4,6 tỷ năm (link `?stage=` cũ được chuyển về đây).
 */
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

  const [sheetTab, setSheetTab] = useState<SheetTab | null>(null)
  const fossilDetailOpen = useSceneCommandStore((s) => s.fossilDetailOpen)
  const focusedFossil = useSceneCommandStore((s) => s.focusedFossil)

  /** Chạm chấm hóa thạch trên globe (mobile) → mở tab Hóa thạch để thấy chi tiết. */
  useEffect(() => {
    if (narrow && isEarth && fossilDetailOpen && focusedFossil) setSheetTab('fossils')
  }, [narrow, isEarth, fossilDetailOpen, focusedFossil])

  const header = (
    <header className="explore-deep-history-header flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/50 py-2 pl-3 pr-24 text-[11px] backdrop-blur-md">
      <span className="shrink-0 tracking-[0.14em] uppercase text-slate-200">
        Lịch sử sâu · {label}
      </span>
      {planetHistoryLessonLinks.length > 0 ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-[10px] text-slate-500">Bài LP:</span>
          {planetHistoryLessonLinks.slice(0, narrow ? 2 : 4).map((row) => (
            <Link
              key={row.lessonId}
              href={row.href}
              className="max-w-[10rem] truncate rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-white/10"
            >
              {row.title}
            </Link>
          ))}
          {planetHistoryLessonLinks.length > (narrow ? 2 : 4) ? (
            <span className="text-[10px] text-slate-500">+{planetHistoryLessonLinks.length - (narrow ? 2 : 4)}</span>
          ) : null}
        </div>
      ) : (
        <span className="hidden min-w-0 flex-1 text-[10px] text-slate-500 sm:inline">
          {isEarth
            ? 'Kéo timeline hoặc bấm ← → để du hành 4,6 tỷ năm · bấm chấm hóa thạch trên globe.'
            : 'Panel hai bên theo giai đoạn · timeline và điều khiển ở dưới cùng.'}
        </span>
      )}
      {loggedIn ? (
        <span
          className="hidden shrink-0 rounded border border-amber-300/25 bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-100 md:inline"
          title="Gem Lịch sử sâu có trần theo tuần"
        >
          Ở lại một mốc 30 giây → +4 Gem{isEarth ? ' · mở hóa thạch ngành mới → +2' : ''}
        </span>
      ) : null}
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded border border-white/20 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-200 hover:bg-white/10"
      >
        {narrow ? '← Showcase' : 'Quay lại Showcase'}
      </button>
    </header>
  )

  if (narrow) {
    const tabs: Array<{ id: SheetTab; label: string }> = [
      { id: 'stage', label: 'Giai đoạn' },
      { id: 'atmosphere', label: isEarth ? 'Khí quyển & biến cố' : 'Chi tiết' },
      ...(isEarth ? [{ id: 'fossils' as const, label: 'Hóa thạch' }] : []),
    ]
    return (
      <div
        className={clsx(
          'explore-deep-history-shell explore-deep-history-shell--sheet',
          isEarth && 'explore-deep-history-shell--earth',
        )}
      >
        {header}
        <div className="explore-deep-history-stage" aria-hidden />
        <div className="explore-deep-history-sheet flex min-h-0 flex-col gap-1.5">
          <div role="tablist" aria-label="Thông tin giai đoạn" className="flex gap-1 rounded-xl border border-white/10 bg-black/60 p-1 backdrop-blur-md">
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
                    'min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-[11px] font-medium transition',
                    active ? 'bg-white/15 text-white' : 'text-slate-300 hover:bg-white/5',
                  )}
                >
                  {t.label}
                  <span className="ml-1 text-[9px] text-slate-500" aria-hidden>
                    {active ? '▾' : '▴'}
                  </span>
                </button>
              )
            })}
          </div>
          {sheetTab ? (
            <div role="tabpanel" className="flex h-[38vh] min-h-0 flex-col gap-2">
              {sheetTab === 'stage' ? <NarrativeBeatDetailLeft entityLabel={label} /> : null}
              {sheetTab === 'atmosphere' ? <NarrativeBeatDetailRight entityLabel={label} /> : null}
              {sheetTab === 'fossils' ? (
                <>
                  <FossilDetailDock />
                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    <NarrativeEarthFossilPanel />
                  </div>
                </>
              ) : null}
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
    <div className={isEarth ? 'explore-deep-history-shell explore-deep-history-shell--earth' : 'explore-deep-history-shell'}>
      {header}

      <div className="explore-deep-history-detail-left">
        <NarrativeBeatDetailLeft entityLabel={label} />
      </div>

      <div className="explore-deep-history-stage" aria-hidden />

      <div className="explore-deep-history-detail-right">
        {isEarth ? (
          <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2">
            <div className="flex min-h-0 min-w-0 flex-[1.05] basis-0 flex-col overflow-hidden">
              <NarrativeBeatDetailRight entityLabel={label} />
            </div>
            <FossilDetailDock />
            <div className="flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden">
              <NarrativeEarthFossilPanel />
            </div>
          </div>
        ) : (
          <NarrativeBeatDetailRight entityLabel={label} />
        )}
      </div>

      <div className="explore-deep-history-dock">
        <NarrativeBottomDock />
      </div>
    </div>
  )
}
