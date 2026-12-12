'use client'

import { useMemo } from 'react'
import { Binoculars, CalendarClock, ChevronRight, Eye, Telescope } from 'lucide-react'
import {
  MoonPhaseDisc,
  useTonightAstronomyCalendar,
  type AstronomyCalendarEvent,
  type SkyWeatherSnapshot,
} from '@/features/astronomy-calendar/public'
import {
  SkyHudSheet,
  computeSunSkyState,
  formatSkyClockVi,
  pickTonightDeepSky,
  rateTonight,
  tonightWindow,
  DEEP_SKY_EQUIPMENT_VI,
  type DeepSkyEquipment,
  type SkyExploreTarget,
  type SkyObserver,
} from '@/features/explore/public'
import { useHideCosmoWhile } from '@/features/agent/cosmoVisibility'
import { DeepSkyPhoto } from './DeepSkyPhoto'

type JumpEvent = Pick<AstronomyCalendarEvent, 'exploreTarget' | 'exploreView' | 'peakAt' | 'startAt' | 'lessonHref'>

type Props = {
  onClose: () => void
  observer: SkyObserver
  placeLabel: string
  calendarQuery: { lat: number; lon: number; tzOffsetMinutes: number }
  deepSkyTargets: SkyExploreTarget[]
  skyWeather: SkyWeatherSnapshot | null
  events: AstronomyCalendarEvent[]
  /** Chọn mục tiêu và đặt đồng hồ bầu trời về giờ đẹp nhất. */
  onJump: (event: JumpEvent) => void
  onOpenEvents: () => void
}

const EQUIPMENT_ICON: Record<DeepSkyEquipment, typeof Eye> = {
  eye: Eye,
  binoculars: Binoculars,
  telescope: Telescope,
}

const TONE_CLASS = {
  good: 'border-emerald-300/30 bg-emerald-400/10 text-emerald-100',
  ok: 'border-amber-300/30 bg-amber-400/10 text-amber-100',
  poor: 'border-rose-300/30 bg-rose-400/10 text-rose-100',
} as const

function formatEventDateVi(iso: string, observer: SkyObserver): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: observer.timeZone || undefined,
    })
  } catch {
    return new Date(iso).toLocaleString('vi-VN')
  }
}

function jump(target: string, at: Date | string | null): JumpEvent {
  const iso = at ? new Date(at).toISOString() : null
  return { exploreTarget: target, exploreView: 'sky', peakAt: iso, startAt: iso ?? new Date().toISOString(), lessonHref: null }
}

