'use client'

import Link from 'next/link'
import { ArrowUpRight, Sparkles, Sunrise, Sunset } from 'lucide-react'
import type { AstronomyCalendarEvent, AstronomyTonightSky } from '../types'
import { TYPE_COLORS, vnTime } from '../lib/observingUi'
import { MoonPhaseDisc } from '../visuals/MoonPhaseDisc'
import { CosmoPanel } from './calendarUiPrimitives'

function skyHref(sky: AstronomyTonightSky, target: string | null, at: string | null) {
  const q = new URLSearchParams({ view: 'sky' })
  if (target) q.set('target', target)
  q.set('lat', String(sky.observer.lat))
  q.set('lon', String(sky.observer.lon))
  if (at) q.set('time', at)
  return `/explore?${q.toString()}`
}

type Props = {
  sky: AstronomyTonightSky | null | undefined
  loading?: boolean
  events: AstronomyCalendarEvent[]
  onOpenEvent: (event: AstronomyCalendarEvent) => void
}

/** "Tối nay": Mặt Trăng, hành tinh thấy được và sự kiện diễn ra đêm nay — tính cho vị trí đang chọn. */
export function TonightHighlight({ sky, loading, events, onOpenEvent }: Props) {
  if (loading && !sky) {
    return <div className="cosmo-dark-panel h-48 animate-pulse rounded-2xl" aria-hidden />
  }
  if (!sky) return null
  const moon = sky.moon

  return (
    <CosmoPanel accent="var(--color-accent)" glow className="p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-ds-text sm:text-xl">
          Tối nay <span className="font-medium text-ds-subtle">· {sky.dateVi}</span>
        </h2>
        <p className="flex items-center gap-3 text-xs text-ds-muted">
          {sky.sunsetVi ? (
            <span className="inline-flex items-center gap-1">
              <Sunset className="h-3.5 w-3.5 text-ds-amber" aria-hidden />
              Lặn {sky.sunsetVi}
            </span>
          ) : null}
          {sky.sunriseVi ? (
            <span className="inline-flex items-center gap-1">
              <Sunrise className="h-3.5 w-3.5 text-ds-amber" aria-hidden />
              Mọc {sky.sunriseVi}
            </span>
          ) : null}
        </p>
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-[auto_1fr]">
        <div className="flex items-center gap-4">
          <MoonPhaseDisc phaseDeg={moon.phaseDeg} brightLimbAngleDeg={moon.brightLimbAngleDeg} size={92} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ds-text">{moon.phaseNameVi}</p>
            <p className="text-2xl font-bold tabular-nums text-ds-text">{moon.illuminationPct}%</p>
            <p className="text-xs text-ds-muted">
              {moon.riseVi ? `Mọc ${moon.riseVi}` : null}
              {moon.riseVi && moon.setVi ? ' · ' : null}
              {moon.setVi ? `Lặn ${moon.setVi}` : null}
            </p>
            <p className="mt-1 max-w-[16rem] text-xs leading-snug text-ds-subtle">{sky.darkSkyVi}</p>
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ds-subtle">Hành tinh thấy được</h3>
          {sky.planets.length ? (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {sky.planets.map((p) => (
                <li key={p.id}>
                  <Link
                    href={skyHref(sky, p.target, p.bestAt)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-ds-border/50 bg-ds-elevated/30 px-3 py-2 transition hover:border-ds-accent/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-ds-text">{p.nameVi}</span>
                      <span className="block text-xs text-ds-muted">
                        {p.bestTimeVi} · hướng {p.compassVi}, cao {Math.round(p.altDeg)}°
                      </span>
                      {p.visibleFromVi ? (
                        <span className="block text-[11px] text-ds-subtle">Thấy {p.visibleFromVi}</span>
                      ) : null}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-ds-subtle transition group-hover:text-ds-accent" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ds-muted">Không có hành tinh sáng nào đủ cao trong đêm nay.</p>
          )}

          {events.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onOpenEvent(ev)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:brightness-110"
                  style={{
                    color: TYPE_COLORS[ev.type],
                    borderColor: `color-mix(in srgb, ${TYPE_COLORS[ev.type]} 40%, transparent)`,
                    background: `color-mix(in srgb, ${TYPE_COLORS[ev.type]} 12%, transparent)`,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  {ev.titleVi}
                  {ev.observing?.best?.at ? <span className="text-ds-subtle">· {vnTime(ev.observing.best.at)}</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Link
          href={skyHref(sky, null, moon.at)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ds-accent/40 bg-ds-accent/10 px-3.5 text-sm font-semibold text-ds-accent transition hover:bg-ds-accent/15"
        >
          Mở bầu trời tối nay
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </CosmoPanel>
  )
}
