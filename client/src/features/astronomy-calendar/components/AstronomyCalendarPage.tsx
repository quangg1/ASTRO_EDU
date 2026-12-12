'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CalendarDays, ListOrdered, MapPin, Telescope } from 'lucide-react'
import { EmptyState } from '@/design-system'
import { AgentPageProvider } from '@/features/agent/public'
import {
  useAstronomyMonthCalendar,
  useTonightAstronomyCalendar,
  useUpcomingAstronomyCalendar,
} from '../hooks/useAstronomyCalendar'
import { buildCalendarAgentSessionContext } from '../lib/buildCalendarAgentSessionContext'
import {
  CALENDAR_LOCATIONS,
  TYPE_FILTERS,
  eventPeakIso,
  isMinorEvent,
  isTonightEvent,
  matchesTypeFilter,
  parseCalendarLocation,
  vnMonthLabel,
  vnParts,
  type CalendarLocationId,
  type TypeFilter,
} from '../lib/observingUi'
import type { AstronomyCalendarEvent } from '../types'
import { AstronomyEventDetailSheet } from './AstronomyEventDetailSheet'
import { AgendaCompactRow, AgendaEventCard } from './AgendaEventCard'
import { MonthEventCalendar } from './MonthEventCalendar'
import { TonightHighlight } from './TonightHighlight'

type CalendarView = 'agenda' | 'month'

const MONTHS_PAGE = 3

function sortByPeak(a: AstronomyCalendarEvent, b: AstronomyCalendarEvent) {
  return new Date(eventPeakIso(a)).getTime() - new Date(eventPeakIso(b)).getTime()
}

function dedupe(lists: Array<AstronomyCalendarEvent[] | undefined>): AstronomyCalendarEvent[] {
  const seen = new Set<string>()
  const out: AstronomyCalendarEvent[] = []
  for (const list of lists) {
    for (const ev of list ?? []) {
      if (seen.has(ev.id)) continue
      seen.add(ev.id)
      out.push(ev)
    }
  }
  return out
}

