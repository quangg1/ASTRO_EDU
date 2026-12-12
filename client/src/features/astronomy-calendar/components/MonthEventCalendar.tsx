'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { AstronomyCalendarEvent, AstronomyEventType } from '../types'
import { TYPE_COLORS, TYPE_LABELS, eventPeakIso, vnDayKey, vnMonthLabel, vnTime } from '../lib/observingUi'
import { EventTypeIcon } from './calendarUiPrimitives'
import { MoonPhaseDisc } from '../visuals/MoonPhaseDisc'
import { AgendaCompactRow } from './AgendaEventCard'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

function dayKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Thứ của ngày 1 (0 = Thứ hai … 6 = Chủ nhật) — lịch Việt Nam bắt đầu từ Thứ hai. */
function firstWeekdayMon(year: number, month: number) {
  return (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
}

function isActiveOn(event: AstronomyCalendarEvent, key: string): boolean {
  const s = vnDayKey(event.startAt)
  const e = vnDayKey(event.endAt)
  return !!s && !!e && s <= key && key <= e
}

const MARKER_TYPES: AstronomyEventType[] = ['meteor_shower', 'lunar_eclipse', 'solar_eclipse', 'planet_highlight', 'moon_phase']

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
 * Lưới tháng (phụ): mỗi ngày hiện biểu tượng theo loại tại NGÀY ĐỈNH (không còn chip chữ bị cắt),
 * vạch màu mảnh cho những ngày sự kiện đang hoạt động. Chạm vào ngày → danh sách sự kiện bên dưới.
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
  const total = daysInMonth(year, month)
  const lead = firstWeekdayMon(year, month)
  const todayKey = vnDayKey(new Date())

  const peaksByDay = new Map<string, AstronomyCalendarEvent[]>()
  for (const ev of events) {
    const k = vnDayKey(eventPeakIso(ev))
    if (!k) continue
    if (!peaksByDay.has(k)) peaksByDay.set(k, [])
    peaksByDay.get(k)!.push(ev)
  }
  const multiDay = events.filter((ev) => ev.type !== 'moon_phase' && vnDayKey(ev.startAt) !== vnDayKey(ev.endAt))

  const selectedEvents = selectedDayKey
    ? events
        .filter((ev) => vnDayKey(eventPeakIso(ev)) === selectedDayKey || (ev.type !== 'moon_phase' && isActiveOn(ev, selectedDayKey)))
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
        <p className="text-base font-semibold text-ds-text sm:text-lg">{vnMonthLabel(year, month)}</p>
        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-ds-muted transition hover:bg-ds-elevated/60 hover:text-ds-text"
          aria-label="Tháng sau"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className={`pb-2 text-[11px] font-semibold uppercase tracking-wider ${d === 'CN' ? 'text-rose-300/80' : 'text-ds-subtle'}`}>
            {d}
          </div>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-lg bg-ds-elevated/25 sm:aspect-[4/3]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: lead }).map((_, i) => (
            <div key={`pad-${i}`} aria-hidden />
          ))}
          {Array.from({ length: total }).map((_, i) => {
            const day = i + 1
            const key = dayKey(year, month, day)
            const peaks = peaksByDay.get(key) ?? []
            const active = multiDay.filter((ev) => isActiveOn(ev, key))
            const moonPeak = peaks.find((e) => e.type === 'moon_phase')
            const markers = MARKER_TYPES.filter((t) => t !== 'moon_phase' && peaks.some((e) => e.type === t))
            const isToday = key === todayKey
            const isSelected = key === selectedDayKey
            const tooltip = [...peaks.map((e) => `${e.titleVi} — ${vnTime(eventPeakIso(e))}`), ...active.filter((e) => !peaks.includes(e)).map((e) => `${e.titleVi} (đang hoạt động)`)].join('\n')
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDay(key)}
                title={tooltip || undefined}
                aria-label={`Ngày ${day}${peaks.length ? `: ${peaks.map((e) => e.titleVi).join(', ')}` : ''}`}
                aria-pressed={isSelected}
                className={`relative flex aspect-square flex-col items-center rounded-lg border p-1 text-left transition sm:aspect-[4/3] sm:items-stretch sm:p-1.5 ${
                  isSelected
                    ? 'border-ds-accent/60 bg-ds-accent/10'
                    : isToday
                      ? 'border-ds-accent/30 bg-ds-elevated/30'
                      : 'border-ds-border/30 bg-ds-elevated/10 hover:border-ds-border/70'
                }`}
              >
                <span className={`text-xs font-semibold tabular-nums sm:text-sm ${isToday ? 'text-ds-accent' : 'text-ds-muted'}`}>{day}</span>
                <span className="mt-auto flex flex-wrap items-center justify-center gap-0.5 sm:justify-start sm:gap-1">
                  {moonPeak?.observing?.visual?.kind === 'moon' ? (
                    <MoonPhaseDisc phaseDeg={moonPeak.observing.visual.phaseDeg} size={16} />
                  ) : null}
                  {markers.map((t) => (
                    <span
                      key={t}
                      className="flex h-4 w-4 items-center justify-center rounded-full sm:h-5 sm:w-5"
                      style={{ background: `color-mix(in srgb, ${TYPE_COLORS[t]} 22%, transparent)` }}
                    >
                      <EventTypeIcon type={t} accent={TYPE_COLORS[t]} className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    </span>
                  ))}
                </span>
                {active.length ? (
                  <span className="absolute inset-x-1 bottom-0.5 flex gap-0.5" aria-hidden>
                    {active.slice(0, 3).map((e) => (
                      <span key={e.id} className="h-[2px] flex-1 rounded-full" style={{ background: TYPE_COLORS[e.type], opacity: 0.6 }} />
                    ))}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 border-t border-ds-border/40 pt-3">
        {MARKER_TYPES.map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5 text-[11px] text-ds-muted">
            <EventTypeIcon type={t} accent={TYPE_COLORS[t]} className="h-3 w-3" />
            {TYPE_LABELS[t]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-[11px] text-ds-muted">
          <span className="h-[2px] w-4 rounded-full bg-violet-300/70" aria-hidden />
          Đang hoạt động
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
        <p className="mt-3 text-center text-xs text-ds-subtle">Chạm vào một ngày để xem sự kiện.</p>
      )}
    </section>
  )
}
