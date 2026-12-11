'use client'

import { useEffect, useMemo, useState } from 'react'
import { clsx } from 'clsx'
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import type { NarrativeBeat } from '@/features/content3d/narrative/types'
import {
  EVENT_KIND_META,
  KEY_EARTH_EVENTS,
  beatAxisPosition,
  eonForStage,
  eventsForBeatSpan,
  nearestBeatIndexByMa,
  usePlaybackStore,
  type EarthKeyEvent,
} from '@/features/content3d/earth/public'
import { EarthTimeScaleStrip } from '@/features/content3d/narrative/ui/EarthTimeScaleStrip'

const EARTH_ENTITY_ID = 'planet-earth'
/** Băng hà Huronian trùng vị trí GOE trên trục mốc — bỏ marker để đỡ chồng. */
const HIDDEN_TRACK_EVENTS = new Set(['huronian-glaciation'])
import { usePlanetNarrativeStore } from '@/features/content3d/narrative/stores/planetNarrativeStore'

function isTypingTarget(el: EventTarget | null) {
  if (!el || !(el instanceof HTMLElement)) return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return true
  return el.isContentEditable
}

/** Nhãn mốc timeline — chỉ thời gian, không tên giai đoạn. */
function milestoneTimeLabel(beat: NarrativeBeat): string {
  const ma = beat.timeMa
  if (Number.isFinite(ma)) {
    if (ma >= 1000) return `${(ma / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} Ga`
    if (ma >= 1) return `${ma.toLocaleString('vi-VN', { maximumFractionDigits: 0 })} Ma`
    return `${ma.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} Ma`
  }
  const raw = beat.ageLabelVi.trim()
  const dash = raw.indexOf('·')
  if (dash > 0) return raw.slice(dash + 1).trim()
  if (raw.length > 14) return `${raw.slice(0, 12)}…`
  return raw
}

const SPEED_OPTIONS = [
  { value: 0, label: 'Dừng' },
  { value: 5000, label: '0.5×' },
  { value: 3000, label: '1×' },
  { value: 1500, label: '2×' },
  { value: 750, label: '4×' },
] as const