export function AstronomyCalendarPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const loc: CalendarLocationId = parseCalendarLocation(searchParams.get('loc'))
  const view: CalendarView = searchParams.get('view') === 'month' ? 'month' : 'agenda'
  const selectedEventId = searchParams.get('event')

  const nowParts = vnParts(new Date())!
  const [year, setYear] = useState(nowParts.year)
  const [month, setMonth] = useState(nowParts.month)
  const [filter, setFilter] = useState<TypeFilter>('all')
  const [visibleOnly, setVisibleOnly] = useState(false)
  const [monthsShown, setMonthsShown] = useState(MONTHS_PAGE)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)

  const { data: upcoming, loading: upcomingLoading } = useUpcomingAstronomyCalendar({ days: 365, preset: loc })
  const { data: tonight, loading: tonightLoading } = useTonightAstronomyCalendar({ preset: loc })
  const { data: monthData, loading: monthLoading } = useAstronomyMonthCalendar({ year, month, preset: loc })

  const updateQuery = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '') next.delete(k)
        else next.set(k, v)
      }
      const qs = next.toString()
      router.replace(qs ? `${pathname || '/calendar'}?${qs}` : pathname || '/calendar', { scroll: false })
    },
    [router, pathname, searchParams],
  )

  const catalog = useMemo(
    () => dedupe([upcoming?.events, monthData?.events, tonight?.events]),
    [upcoming?.events, monthData?.events, tonight?.events],
  )

  const selectedEvent = useMemo(
    () => (selectedEventId ? catalog.find((ev) => ev.id === selectedEventId) ?? null : null),
    [catalog, selectedEventId],
  )

  const passesFilters = useCallback(
    (ev: AstronomyCalendarEvent) => {
      if (!matchesTypeFilter(ev, filter)) return false
      if (visibleOnly) {
        const s = ev.observing?.visibility.status
        if (s !== 'visible' && s !== 'partly') return false
      }
      return true
    },
    [filter, visibleOnly],
  )

  const agendaGroups = useMemo(() => {
    const list = (upcoming?.events ?? []).filter(passesFilters).sort(sortByPeak)
    const groups: Array<{ key: string; label: string; events: AstronomyCalendarEvent[] }> = []
    for (const ev of list) {
      const p = vnParts(eventPeakIso(ev))
      if (!p) continue
      const key = `${p.year}-${String(p.month).padStart(2, '0')}`
      let g = groups[groups.length - 1]
      if (!g || g.key !== key) {
        g = { key, label: vnMonthLabel(p.year, p.month), events: [] }
        groups.push(g)
      }
      g.events.push(ev)
    }
    return groups
  }, [upcoming?.events, passesFilters])

  const tonightEvents = useMemo(
    () => (upcoming?.events ?? []).filter((ev) => isTonightEvent(ev) && !isMinorEvent(ev)),
    [upcoming?.events],
  )

  const monthEvents = useMemo(
    () => dedupe([monthData?.events, upcoming?.events]).filter(passesFilters),
    [monthData?.events, upcoming?.events, passesFilters],
  )

  const openEvent = useCallback((event: AstronomyCalendarEvent) => updateQuery({ event: event.id }), [updateQuery])
  const closeEvent = useCallback(() => updateQuery({ event: null }), [updateQuery])

  // Mở sự kiện từ link ?event= → nhảy lưới tháng tới đúng tháng của sự kiện.
  useEffect(() => {
    if (!selectedEvent) return
    const p = vnParts(eventPeakIso(selectedEvent))
    if (p && view === 'month') {
      setYear(p.year)
      setMonth(p.month)
    }
  }, [selectedEvent, view])

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(year, month - 1 + delta, 1))
    setYear(d.getUTCFullYear())
    setMonth(d.getUTCMonth() + 1)
    setSelectedDayKey(null)
  }

  const observerLabel =
    upcoming?.observer?.labelVi || CALENDAR_LOCATIONS.find((l) => l.id === loc)?.labelVi || 'Việt Nam'

  const agentSessionContext = useMemo(
    () =>
      buildCalendarAgentSessionContext({
        pathname: `${pathname || '/calendar'}${selectedEventId ? `?event=${selectedEventId}` : ''}`,
        selectedEvent,
        upcomingTitles: (upcoming?.events ?? []).filter((e) => !isMinorEvent(e)).slice(0, 6).map((e) => e.titleVi),
      }),
    [pathname, selectedEventId, selectedEvent, upcoming?.events],
  )

  const visibleGroups = agendaGroups.slice(0, monthsShown)

  return (
    <AgentPageProvider value={{ sessionContext: agentSessionContext }}>
      <div className="relative mx-auto max-w-5xl px-4 pb-20 pt-24">
        <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-ds-border bg-ds-elevated text-ds-accent">
              <Telescope className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ds-text sm:text-3xl">Lịch Thiên Văn</h1>
              <p className="mt-0.5 text-xs text-ds-subtle">Giờ Việt Nam (UTC+7) · tính riêng cho vị trí bạn chọn</p>
            </div>
          </div>

          <div role="radiogroup" aria-label="Vị trí quan sát" className="flex items-center gap-1 rounded-xl border border-ds-border/60 bg-ds-elevated/40 p-1">
            <MapPin className="ml-1.5 h-4 w-4 shrink-0 text-ds-accent" aria-hidden />
            {CALENDAR_LOCATIONS.map((l) => (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={loc === l.id}
                onClick={() => updateQuery({ loc: l.id === 'hanoi' ? null : l.id })}
                className={`min-h-[36px] rounded-lg px-3 text-sm font-medium transition ${
                  loc === l.id ? 'bg-ds-accent/20 text-ds-text ring-1 ring-ds-accent/40' : 'text-ds-muted hover:text-ds-text'
                }`}
              >
                {l.shortVi}
              </button>
            ))}
          </div>
        </header>

        <TonightHighlight sky={tonight?.sky} loading={tonightLoading} events={tonightEvents} onOpenEvent={openEvent} />

        <div className="sticky top-16 z-20 -mx-4 mt-6 border-b border-ds-border/40 bg-ds-base/85 px-4 py-3 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Chế độ xem" className="flex rounded-xl border border-ds-border/60 bg-ds-elevated/40 p-1">
              {(
                [
                  { id: 'agenda', label: 'Sắp tới', Icon: ListOrdered },
                  { id: 'month', label: 'Lịch tháng', Icon: CalendarDays },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  onClick={() => updateQuery({ view: id === 'agenda' ? null : 'month' })}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition ${
                    view === id ? 'bg-ds-accent/20 text-ds-text ring-1 ring-ds-accent/40' : 'text-ds-muted hover:text-ds-text'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ds-muted">
              <input
                type="checkbox"
                checked={visibleOnly}
                onChange={(e) => setVisibleOnly(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Chỉ sự kiện thấy được ở {observerLabel}
            </label>
          </div>
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TYPE_FILTERS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                aria-pressed={filter === chip.id}
                onClick={() => setFilter(chip.id)}
                className={`min-h-[34px] shrink-0 rounded-full border px-3.5 text-xs font-medium transition ${
                  filter === chip.id
                    ? 'border-ds-accent/50 bg-ds-accent/15 text-ds-text'
                    : 'border-ds-border/40 bg-ds-elevated/30 text-ds-muted hover:text-ds-text'
                }`}
              >
                {chip.labelVi}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {view === 'agenda' ? (
            upcomingLoading && !upcoming ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="cosmo-dark-panel h-56 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : agendaGroups.length ? (
              <div className="space-y-8">
                {visibleGroups.map((g) => (
                  <section key={g.key} aria-labelledby={`month-${g.key}`}>
                    <h2 id={`month-${g.key}`} className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ds-subtle">
                      {g.label}
                    </h2>
                    <div className="space-y-3">
                      {g.events.map((ev) =>
                        isMinorEvent(ev) && filter !== 'moon_phase' ? (
                          <AgendaCompactRow key={ev.id} event={ev} onOpen={openEvent} />
                        ) : (
                          <AgendaEventCard key={ev.id} event={ev} onOpen={openEvent} />
                        ),
                      )}
                    </div>
                  </section>
                ))}
                {agendaGroups.length > monthsShown ? (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setMonthsShown((n) => n + MONTHS_PAGE)}
                      className="min-h-[44px] rounded-xl border border-ds-border bg-ds-elevated/50 px-5 text-sm font-medium text-ds-text transition hover:border-ds-accent/40"
                    >
                      Xem thêm {Math.min(MONTHS_PAGE, agendaGroups.length - monthsShown)} tháng
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <EmptyState
                title="Chưa có sự kiện phù hợp"
                description={
                  filter !== 'all' || visibleOnly
                    ? 'Thử bỏ bớt bộ lọc để xem thêm sự kiện.'
                    : 'Lịch chưa có sự kiện nào được xuất bản cho 12 tháng tới.'
                }
              />
            )
          ) : (
            <MonthEventCalendar
              year={year}
              month={month}
              events={monthEvents}
              selectedDayKey={selectedDayKey}
              onSelectDay={setSelectedDayKey}
              onShiftMonth={shiftMonth}
              onSelectEvent={openEvent}
              loading={monthLoading}
            />
          )}
        </div>

        <AstronomyEventDetailSheet event={selectedEvent} open={!!selectedEvent} onClose={closeEvent} />
      </div>
    </AgentPageProvider>
  )
}
