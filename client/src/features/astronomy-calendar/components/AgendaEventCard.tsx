'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Bell, BellRing, ChevronRight, Clock, Compass, Moon, Telescope } from 'lucide-react'
import { Badge } from '@/design-system'
import type { AstronomyCalendarEvent } from '../types'
import {
  TYPE_COLORS,
  TYPE_LABELS,
  eventPeakIso,
  isTonightEvent,
  visibilityTone,
  vnParts,
  vnShortDate,
  vnTime,
} from '../lib/observingUi'
import { useEventReminder } from '../hooks/useEventReminder'
import { EventCardVisual } from '../visuals/EventVisual'
import { MoonPhaseDisc } from '../visuals/MoonPhaseDisc'

export function VisibilityBadge({ event, size = 'sm' }: { event: AstronomyCalendarEvent; size?: 'sm' | 'md' }) {
  const vis = event.observing?.visibility
  if (!vis) return null
  return (
    <Badge tone={visibilityTone(vis.status)} size={size} dot title={vis.detailVi || vis.labelVi}>
      {vis.labelVi}
    </Badge>
  )
}

export function TypePill({ event }: { event: AstronomyCalendarEvent }) {
  const color = TYPE_COLORS[event.type]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-ds-chip border px-2 py-0.5 text-[11px] font-medium"
      style={{
        color,
        borderColor: `color-mix(in srgb, ${color} 35%, transparent)`,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />
      {TYPE_LABELS[event.type]}
    </span>
  )
}

function DateBlock({ iso }: { iso: string }) {
  const p = vnParts(iso)
  if (!p) return null
  return (
    <div className="flex flex-col items-center rounded-xl border border-white/10 bg-black/55 px-2.5 py-1.5 leading-none backdrop-blur-sm">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-ds-subtle">Th{p.month}</span>
      <span className="mt-0.5 text-xl font-bold tabular-nums text-ds-text">{p.day}</span>
    </div>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ds-subtle">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 text-[13px] leading-snug text-ds-text">{value}</dd>
    </div>
  )
}

type Props = {
  event: AstronomyCalendarEvent
  onOpen: (event: AstronomyCalendarEvent) => void
  now?: Date
}

/** Thẻ lớn trong danh sách "Sắp tới": minh hoạ + khi nào / ở đâu / cách xem từ Việt Nam. */
export function AgendaEventCard({ event, onOpen, now }: Props) {
  const obs = event.observing
  const tonight = isTonightEvent(event, now)
  const reminder = useEventReminder(event)
  const peakIso = eventPeakIso(event)
  const accent = TYPE_COLORS[event.type]
  const notVisible = obs?.visibility.status === 'not_visible'

  return (
    <article
      className={`cosmo-dark-panel group relative overflow-hidden rounded-2xl transition-colors hover:border-ds-accent/30 ${
        tonight ? 'ring-1 ring-ds-accent/50' : ''
      }`}
    >
      <div className="grid sm:grid-cols-[12rem_1fr]">
        <button
          type="button"
          onClick={() => onOpen(event)}
          aria-label={`Xem chi tiết ${event.titleVi}`}
          className="relative h-44 overflow-hidden border-b border-ds-border/40 bg-black/50 sm:h-auto sm:min-h-[13rem] sm:border-b-0 sm:border-r"
          style={{ background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, ${accent} 12%, #050816), #03050d 75%)` }}
        >
          <EventCardVisual event={event} className={`absolute inset-0 h-full w-full ${notVisible ? 'opacity-70' : ''}`} />
          <div className="absolute left-2.5 top-2.5">
            <DateBlock iso={peakIso} />
          </div>
          {tonight ? (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-ds-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ds-accent-fg">
              Tối nay
            </span>
          ) : null}
        </button>

        <div className="flex min-w-0 flex-col p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            <TypePill event={event} />
            <VisibilityBadge event={event} />
          </div>

          <h3 className="mt-2 text-lg font-semibold leading-snug text-ds-text sm:text-xl">
            <button type="button" onClick={() => onOpen(event)} className="text-left hover:text-white focus-visible:outline-none focus-visible:underline">
              {event.titleVi}
            </button>
          </h3>

          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ds-muted">
            <Clock className="h-3.5 w-3.5 shrink-0 text-ds-accent" aria-hidden />
            Đỉnh {vnTime(peakIso)} · {vnShortDate(peakIso)}
            <span className="text-ds-subtle">(giờ VN)</span>
          </p>

          {obs ? (
            <dl className="mt-3 grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
              {obs.best ? (
                <Fact
                  icon={<Telescope className="h-3 w-3" aria-hidden />}
                  label="Xem tốt nhất"
                  value={obs.best.labelVi}
                />
              ) : null}
              {obs.direction ? (
                <Fact icon={<Compass className="h-3 w-3" aria-hidden />} label="Hướng nhìn" value={obs.direction.labelVi} />
              ) : null}
              {obs.moon && event.type !== 'moon_phase' && event.type !== 'lunar_eclipse' && event.type !== 'solar_eclipse' ? (
                <Fact
                  icon={<Moon className="h-3 w-3" aria-hidden />}
                  label="Mặt Trăng"
                  value={obs.moon.interferenceVi || `${obs.moon.illuminationPct}% — ${obs.moon.phaseNameVi}`}
                />
              ) : null}
            </dl>
          ) : event.summaryVi ? (
            <p className="mt-2 text-sm leading-relaxed text-ds-muted">{event.summaryVi}</p>
          ) : null}

          {obs?.howToWatchVi ? (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ds-muted">
              <span className="font-semibold text-ds-text">Cách xem: </span>
              {obs.howToWatchVi}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpen(event)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-ds-border bg-ds-elevated/60 px-3.5 text-sm font-medium text-ds-text transition hover:border-ds-accent/40"
            >
              Chi tiết
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
            {event.exploreHref ? (
              <Link
                href={event.exploreHref}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ds-accent/40 bg-ds-accent/10 px-3.5 text-sm font-semibold text-ds-accent transition hover:bg-ds-accent/15"
              >
                {event.skyHref ? 'Xem trên bầu trời' : event.ctaLabelVi || 'Mở La bàn'}
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : null}
            {reminder.canRemind ? (
              <button
                type="button"
                disabled={reminder.busy || reminder.reminded}
                onClick={() => void reminder.remind()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3.5 text-sm font-medium text-violet-100 transition hover:bg-violet-500/15 disabled:opacity-60"
              >
                {reminder.reminded ? <BellRing className="h-4 w-4" aria-hidden /> : <Bell className="h-4 w-4" aria-hidden />}
                {reminder.reminded ? 'Đã đặt nhắc' : reminder.busy ? 'Đang đặt…' : 'Nhắc tôi'}
              </button>
            ) : null}
          </div>
          {reminder.message ? <p className="mt-2 text-xs text-ds-subtle" role="status">{reminder.message}</p> : null}
        </div>
      </div>
    </article>
  )
}

/** Dòng gọn cho pha trăng thượng/hạ huyền (và các sự kiện phụ). */
export function AgendaCompactRow({ event, onOpen }: Props) {
  const v = event.observing?.visual
  const peakIso = eventPeakIso(event)
  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      className="group flex w-full items-center gap-3 rounded-xl border border-ds-border/50 bg-ds-elevated/25 px-3 py-2.5 text-left transition hover:border-ds-accent/30 hover:bg-ds-elevated/40"
    >
      {v?.kind === 'moon' ? (
        <MoonPhaseDisc phaseDeg={v.phaseDeg} brightLimbAngleDeg={v.brightLimbAngleDeg} size={36} />
      ) : (
        <span className="h-9 w-9 rounded-full" style={{ background: TYPE_COLORS[event.type] }} aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ds-text">{event.titleVi}</span>
        <span className="block truncate text-xs text-ds-subtle">
          {vnTime(peakIso)} · {vnShortDate(peakIso)}
          {event.observing?.best?.labelVi ? ` · ${event.observing.best.labelVi}` : ''}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ds-subtle transition group-hover:translate-x-0.5 group-hover:text-ds-accent" aria-hidden />
    </button>
  )
}