/** Dock dưới: điều khiển gọn + thanh trượt mốc thời gian (không icon/mô tả beat). */
export function NarrativeBottomDock() {
  const beats = usePlanetNarrativeStore((s) => s.beats)
  const entityId = usePlanetNarrativeStore((s) => s.entityId)
  const isEarth = entityId === EARTH_ENTITY_ID
  const [hoverState, setHoverState] = useState<{ event: EarthKeyEvent; beatIndex: number } | null>(null)
  const currentBeatIndex = usePlanetNarrativeStore((s) => s.currentBeatIndex)
  const setBeatIndex = usePlanetNarrativeStore((s) => s.setBeatIndex)
  const showTimeline = usePlanetNarrativeStore((s) => s.showTimeline)
  const globeRotationPaused = usePlanetNarrativeStore((s) => s.globeRotationPaused)
  const toggleGlobeRotationPaused = usePlanetNarrativeStore((s) => s.toggleGlobeRotationPaused)
  const effectDustDemo = usePlanetNarrativeStore((s) => s.effectDustDemo)
  const effectFloodDemo = usePlanetNarrativeStore((s) => s.effectFloodDemo)
  const toggleEffectDustDemo = usePlanetNarrativeStore((s) => s.toggleEffectDustDemo)
  const toggleEffectFloodDemo = usePlanetNarrativeStore((s) => s.toggleEffectFloodDemo)

  const isPlaying = usePlaybackStore((s) => s.isPlaying)
  const playSpeed = usePlaybackStore((s) => s.playSpeed)
  const togglePlay = usePlaybackStore((s) => s.togglePlay)
  const setPlaySpeed = usePlaybackStore((s) => s.setPlaySpeed)

  const totalBeats = beats.length
  const cur = beats[currentBeatIndex]
  const accent = cur?.accentColor || '#ea580c'
  const speedLabel = SPEED_OPTIONS.find((o) => o.value === playSpeed)?.label ?? '1×'

  const milestones = useMemo(() => beats.map((b) => milestoneTimeLabel(b)), [beats])
  const beatTimes = useMemo(() => beats.map((b) => b.timeMa), [beats])

  /** Marker sự kiện nội suy giữa các mốc (chỉ Trái Đất). */
  const trackEvents = useMemo(() => {
    if (!isEarth || beats.length < 2) return []
    const n = beats.length
    return KEY_EARTH_EVENTS.filter((e) => !HIDDEN_TRACK_EVENTS.has(e.id))
      .map((e) => {
        const pos = beatAxisPosition(beatTimes, e.ma)
        return pos == null ? null : { event: e, leftPct: ((pos + 0.5) / n) * 100 }
      })
      .filter((x): x is { event: EarthKeyEvent; leftPct: number } => x != null)
  }, [isEarth, beats.length, beatTimes])

  const spanEvents = useMemo(() => {
    if (!isEarth || !cur) return []
    const next = beats[currentBeatIndex + 1]
    return eventsForBeatSpan(cur.timeMa, next ? next.timeMa : null)
  }, [isEarth, cur, beats, currentBeatIndex])

  const nextStage = () => setBeatIndex(currentBeatIndex < totalBeats - 1 ? currentBeatIndex + 1 : 0)
  const prevStage = () => setBeatIndex(Math.max(0, currentBeatIndex - 1))

  useEffect(() => {
    if (!isPlaying || playSpeed <= 0) return
    const id = setInterval(() => {
      const { beats: st, currentBeatIndex: idx, setBeatIndex: setIdx } = usePlanetNarrativeStore.getState()
      const n = st.length
      if (n === 0) return
      setIdx(idx < n - 1 ? idx + 1 : 0)
    }, playSpeed)
    return () => clearInterval(id)
  }, [isPlaying, playSpeed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return
      if (isTypingTarget(e.target)) return
      e.preventDefault()
      toggleGlobeRotationPaused()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleGlobeRotationPaused])

  /** ← / → : lùi / tiến một mốc (bỏ qua khi đang gõ hoặc đang ở thanh trượt/select). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      const el = e.target
      if (el instanceof HTMLElement) {
        const tag = el.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return
      }
      const { beats: st, currentBeatIndex: idx, setBeatIndex: setIdx } = usePlanetNarrativeStore.getState()
      if (st.length === 0) return
      e.preventDefault()
      setIdx(e.key === 'ArrowLeft' ? Math.max(0, idx - 1) : Math.min(st.length - 1, idx + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!showTimeline || totalBeats === 0) return null

  const progressPct = totalBeats <= 0 ? 0 : ((currentBeatIndex + 0.5) / totalBeats) * 100
  const trackPad = '1.25rem'
  const captionEvent = hoverState && hoverState.beatIndex === currentBeatIndex ? hoverState.event : null
  const setHoverEvent = (ev: EarthKeyEvent | null, beatIndex = currentBeatIndex) =>
    setHoverState(ev ? { event: ev, beatIndex } : null)
  const jumpToEvent = (ev: EarthKeyEvent) => {
    const idx = nearestBeatIndexByMa(beatTimes, ev.ma)
    setBeatIndex(idx)
    setHoverEvent(ev, idx)
  }

  return (
    <div
      className="pointer-events-auto w-full rounded-2xl border border-ds-border bg-black/75 px-3 py-2 shadow-[0_-6px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:px-4"
    >
      {/* Hàng điều khiển — gọn, không lặp tên giai đoạn (đã có ở panel) */}
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-ds-border bg-white/[0.03] p-0.5">
          <button
            type="button"
            onClick={prevStage}
            disabled={currentBeatIndex === 0}
            aria-label="Mốc trước"
            className="flex h-8 w-8 items-center justify-center rounded-md text-ds-muted hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={playSpeed <= 0}
            aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
            className={clsx(
              'flex h-8 w-8 items-center justify-center rounded-md text-white',
              playSpeed <= 0 && 'opacity-40',
            )}
            style={{ backgroundColor: `${accent}cc` }}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={nextStage}
            disabled={currentBeatIndex >= totalBeats - 1}
            aria-label="Mốc sau"
            className="flex h-8 w-8 items-center justify-center rounded-md text-ds-muted hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="hidden items-center gap-1.5 rounded-lg border border-ds-border bg-white/[0.03] px-2 py-1 text-[10px] uppercase tracking-wider text-ds-subtle sm:flex">
          Tốc độ
          <select
            value={playSpeed}
            onChange={(e) => setPlaySpeed(Number(e.target.value))}
            className="cursor-pointer border-0 bg-transparent text-[11px] font-medium text-slate-200 outline-none"
          >
            {SPEED_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <div
          className="flex min-w-0 flex-1 items-center justify-end gap-2 rounded-lg border px-3 py-1.5 text-[12.5px] text-slate-100 sm:text-[13.5px]"
          style={{ borderColor: `${accent}55`, boxShadow: `inset 0 0 0 1px ${accent}22` }}
          title={cur?.name}
          aria-live="polite"
        >
          <span className="shrink-0" aria-hidden>
            {cur?.icon}
          </span>
          <span className="min-w-0 truncate font-medium">{cur?.name}</span>
          <span className="shrink-0 font-mono tabular-nums text-ds-muted">{milestones[currentBeatIndex]}</span>
          <span className="hidden shrink-0 font-normal text-ds-subtle md:inline">
            {currentBeatIndex + 1}/{totalBeats} · {speedLabel}
          </span>
        </div>

        <div className="hidden shrink-0 items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => toggleGlobeRotationPaused()}
            className="rounded border border-ds-border px-1.5 py-1 text-[10px] text-ds-subtle hover:text-ds-muted"
            title="Space"
          >
            {globeRotationPaused ? '▶' : '⏸'}
          </button>
          <button
            type="button"
            aria-pressed={effectDustDemo}
            onClick={() => toggleEffectDustDemo()}
            className="rounded border border-ds-border px-1.5 py-1 text-[10px] text-ds-subtle hover:text-ds-muted"
          >
            🌫
          </button>
          <button
            type="button"
            aria-pressed={effectFloodDemo}
            onClick={() => toggleEffectFloodDemo()}
            className="rounded border border-ds-border px-1.5 py-1 text-[10px] text-ds-subtle hover:text-ds-muted"
          >
            🌊
          </button>
        </div>
      </div>

      {isEarth && cur ? <EarthTimeScaleStrip timeMa={cur.timeMa} eonLabel={cur.environment.eon} accent={accent} /> : null}

      {/* Mốc (chia đều để dễ bấm) + marker sự kiện nội suy theo tuổi thật */}
      <div className="relative" style={{ paddingLeft: trackPad, paddingRight: trackPad }}>
        <div className="relative mb-1 hidden justify-between gap-0.5 sm:flex">
          {milestones.map((label, index) => {
            const active = index === currentBeatIndex
            return (
              <button
                key={beats[index].id}
                type="button"
                onClick={() => setBeatIndex(index)}
                aria-current={active ? 'step' : undefined}
                aria-label={`${beats[index].name} — ${label}`}
                title={beats[index].name}
                className={clsx(
                  'min-w-0 flex-1 truncate text-center text-[10.5px] tabular-nums transition-colors xl:text-[11.5px]',
                  active ? 'font-medium text-white' : 'text-slate-500 hover:text-ds-muted',
                  !active && index % 2 === 1 && 'invisible xl:visible',
                )}
              >
                {label}
              </button>
            )
          })}
        </div>

        {trackEvents.length > 0 ? (
          <div className="relative h-4" aria-label="Sự kiện then chốt">
            {trackEvents.map(({ event, leftPct }) => {
              const meta = EVENT_KIND_META[event.kind]
              const isBig = event.bigFiveRank != null
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => jumpToEvent(event)}
                  onMouseEnter={() => setHoverEvent(event)}
                  onFocus={() => setHoverEvent(event)}
                  onMouseLeave={() => setHoverEvent(null)}
                  onBlur={() => setHoverEvent(null)}
                  aria-label={`${event.titleVi} (${event.ageVi})`}
                  title={`${event.titleVi} (${event.ageVi})`}
                  className={clsx(
                    'absolute top-0 flex -translate-x-1/2 items-center justify-center rounded-full leading-none transition-transform hover:scale-125 focus-visible:scale-125',
                    isBig ? 'h-4 w-4 text-[10px]' : 'h-3.5 w-3.5 text-[8px]',
                    !isBig && 'max-sm:hidden',
                  )}
                  style={{
                    left: `${leftPct}%`,
                    backgroundColor: `${meta.color}${isBig ? '40' : '26'}`,
                    border: `1px solid ${meta.color}${isBig ? 'cc' : '80'}`,
                    color: meta.color,
                  }}
                >
                  <span aria-hidden>{isBig ? '✕' : '•'}</span>
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="relative h-6">
          {isEarth ? (
            <div className="absolute inset-x-0 top-1/2 flex h-[3px] -translate-y-1/2 overflow-hidden rounded-full" aria-hidden>
              {beats.map((b) => {
                const eon = eonForStage(b.environment.eon, b.timeMa)
                return <span key={b.id} className="h-full flex-1" style={{ backgroundColor: eon ? `${eon.color}66` : 'rgba(255,255,255,0.15)' }} />
              })}
            </div>
          ) : (
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/15" aria-hidden />
          )}
          <div
            className="absolute left-0 top-1/2 h-px -translate-y-1/2 transition-[width] duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: accent,
              boxShadow: `0 0 8px ${accent}99`,
            }}
            aria-hidden
          />

          <div className="relative flex h-full items-center justify-between">
            {beats.map((beat, index) => {
              const active = index === currentBeatIndex
              const passed = index < currentBeatIndex
              const extinction = Boolean(beat.flags?.isExtinction)
              return (
                <button
                  key={beat.id}
                  type="button"
                  onClick={() => setBeatIndex(index)}
                  aria-label={`${beat.name} — ${milestones[index]}`}
                  aria-current={active ? 'step' : undefined}
                  title={`${beat.name} · ${milestones[index]}`}
                  className="relative z-[1] flex h-full min-w-0 flex-1 items-center justify-center"
                >
                  <span
                    className={clsx(
                      'rounded-full transition-all',
                      active ? 'h-3.5 w-3.5 border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'h-2 w-2',
                      !active && (passed ? 'bg-white/50' : 'bg-white/25'),
                      !active && extinction && 'ring-1 ring-red-400/80',
                    )}
                    style={
                      active
                        ? { backgroundColor: accent, boxShadow: `0 0 12px ${accent}` }
                        : passed
                          ? { backgroundColor: `${accent}99` }
                          : undefined
                    }
                  />
                </button>
              )
            })}
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0, totalBeats - 1)}
            value={currentBeatIndex}
            onChange={(e) => setBeatIndex(parseInt(e.target.value, 10))}
            className="sr-only"
            aria-label="Chọn mốc thời gian"
            aria-valuetext={cur ? `${cur.name}, ${milestones[currentBeatIndex]}` : undefined}
          />
        </div>

        {isEarth ? (
          <p className="mt-1 min-h-[1.25rem] truncate text-[12.5px] leading-snug text-ds-muted" aria-live="polite">
            {captionEvent ? (
              <>
                <span style={{ color: EVENT_KIND_META[captionEvent.kind].color }}>
                  {captionEvent.bigFiveRank ? `Big Five #${captionEvent.bigFiveRank} · ` : ''}
                  {captionEvent.titleVi}
                </span>{' '}
                <span className="text-ds-subtle">({captionEvent.ageVi})</span> — {captionEvent.summaryVi}
              </>
            ) : spanEvents.length > 0 ? (
              <>
                <span className="text-ds-subtle">Quanh mốc này: </span>
                {spanEvents.map((e, i) => (
                  <span key={e.id}>
                    {i > 0 ? ' · ' : ''}
                    <button
                      type="button"
                      onClick={() => setHoverEvent(e)}
                      className="underline decoration-dotted underline-offset-2 hover:text-white"
                      style={{ color: EVENT_KIND_META[e.kind].color }}
                    >
                      {e.titleVi}
                    </button>
                  </span>
                ))}
              </>
            ) : (
              <span className="text-ds-subtle">Chấm tròn = mốc · ✕ đỏ = 5 đại tuyệt chủng lớn · • = sự kiện then chốt · phím ← → để chuyển mốc</span>
            )}
          </p>
        ) : null}
      </div>
    </div>
  )
}
