'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clsx } from 'clsx'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import {
  useShowcaseStore,
  DEFAULT_STORY_WAYPOINT_SEC,
  getStoryEntityFacts,
  type ShowcaseStoryCampaign,
  type ShowcaseStoryWaypoint,
  resolveStoryTourCameraForWaypoint,
  getNasaCatalogItemById,
  type ShowcaseOrbitEntity,
} from '@/features/content3d/showcase/public'
import { resolvePassportEntityLabel } from '@/features/explore/public'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import { useHideCosmoWhile } from '@/features/agent/cosmoVisibility'

type Props = {
  story: ShowcaseStoryCampaign
  orbitEntities?: ShowcaseOrbitEntity[]
  onClose: () => void
  onFocusEntity: (entityId: string) => void
  onFinished?: () => void
  onOpenPassport?: () => void
}

type Phase = 'intro' | 'playing' | 'explore' | 'finished'

const INTRO_MS = 2600

function resolveWaypointEntityId(waypoint: ShowcaseStoryWaypoint): string | null {
  const entityId = String(waypoint.entityId || '').trim()
  if (entityId) return entityId
  const planet = String(waypoint.focusPlanetName || '').trim()
  if (planet) return `planet-${planet.toLowerCase()}`
  return null
}

/**
 * Story tour kiểu "phim tài liệu tương tác": màn mở đầu → từng chặng (camera bay tới, thẻ số liệu)
 * với thanh thời gian bấm để nhảy chặng → màn tổng kết. Có thể "Tự khám phá" giữa chừng rồi quay lại.
 */
