'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { AstronomyCalendarEvent, AstronomyEventType } from '../types'
import { TYPE_COLORS, TYPE_LABELS, eventPeakIso, vnDayKey, vnMonthLabel, vnTime } from '../lib/observingUi'
import { EventTypeIcon } from './calendarUiPrimitives'
import { MoonPhaseDisc } from '../visuals/MoonPhaseDisc'
import { AgendaCompactRow } from './AgendaEventCard'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const
/** Số làn thanh sự kiện hiện trong mỗi tuần; còn lại gộp thành "+N". */
const MAX_LANES = 3

const LEGEND_TYPES: AstronomyEventType[] = ['meteor_shower', 'lunar_eclipse', 'solar_eclipse', 'planet_highlight']

function dayKeyOf(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** Các tuần (T2 → CN) phủ trọn tháng, gồm cả ngày tháng trước/sau ở hai đầu. */
function buildWeeks(year: number, month: number): string[][] {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const lead = (first.getUTCDay() + 6) % 7
  const total = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const weekCount = Math.ceil((lead + total) / 7)
  const cur = new Date(Date.UTC(year, month - 1, 1 - lead))
  const weeks: string[][] = []
  for (let w = 0; w < weekCount; w += 1) {
    const row: string[] = []
    for (let d = 0; d < 7; d += 1) {
      row.push(dayKeyOf(cur))
      cur.setUTCDate(cur.getUTCDate() + 1)
    }
    weeks.push(row)
  }
  return weeks
}

type Span = { event: AstronomyCalendarEvent; startKey: string; endKey: string; peakKey: string }

type Segment = {
  span: Span
  startCol: number
  endCol: number
  lane: number
  /** Đoạn đầu tiên của sự kiện trong tuần này (hiện tên đầy đủ). */
  isHead: boolean
  continuesLeft: boolean
  continuesRight: boolean
}

function toSpan(ev: AstronomyCalendarEvent): Span | null {
  const peakKey = vnDayKey(eventPeakIso(ev))
  const startKey = vnDayKey(ev.startAt) || peakKey
  const endKey = vnDayKey(ev.endAt) || peakKey
  if (!startKey || !endKey || !peakKey) return null
  return { event: ev, startKey, endKey: endKey < startKey ? startKey : endKey, peakKey }
}

/** Xếp làn cho các đoạn trong một tuần: đoạn dài và bắt đầu sớm lên trước. */
function layoutWeek(week: string[], spans: Span[]): { segments: Segment[]; hiddenByCol: number[] } {
  const wStart = week[0]
  const wEnd = week[6]
  const raw = spans
    .filter((s) => s.startKey <= wEnd && s.endKey >= wStart)
    .map((s) => {
      const startCol = Math.max(0, week.indexOf(s.startKey < wStart ? wStart : s.startKey))
      const endKey = s.endKey > wEnd ? wEnd : s.endKey
      const endCol = week.indexOf(endKey)
      return { span: s, startCol, endCol: endCol < 0 ? 6 : endCol }
    })
    .sort((a, b) => a.startCol - b.startCol || b.endCol - b.startCol - (a.endCol - a.startCol))

  const laneEnds: number[] = []
  const segments: Segment[] = []
  const hiddenByCol = Array(7).fill(0)
  for (const r of raw) {
    let lane = laneEnds.findIndex((end) => end < r.startCol)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(r.endCol)
    } else {
      laneEnds[lane] = r.endCol
    }
    if (lane >= MAX_LANES) {
      for (let c = r.startCol; c <= r.endCol; c += 1) hiddenByCol[c] += 1
      continue
    }
    segments.push({
      ...r,
      lane,
      isHead: r.span.startKey >= wStart,
      continuesLeft: r.span.startKey < wStart,
      continuesRight: r.span.endKey > wEnd,
    })
  }
  return { segments, hiddenByCol }
}

function shortTitle(ev: AstronomyCalendarEvent) {
  return ev.titleVi.trim()
}

type Props = {
  year: number
  month: number
  events: AstronomyCalendarEvent[]
  selectedDayKey: string | null
  onSelectDay: (key: string) => void
  onShiftMonth: (delta: number) => void
  onSelectEvent: (event: AstronomyCalendarEvent) => void
  loading?: boolean
}

/**
 * Lịch tháng kiểu lịch quen thuộc: sự kiện nhiều ngày là thanh màu liền có tên và chấm
 * sáng ở ngày đỉnh; sự kiện một ngày là chip; pha trăng nằm gọn ở góc ô.
 */