/** "Tối nay xem gì" — thời tiết, Mặt Trăng, hành tinh, thiên hà/tinh vân đẹp nhất và sự kiện sắp tới. */
export function ExploreSkyTonightPanel({
  onClose,
  observer,
  placeLabel,
  calendarQuery,
  deepSkyTargets,
  skyWeather,
  events,
  onJump,
  onOpenEvents,
}: Props) {
  useHideCosmoWhile(true, 'sky-tonight')
  const { data, loading } = useTonightAstronomyCalendar(calendarQuery)
  const sky = data?.sky ?? null

  const hourKey = Math.floor(observer.at.getTime() / 3_600_000)
  const win = useMemo(
    () => tonightWindow(observer, computeSunSkyState(observer).altDeg),
    // Đồng hồ chạy mỗi giây — chỉ tính lại theo giờ hoặc khi đổi nơi ngắm.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hourKey, observer.latDeg, observer.lonDeg],
  )
  const deepSky = useMemo(
    () => pickTonightDeepSky(deepSkyTargets, observer, win),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deepSkyTargets, win, observer.bortle],
  )
  const rating = rateTonight({
    cloudCoverPct: skyWeather?.cloudCoverPct ?? null,
    moonIllumPct: sky?.moon.illuminationPct ?? null,
    bortle: observer.bortle,
  })
  const planets = (sky?.planets ?? []).filter((p) => p.altDeg > 5)
  const upcoming = events.slice(0, 2)

  return (
    <SkyHudSheet open onClose={onClose} subtitle={`Tại ${placeLabel}`} title="Tối nay xem gì?" maxHeightClass="max-h-[min(60vh,520px)]">
      <div className="space-y-3.5">
        <div className={`rounded-xl border px-3 py-2.5 ${TONE_CLASS[rating.tone]}`}>
          <p className="text-sm font-semibold">{rating.labelVi}</p>
          {rating.reasonsVi.length ? (
            <p className="mt-0.5 text-[11px] leading-relaxed opacity-85">{rating.reasonsVi.join(' · ')}</p>
          ) : null}
          <p className="mt-1 text-[11px] opacity-75">
            Trời tối từ {formatSkyClockVi(win.start, observer)} đến {formatSkyClockVi(win.end, observer)}
          </p>
        </div>

        {sky ? (
          <button
            type="button"
            onClick={() => onJump(jump('planet-moon', sky.moon.at ?? sky.moon.riseAt ?? null))}
            className="flex w-full items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5 text-left transition hover:bg-white/[0.08]"
          >
            <MoonPhaseDisc phaseDeg={sky.moon.phaseDeg} brightLimbAngleDeg={sky.moon.brightLimbAngleDeg} size={42} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-slate-100">
                Mặt Trăng · {sky.moon.phaseNameVi} ({Math.round(sky.moon.illuminationPct)}%)
              </span>
              <span className="block text-[11px] text-slate-400">
                {[sky.moon.riseVi ? `Mọc ${sky.moon.riseVi}` : null, sky.moon.setVi ? `lặn ${sky.moon.setVi}` : null]
                  .filter(Boolean)
                  .join(' · ') || sky.darkSkyVi}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
        ) : loading ? (
          <div className="h-[62px] animate-pulse rounded-xl bg-white/[0.04]" />
        ) : null}

        <section>
          <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300/80">Hành tinh</p>
          {planets.length ? (
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {planets.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onJump(jump(p.target, p.bestAt))}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-white/[0.06]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-slate-100">{p.nameVi}</span>
                      <span className="block truncate text-[10px] text-slate-500">
                        {p.bestTimeVi} · hướng {p.compassVi} · cao {Math.round(p.altDeg)}°
                      </span>
                    </span>
                    <Eye className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" aria-label="Thấy bằng mắt thường" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-1 text-[11px] text-slate-500">
              {loading ? 'Đang tính vị trí hành tinh…' : 'Tối nay không có hành tinh sáng nào lên cao.'}
            </p>
          )}
        </section>

        <section>
          <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300/80">
            Thiên hà, tinh vân & cụm sao đẹp nhất
          </p>
          {deepSky.length ? (
            <ul className="grid grid-cols-1 gap-1">
              {deepSky.map((d) => {
                const Icon = EQUIPMENT_ICON[d.equipment]
                return (
                  <li key={d.target.id}>
                    <button
                      type="button"
                      onClick={() => onJump(jump(d.target.id, d.bestAt))}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-white/[0.06]"
                    >
                      <DeepSkyPhoto target={d.target} className="h-9 w-9" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-slate-100">{d.target.nameVi}</span>
                        <span className="block truncate text-[10px] text-slate-500">
                          M{d.target.deepSky?.messier} · {formatSkyClockVi(d.bestAt, observer)} hướng {d.dirVi}
                        </span>
                      </span>
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-400/10 px-1.5 py-0.5 text-[10px] text-violet-200"
                        title={`Cần: ${DEEP_SKY_EQUIPMENT_VI[d.equipment]}`}
                      >
                        <Icon className="h-3 w-3" aria-hidden />
                        {d.equipment === 'eye' ? 'Mắt thường' : d.equipment === 'binoculars' ? 'Ống nhòm' : 'Kính'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-1 text-[11px] text-slate-500">Đêm nay chưa có vật thể nổi bật nào lên đủ cao.</p>
          )}
        </section>

        {upcoming.length ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-300/80">Sắp diễn ra</p>
              <button type="button" onClick={onOpenEvents} className="text-[10px] font-medium text-sky-300 hover:underline">
                Xem lịch
              </button>
            </div>
            <ul className="space-y-1">
              {upcoming.map((ev) => (
                <li key={ev.id}>
                  <button
                    type="button"
                    onClick={() => onJump(ev)}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-white/[0.06]"
                  >
                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-slate-100">{ev.titleVi}</span>
                      <span className="block truncate text-[10px] text-slate-500">
                        {ev.isLive ? 'Đang diễn ra' : formatEventDateVi(ev.peakAt || ev.startAt, observer)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </SkyHudSheet>
  )
}