export function ExploreStoryTourOverlay({
  story,
  orbitEntities = [],
  onClose,
  onFocusEntity,
  onFinished,
  onOpenPassport,
}: Props) {
  const waypoints = useMemo(() => story.waypoints ?? [], [story.waypoints])
  const [phase, setPhase] = useState<Phase>('intro')
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const finishedReported = useRef(false)
  useHideCosmoWhile(true, 'story-tour')
  const orbitById = useMemo(
    () => new Map(orbitEntities.map((e) => [String(e.id || '').trim(), e] as const)),
    [orbitEntities],
  )

  const chapters = useMemo(
    () =>
      waypoints.map((wp, index) => {
        const entityId = resolveWaypointEntityId(wp)
        const facts = getStoryEntityFacts(entityId)
        const orbit = entityId ? orbitById.get(entityId) : undefined
        const texturePath = orbit?.texturePath || (entityId ? getNasaCatalogItemById(entityId)?.texturePath : undefined)
        const texture = texturePath ? getStaticAssetUrl(texturePath) : null
        return {
          index,
          entityId,
          name: facts?.nameVi || (entityId ? resolvePassportEntityLabel(entityId) : `Chặng ${index + 1}`),
          kind: facts?.kind || null,
          facts: facts?.facts ?? [],
          texture,
          caption: wp.captionVi,
          durationSec: wp.durationSec ?? DEFAULT_STORY_WAYPOINT_SEC,
          accent: orbit?.orbitColor || orbit?.color || '#7dd3fc',
        }
      }),
    [waypoints, orbitById],
  )
  const totalSec = chapters.reduce((s, c) => s + c.durationSec, 0)

  const applyWaypoint = useCallback(
    (index: number) => {
      const wp = waypoints[index]
      if (!wp) return
      const entityId = resolveWaypointEntityId(wp)
      if (!entityId) return
      const stepKey = `${story.id}:${index}:${entityId}`
      useShowcaseStore.getState().setStoryTourStepKey(stepKey)
      const camera = resolveStoryTourCameraForWaypoint(wp, entityId, orbitById.get(entityId))
      useShowcaseStore
        .getState()
        .setStoryTourCameraFrame(camera ? { entityId, stepKey, distance: camera.distance, az: camera.az, el: camera.el } : null)
      onFocusEntity(entityId)
    },
    [onFocusEntity, story.id, waypoints, orbitById],
  )

  // Vào tour: khoá quỹ đạo theo các chặng, bay tới chặng đầu ngay trong lúc chiếu màn mở đầu.
  useEffect(() => {
    const ids = waypoints.map((wp) => resolveWaypointEntityId(wp)).filter((id): id is string => Boolean(id))
    const store = useShowcaseStore.getState()
    store.setStoryTourActive(true)
    store.setStoryTourAllowOrbitIds(ids)
    finishedReported.current = false
    setPhase('intro')
    setStepIndex(0)
    setPlaying(true)
    applyWaypoint(0)
    const t = setTimeout(() => setPhase((p) => (p === 'intro' ? 'playing' : p)), INTRO_MS)
    return () => {
      clearTimeout(t)
      const s = useShowcaseStore.getState()
      s.setStoryTourActive(false)
      s.setStoryTourCameraFrame(null)
      s.setStoryTourStepKey('')
      s.setStoryTourAllowOrbitIds([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset tour khi đổi campaign
  }, [story.id])

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const finish = useCallback(() => {
    clearTimer()
    setPhase('finished')
    if (!finishedReported.current) {
      finishedReported.current = true
      onFinished?.()
    }
  }, [clearTimer, onFinished])

  const goToStep = useCallback(
    (next: number) => {
      clearTimer()
      if (next >= waypoints.length) {
        finish()
        return
      }
      if (next < 0) return
      setStepIndex(next)
      setPhase('playing')
      applyWaypoint(next)
    },
    [applyWaypoint, clearTimer, finish, waypoints.length],
  )

  // Tự chuyển chặng khi đang phát.
  useEffect(() => {
    clearTimer()
    if (phase !== 'playing' || !playing || chapters.length === 0) return
    timerRef.current = setTimeout(() => goToStep(stepIndex + 1), chapters[stepIndex].durationSec * 1000)
    return clearTimer
  }, [phase, playing, stepIndex, chapters, goToStep, clearTimer])

  // Phím tắt: ←/→ chuyển chặng, Space phát/tạm dừng, Esc thoát.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (phase === 'finished') {
        return
      } else if (e.key === 'ArrowRight') {
        goToStep(phase === 'intro' ? 0 : stepIndex + 1)
      } else if (e.key === 'ArrowLeft') {
        goToStep(stepIndex - 1)
      } else if (e.key === ' ') {
        e.preventDefault()
        if (phase === 'intro' || phase === 'explore') setPhase('playing')
        setPlaying((p) => (phase === 'playing' ? !p : true))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, stepIndex, goToStep, onClose])

  if (chapters.length === 0) {
    return (
      <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-[30] mx-auto max-w-xl px-4">
        <div className="rounded-2xl border border-white/10 bg-black/80 p-4 text-center text-sm text-white/70 backdrop-blur-md">
          Story này chưa có kịch bản.
          <button type="button" onClick={onClose} className="ml-2 text-ds-accent underline">
            Đóng
          </button>
        </div>
      </div>
    )
  }

  const current = chapters[stepIndex]
  const running = phase === 'playing' && playing

  /* ------------------------------------------------------------ màn mở đầu */
  if (phase === 'intro') {
    return (
      <button
        type="button"
        onClick={() => setPhase('playing')}
        className="pointer-events-auto fixed inset-0 z-[30] flex cursor-pointer items-center justify-center bg-gradient-to-b from-black/70 via-black/40 to-black/70 text-center"
        aria-label="Bắt đầu story tour"
      >
        <div className="story-tour-intro max-w-2xl px-6">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-sky-300">
            <Sparkles className="h-3.5 w-3.5" /> Story tour
          </p>
          <h2 className="mt-3 font-heading text-4xl font-semibold leading-tight text-white sm:text-5xl">{story.title}</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/70 sm:text-base">{story.subtitle}</p>
          <p className="mt-6 text-xs text-white/45">
            {chapters.length} chặng · khoảng {Math.max(1, Math.round(totalSec / 60))} phút · bấm để bắt đầu ngay
          </p>
        </div>
      </button>
    )
  }

  /* ------------------------------------------------------------ màn tổng kết */
  if (phase === 'finished') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-[30] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
        <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[rgba(8,11,22,0.96)] shadow-[0_32px_100px_rgba(0,0,0,0.7)]">
          <div className="px-6 pb-2 pt-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">Hoàn thành story tour</p>
            <h3 className="mt-1 font-heading text-2xl font-semibold text-white">{story.title}</h3>
            <p className="mt-1 text-sm text-white/55">Đã đóng dấu vào Sổ thám hiểm.</p>
          </div>
          <ol className="mx-6 my-4 grid grid-cols-2 gap-2">
            {chapters.map((c) => (
              <li key={c.index}>
                <button
                  type="button"
                  onClick={() => goToStep(c.index)}
                  className="flex w-full items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-sky-300/30"
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-full bg-cover bg-center ring-1 ring-white/15"
                    style={{ background: c.texture ? `center / cover no-repeat url(${c.texture})` : c.accent }}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-white">{c.name}</span>
                    <span className="block truncate text-[10px] text-white/40">Chặng {c.index + 1}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2 border-t border-white/[0.07] px-6 py-4">
            <button
              type="button"
              onClick={() => goToStep(0)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-white/80 transition hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" /> Xem lại
            </button>
            {onOpenPassport ? (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenPassport()
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-white/80 transition hover:bg-white/10"
              >
                <BookOpen className="h-4 w-4" /> Mở Sổ thám hiểm
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
            >
              Tiếp tục khám phá
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ------------------------------------------------------------ đang xem / tự khám phá */
  return (
    <div className="pointer-events-none fixed inset-0 z-[30]" data-explore-tour="explore-story-tour">
      {/* Đầu màn: tên tour + thoát */}
      <div className="absolute inset-x-0 top-[4.25rem] flex justify-center px-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-black/55 py-1 pl-3.5 pr-1 text-xs text-white/80 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-sky-300" />
          <span className="max-w-[46vw] truncate font-medium">{story.title}</span>
          <span className="text-white/40">
            · {stepIndex + 1}/{chapters.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-full p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Thoát story tour (Esc)"
            title="Thoát (Esc)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {phase === 'explore' ? (
        // Tự khám phá: thu gọn tour thành một viên nhỏ, người dùng xoay / phóng to tự do.
        <div className="absolute inset-x-0 bottom-6 flex justify-center px-3">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-black/70 py-1.5 pl-4 pr-1.5 text-xs text-white/80 backdrop-blur-md">
            <Compass className="h-4 w-4 text-sky-300" />
            Đang tự khám phá {current.name}
            <button
              type="button"
              onClick={() => {
                applyWaypoint(stepIndex)
                setPhase('playing')
                setPlaying(true)
              }}
              className="inline-flex items-center gap-1 rounded-full bg-sky-400 px-3 py-1 font-semibold text-slate-950"
            >
              <Play className="h-3.5 w-3.5" /> Quay lại tour
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Thẻ chặng */}
          <div className="absolute bottom-[7.5rem] left-3 right-3 sm:bottom-28 sm:left-6 sm:right-auto sm:w-[25rem]">
            <article
              key={current.index}
              className="story-tour-card pointer-events-auto overflow-hidden rounded-2xl border border-white/10 bg-[rgba(6,9,18,0.86)] shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-xl"
            >
              <div className="flex items-center gap-3 px-4 pt-4">
                <span
                  className="h-11 w-11 shrink-0 rounded-full bg-cover bg-center ring-2 ring-white/10"
                  style={{
                    background: current.texture ? `center / cover no-repeat url(${current.texture})` : current.accent,
                    boxShadow: `0 0 24px ${current.accent}55`,
                  }}
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300/90">
                    Chặng {current.index + 1}
                    {current.kind ? ` · ${current.kind}` : ''}
                  </p>
                  <h3 className="truncate font-heading text-xl font-semibold text-white">{current.name}</h3>
                </div>
              </div>
              <p className="px-4 pt-3 text-[14px] leading-relaxed text-white/85">{current.caption}</p>
              {current.facts.length ? (
                <dl className="mx-4 mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.07]">
                  {current.facts.map((f) => (
                    <div key={f.label} className="bg-[rgba(6,9,18,0.92)] px-2.5 py-2">
                      <dt className="text-[9.5px] uppercase tracking-wider text-white/40">{f.label}</dt>
                      <dd className="mt-0.5 text-[11.5px] font-medium leading-snug text-white/90">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              <div className="flex items-center gap-2 px-4 pb-4 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false)
                    setPhase('explore')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-[11.5px] text-white/75 transition hover:bg-white/10"
                  title="Tạm dừng tour để tự xoay, phóng to"
                >
                  <Compass className="h-3.5 w-3.5" /> Tự khám phá
                </button>
                <span className="ml-auto text-[10px] text-white/35">← → chuyển chặng · Space tạm dừng</span>
              </div>
            </article>
          </div>

          {/* Thanh thời gian + điều khiển */}
          <div className="absolute inset-x-0 bottom-4 px-3 sm:bottom-6 sm:px-6">
            <div className="pointer-events-auto mx-auto flex max-w-4xl items-center gap-2 rounded-2xl border border-white/10 bg-black/60 px-2.5 py-2 backdrop-blur-md sm:gap-3 sm:px-3">
              <button
                type="button"
                disabled={stepIndex <= 0}
                onClick={() => goToStep(stepIndex - 1)}
                className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 disabled:opacity-30"
                aria-label="Chặng trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-950 transition hover:brightness-90"
                aria-label={playing ? 'Tạm dừng' : 'Phát'}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
              </button>
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10"
                aria-label={stepIndex >= chapters.length - 1 ? 'Kết thúc' : 'Chặng sau'}
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <ol className="flex min-w-0 flex-1 gap-1" aria-label="Các chặng">
                {chapters.map((c) => {
                  const done = c.index < stepIndex
                  const active = c.index === stepIndex
                  return (
                    <li key={c.index} className="min-w-0" style={{ flex: c.durationSec }}>
                      <button
                        type="button"
                        onClick={() => goToStep(c.index)}
                        className="group block w-full text-left"
                        title={c.name}
                        aria-current={active ? 'step' : undefined}
                      >
                        <span className="relative block h-1.5 overflow-hidden rounded-full bg-white/15 transition group-hover:bg-white/25">
                          <span
                            key={`${c.index}-${active ? stepIndex : 'x'}`}
                            className={clsx('absolute inset-y-0 left-0 rounded-full bg-sky-300', active && 'story-tour-fill')}
                            style={
                              active
                                ? {
                                    animationDuration: `${c.durationSec}s`,
                                    animationPlayState: running ? 'running' : 'paused',
                                  }
                                : { width: done ? '100%' : '0%' }
                            }
                          />
                        </span>
                        <span
                          className={clsx(
                            'mt-1 hidden truncate text-[10.5px] sm:block',
                            active ? 'font-semibold text-white' : done ? 'text-white/55' : 'text-white/35',
                          )}
                        >
                          {c.name}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