export function MonthEventCalendar({
  year,
  month,
  events,
  selectedDayKey,
  onSelectDay,
  onShiftMonth,
  onSelectEvent,
  loading,
}: Props) {
  const todayKey = vnDayKey(new Date())
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`
  const weeks = buildWeeks(year, month)

  const moonByDay = new Map<string, AstronomyCalendarEvent>()
  const spans: Span[] = []
  for (const ev of events) {
    if (ev.type === 'moon_phase') {
      const k = vnDayKey(eventPeakIso(ev))
      if (k) moonByDay.set(k, ev)
      continue
    }
    const s = toSpan(ev)
    if (s) spans.push(s)
  }

  const selectedEvents = selectedDayKey
    ? events
        .filter((ev) => {
          if (ev.type === 'moon_phase') return vnDayKey(eventPeakIso(ev)) === selectedDayKey
          const s = toSpan(ev)
          return !!s && s.startKey <= selectedDayKey && selectedDayKey <= s.endKey
        })
        .sort((a, b) => new Date(eventPeakIso(a)).getTime() - new Date(eventPeakIso(b)).getTime())
    : []

  return (
    <section className="cosmo-dark-panel overflow-hidden rounded-2xl p-3 sm:p-5" aria-label="Lịch tháng">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-ds-muted transition hover:bg-ds-elevated/60 hover:text-ds-text"
          aria-label="Tháng trước"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="font-heading text-lg font-semibold text-ds-text sm:text-xl">{vnMonthLabel(year, month)}</p>
        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-ds-muted transition hover:bg-ds-elevated/60 hover:text-ds-text"
          aria-label="Tháng sau"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.06]">
        <div className="grid grid-cols-7 border-b border-white/[0.06] bg-white/[0.02]">
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              className={`py-2 text-center text-[11px] font-semibold uppercase tracking-wider ${d === 'CN' ? 'text-rose-300/80' : 'text-ds-subtle'}`}
            >
              {d}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-7">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse border-b border-r border-white/[0.04] bg-ds-elevated/20 sm:h-28" />
            ))}
          </div>
        ) : (
          weeks.map((week) => {
            const { segments, hiddenByCol } = layoutWeek(week, spans)
            const laneCount = Math.min(MAX_LANES, segments.reduce((m, s) => Math.max(m, s.lane + 1), 0))
            // Hàng tuần cao đều nhau dù tuần đó ít sự kiện.
            const rowLanes = Math.max(2, laneCount)
            return (
              <div key={week[0]} className="relative border-b border-white/[0.05] last:border-b-0">
                {/* Ô ngày (nền, bấm để chọn ngày) */}
                <div className="grid grid-cols-7">
                  {week.map((key, col) => {
                    const inMonth = key.startsWith(monthPrefix)
                    const isToday = key === todayKey
                    const isSelected = key === selectedDayKey
                    const moon = moonByDay.get(key)
                    const dayNum = Number(key.slice(8, 10))
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectDay(key)}
                        aria-pressed={isSelected}
                        aria-label={`Ngày ${dayNum}/${Number(key.slice(5, 7))}`}
                        className={`relative flex flex-col border-r border-white/[0.05] p-1 text-left transition last:border-r-0 sm:p-1.5 ${
                          isSelected ? 'bg-ds-accent/[0.09]' : 'hover:bg-white/[0.03]'
                        } ${inMonth ? '' : 'opacity-40'}`}
                        style={{ minHeight: `calc(${1.9 + rowLanes * 1.45}rem + 0.9rem)` }}
                      >
                        <span className="flex items-start justify-between gap-1">
                          <span
                            className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold tabular-nums sm:text-[13px] ${
                              isToday
                                ? 'bg-ds-accent text-slate-950'
                                : col === 6
                                  ? 'text-rose-300/80'
                                  : 'text-ds-muted'
                            }`}
                          >
                            {dayNum}
                          </span>
                          {moon?.observing?.visual?.kind === 'moon' ? (
                            <span className="mt-0.5" title={`${moon.titleVi} — ${vnTime(eventPeakIso(moon))}`}>
                              <MoonPhaseDisc phaseDeg={moon.observing.visual.phaseDeg} size={14} />
                            </span>
                          ) : null}
                        </span>
                        {hiddenByCol[col] ? (
                          <span className="mt-auto text-[10px] font-medium text-ds-subtle">+{hiddenByCol[col]}</span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>

                {/* Thanh sự kiện phủ lên các ô */}
                {segments.length ? (
                  <div
                    className="pointer-events-none absolute inset-x-0 top-8 grid grid-cols-7 gap-y-1 px-0.5 sm:top-9"
                    style={{ gridTemplateRows: `repeat(${laneCount}, 1.2rem)` }}
                  >
                    {segments.map((seg) => {
                      const color = TYPE_COLORS[seg.span.event.type]
                      const len = seg.endCol - seg.startCol + 1
                      const peakCol = seg.span.peakKey >= week[0] && seg.span.peakKey <= week[6] ? week.indexOf(seg.span.peakKey) : -1
                      const peakLeft = peakCol >= 0 ? ((peakCol - seg.startCol) / len) * 100 : null
                      const single = seg.span.startKey === seg.span.endKey
                      return (
                        <button
                          key={`${seg.span.event.id}-${week[0]}`}
                          type="button"
                          onClick={() => onSelectEvent(seg.span.event)}
                          title={`${seg.span.event.titleVi} — đỉnh ${vnTime(eventPeakIso(seg.span.event))} ${Number(seg.span.peakKey.slice(8, 10))}/${Number(seg.span.peakKey.slice(5, 7))}`}
                          className={`pointer-events-auto relative mx-0.5 flex h-full min-w-0 items-center gap-1 overflow-hidden px-1.5 text-left text-[10.5px] font-semibold leading-none transition hover:brightness-125 sm:text-[11px] ${
                            seg.continuesLeft ? 'rounded-l-sm' : 'rounded-l-md'
                          } ${seg.continuesRight ? 'rounded-r-sm' : 'rounded-r-md'}`}
                          style={{
                            gridColumn: `${seg.startCol + 1} / span ${len}`,
                            gridRow: seg.lane + 1,
                            background: `color-mix(in srgb, ${color} ${single ? 26 : 18}%, rgba(10,14,30,0.85))`,
                            boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 38%, transparent)`,
                            color,
                          }}
                        >
                          {peakLeft != null && !single ? (
                            // Ngày đỉnh: một ô sáng hơn ngay trên thanh, nằm dưới chữ.
                            <span
                              aria-hidden
                              className="absolute inset-y-0"
                              style={{
                                left: `${peakLeft}%`,
                                width: `${100 / len}%`,
                                background: `color-mix(in srgb, ${color} 55%, transparent)`,
                                boxShadow: `0 0 12px color-mix(in srgb, ${color} 60%, transparent)`,
                              }}
                            />
                          ) : null}
                          <EventTypeIcon type={seg.span.event.type} accent={color} className="relative h-3 w-3 shrink-0" />
                          <span className="relative hidden truncate sm:inline">
                            {seg.isHead || seg.continuesLeft ? shortTitle(seg.span.event) : ''}
                          </span>
                          {peakLeft != null && !single ? <span className="sr-only">(có ngày đỉnh trong tuần)</span> : null}
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            )
          })
        )}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 pt-1">
        {LEGEND_TYPES.map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5 text-[11px] text-ds-muted">
            <span className="h-2.5 w-4 rounded-sm" style={{ background: `color-mix(in srgb, ${TYPE_COLORS[t]} 40%, transparent)` }} aria-hidden />
            {TYPE_LABELS[t]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ds-muted">
          <span className="h-2.5 w-4 rounded-sm" style={{ background: 'color-mix(in srgb, #c4b5fd 70%, transparent)', boxShadow: '0 0 8px #c4b5fd' }} aria-hidden />
          Ngày đỉnh
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ds-muted">
          <MoonPhaseDisc phaseDeg={90} size={12} />
          Pha trăng
        </span>
      </div>

      {selectedDayKey ? (
        <div className="mt-4 border-t border-ds-border/40 pt-4">
          <h3 className="mb-2 text-sm font-semibold text-ds-text">
            Ngày {Number(selectedDayKey.slice(8, 10))}/{Number(selectedDayKey.slice(5, 7))}
          </h3>
          {selectedEvents.length ? (
            <div className="space-y-2">
              {selectedEvents.map((ev) => (
                <AgendaCompactRow key={ev.id} event={ev} onOpen={onSelectEvent} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-ds-subtle">Không có sự kiện nổi bật trong ngày này.</p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-center text-xs text-ds-subtle">Chạm vào một ngày hoặc một thanh sự kiện để xem chi tiết.</p>
      )}
    </section>
  )
}
