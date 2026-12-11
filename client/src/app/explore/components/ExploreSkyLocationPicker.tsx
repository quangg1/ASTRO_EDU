'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Keyboard, Loader2, MapPin, Moon, Search, Sun, X } from 'lucide-react'
import {
  SKY_OBSERVING_SITES,
  SKY_OBSERVING_SITE_GROUP_LABEL_VI,
  bortleLabelVi,
  bortleToMagLimit,
  bortleTone,
  clampBortle,
  computeSunSkyState,
  customSkyLocation,
  deviceTimeZone,
  foldVi,
  formatLatLonVi,
  formatUtcOffsetLabel,
  milkyWayVisibilityForBortle,
  skyLocationDisplayName,
  skyLocationFromSite,
  skyObserverFromLocation,
  timeZoneOffsetMinutes,
  type SkyLocation,
  type SkyObservingSite,
  type SkyObservingSiteGroup,
} from '@/features/explore/public'

type Props = {
  open: boolean
  onClose: () => void
  current: SkyLocation
  onApply: (loc: SkyLocation) => void
}

const GROUP_ORDER: SkyObservingSiteGroup[] = ['vietnam', 'dark-sky', 'teaching']

/** Số sao mắt thường thấy được trên toàn bầu trời theo cấp sao giới hạn (xấp xỉ). */
function nakedEyeStarCount(magLimit: number): number {
  const table: Array<[number, number]> = [
    [3, 170],
    [4, 510],
    [5, 1600],
    [6, 4800],
    [6.5, 8500],
    [7, 14000],
  ]
  if (magLimit <= table[0][0]) return table[0][1]
  for (let i = 1; i < table.length; i++) {
    const [m1, n1] = table[i]
    const [m0, n0] = table[i - 1]
    if (magLimit <= m1) {
      const t = (magLimit - m0) / (m1 - m0)
      return Math.round(Math.exp(Math.log(n0) + t * (Math.log(n1) - Math.log(n0))))
    }
  }
  return table[table.length - 1][1]
}

function roundStars(n: number): string {
  if (n >= 1000) return `${(Math.round(n / 100) / 10).toLocaleString('vi-VN')} nghìn`
  return String(Math.round(n / 10) * 10)
}

function localClock(timeZone: string, now: Date): { hhmm: string; offset: string } {
  const hhmm = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone })
  return { hhmm, offset: formatUtcOffsetLabel(timeZoneOffsetMinutes(now, timeZone)) }
}

const TONE_CLASS: Record<ReturnType<typeof bortleTone>, string> = {
  dark: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
  mid: 'border-amber-400/30 bg-amber-500/10 text-amber-200',
  bright: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
}

export function BortleBadge({ bortle, compact = false }: { bortle: number; compact?: boolean }) {
  const b = clampBortle(bortle)
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-px text-[10px] font-medium tabular-nums ${TONE_CLASS[bortleTone(b)]}`}
      title={`Thang Bortle ${b}/9 — ${bortleLabelVi(b)}`}
    >
      Bortle {b}
      {compact ? null : <span className="ml-1 font-normal opacity-80">· {bortleLabelVi(b)}</span>}
    </span>
  )
}

export function ExploreSkyLocationPicker({ open, onClose, current, onApply }: Props) {
  const [query, setQuery] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const [latText, setLatText] = useState('')
  const [lonText, setLonText] = useState('')
  const [customError, setCustomError] = useState<string | null>(null)
  const [geo, setGeo] = useState<{ status: 'idle' | 'loading' | 'error'; message?: string }>({
    status: 'idle',
  })
  const [now, setNow] = useState(() => new Date())
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 30_000)
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearInterval(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    setLatText(current.latDeg.toFixed(4))
    setLonText(current.lonDeg.toFixed(4))
    setCustomError(null)
  }, [open, current.latDeg, current.lonDeg])

  const siteNight = useMemo(() => {
    const out = new Map<string, boolean>()
    for (const s of SKY_OBSERVING_SITES) {
      const obs = skyObserverFromLocation(skyLocationFromSite(s), now)
      out.set(s.id, computeSunSkyState(obs).altDeg < -6)
    }
    return out
  }, [now])

  const filtered = useMemo(() => {
    const q = foldVi(query.trim())
    if (!q) return SKY_OBSERVING_SITES
    return SKY_OBSERVING_SITES.filter((s) =>
      foldVi([s.nameVi, s.regionVi, ...s.tagsVi].join(' ')).includes(q),
    )
  }, [query])

  if (!open) return null

  const bortle = clampBortle(current.bortle)
  const magLimit = bortleToMagLimit(bortle)
  const mw = milkyWayVisibilityForBortle(bortle)
  const currentSite = current.siteId
    ? SKY_OBSERVING_SITES.find((s) => s.id === current.siteId) ?? null
    : null
  const clock = localClock(current.timeZone, now)

  const pickSite = (site: SkyObservingSite) => {
    onApply(skyLocationFromSite(site))
  }

  const setBortle = (b: number) => {
    onApply({ ...current, bortle: clampBortle(b) })
  }

  const useMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeo({ status: 'error', message: 'Trình duyệt này không hỗ trợ lấy vị trí.' })
      return
    }
    setGeo({ status: 'loading' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ status: 'idle' })
        onApply(
          customSkyLocation({
            latDeg: pos.coords.latitude,
            lonDeg: pos.coords.longitude,
            timeZone: deviceTimeZone(),
            bortle: 5,
            name: 'Vị trí của tôi',
            source: 'geo',
          }),
        )
      },
      (err) => {
        setGeo({
          status: 'error',
          message:
            err.code === err.PERMISSION_DENIED
              ? 'Bạn đã chặn quyền vị trí. Hãy cho phép trong trình duyệt hoặc nhập tọa độ.'
              : 'Không lấy được vị trí lúc này. Thử lại hoặc nhập tọa độ.',
        })
      },
      { maximumAge: 300_000, timeout: 12_000 },
    )
  }

  const applyCustom = () => {
    const lat = Number(latText.replace(',', '.'))
    const lon = Number(lonText.replace(',', '.'))
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCustomError('Vĩ độ phải nằm trong khoảng −90 đến 90 (âm = Nam bán cầu).')
      return
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setCustomError('Kinh độ phải nằm trong khoảng −180 đến 180 (âm = phía Tây).')
      return
    }
    setCustomError(null)
    onApply(customSkyLocation({ latDeg: lat, lonDeg: lon, bortle, source: 'custom' }))
  }

  return (
    <div
      className="pointer-events-auto fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] top-14 z-[60] md:bottom-0 flex items-end justify-center bg-black/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sky-location-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#070b14]/97 shadow-[0_-12px_60px_rgba(0,0,0,0.6)] sm:w-[min(46rem,calc(100vw-2rem))] sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 pb-3 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300/80">
              Nơi quan sát
            </p>
            <h2 id="sky-location-title" className="mt-0.5 text-lg font-semibold text-white">
              Bạn muốn ngắm sao từ đâu?
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Bầu trời, giờ địa phương và độ tối sẽ đổi theo nơi bạn chọn.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Đóng bộ chọn địa điểm"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-4">
          {/* Nơi đang chọn + thanh Bortle */}
          <section className="rounded-2xl border border-sky-400/20 bg-gradient-to-br from-sky-950/40 to-black/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <MapPin className="h-4 w-4 shrink-0 text-sky-300" />
                  <span className="truncate">{skyLocationDisplayName(current)}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {currentSite ? `${currentSite.regionVi} · ` : ''}
                  {formatLatLonVi(current.latDeg, current.lonDeg)}
                  {currentSite?.elevationM ? ` · ${currentSite.elevationM.toLocaleString('vi-VN')} m` : ''}
                </p>
              </div>
              <p className="text-right text-[11px] tabular-nums text-slate-300">
                Bây giờ ở đó <span className="font-semibold text-white">{clock.hhmm}</span>
                <span className="ml-1 text-slate-500">{clock.offset}</span>
              </p>
            </div>
            {currentSite ? (
              <p className="mt-2 text-xs leading-relaxed text-slate-300/90">{currentSite.blurbVi}</p>
            ) : null}

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="sky-bortle" className="text-xs font-medium text-slate-200">
                  Ô nhiễm ánh sáng
                </label>
                <BortleBadge bortle={bortle} />
              </div>
              <input
                id="sky-bortle"
                type="range"
                min={1}
                max={9}
                step={1}
                value={bortle}
                onChange={(e) => setBortle(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-gradient-to-r from-[#0b1430] via-[#5b4a2a] to-[#f2b36b] accent-sky-300"
                aria-valuetext={`Bortle ${bortle}, ${bortleLabelVi(bortle)}`}
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>1 · trời tối hoàn hảo</span>
                <span>9 · trung tâm đô thị</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                Mắt thường thấy sao tới cấp <b className="text-slate-200">{magLimit.toFixed(1)}</b> — khoảng{' '}
                <b className="text-slate-200">{roundStars(nakedEyeStarCount(magLimit) / 2)}</b> sao trên nửa bầu
                trời. Dải Ngân Hà:{' '}
                <b className="text-slate-200">
                  {mw >= 0.9 ? 'rõ nét' : mw >= 0.4 ? 'mờ nhạt' : mw > 0 ? 'gần như không thấy' : 'không thấy'}
                </b>
                .
              </p>
            </div>
          </section>

          {/* Hành động nhanh */}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={useMyLocation}
              disabled={geo.status === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-100 transition hover:bg-sky-500/20 disabled:opacity-60"
            >
              {geo.status === 'loading' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" />
              )}
              Vị trí của tôi
            </button>
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              aria-expanded={showCustom}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                showCustom
                  ? 'border-white/25 bg-white/10 text-white'
                  : 'border-white/10 text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              Nhập tọa độ
            </button>
          </div>
          {geo.status === 'error' ? (
            <p className="mt-2 text-[11px] text-rose-300/90" role="alert">
              {geo.message}
            </p>
          ) : null}

          {showCustom ? (
            <form
              className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 sm:grid-cols-[1fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault()
                applyCustom()
              }}
            >
              <label className="text-[11px] text-slate-400">
                Vĩ độ (−90…90)
                <input
                  inputMode="decimal"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-sm tabular-nums text-white outline-none focus:border-sky-400/50"
                  placeholder="21.03"
                />
              </label>
              <label className="text-[11px] text-slate-400">
                Kinh độ (−180…180)
                <input
                  inputMode="decimal"
                  value={lonText}
                  onChange={(e) => setLonText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-sm tabular-nums text-white outline-none focus:border-sky-400/50"
                  placeholder="105.85"
                />
              </label>
              <button
                type="submit"
                className="col-span-2 self-end rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white/90 sm:col-span-1"
              >
                Xem bầu trời
              </button>
              {customError ? (
                <p className="col-span-full text-[11px] text-rose-300/90" role="alert">
                  {customError}
                </p>
              ) : (
                <p className="col-span-full text-[10px] text-slate-500">
                  Múi giờ được ước tính theo kinh độ. Kéo thanh Bortle ở trên cho đúng độ sáng nơi đó.
                </p>
              )}
            </form>
          ) : null}

          {/* Tìm kiếm */}
          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nơi: Đà Lạt, Chile, cực quang…"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-8 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400/40"
              aria-label="Tìm địa điểm"
            />
          </div>

          {GROUP_ORDER.map((group) => {
            const sites = filtered.filter((s) => s.group === group)
            if (!sites.length) return null
            return (
              <section key={group} className="mt-4">
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {SKY_OBSERVING_SITE_GROUP_LABEL_VI[group]}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {sites.map((s) => {
                    const active = current.siteId === s.id
                    const night = siteNight.get(s.id)
                    const c = localClock(s.timeZone, now)
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => pickSite(s)}
                        aria-pressed={active}
                        className={`group rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-sky-400/50 bg-sky-500/[0.12] ring-1 ring-sky-400/30'
                            : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{s.nameVi}</p>
                            <p className="truncate text-[11px] text-slate-400">{s.regionVi}</p>
                          </div>
                          <span
                            className="flex shrink-0 items-center gap-1 text-[10px] tabular-nums text-slate-400"
                            title={night ? 'Ở đó đang là đêm' : 'Ở đó trời đang sáng'}
                          >
                            {night ? (
                              <Moon className="h-3 w-3 text-indigo-300" />
                            ) : (
                              <Sun className="h-3 w-3 text-amber-300" />
                            )}
                            {c.hhmm}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-400 group-hover:text-slate-300">
                          {s.blurbVi}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <BortleBadge bortle={s.bortle} compact />
                          {s.tagsVi.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-white/[0.06] px-1.5 py-px text-[10px] text-slate-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
          {!filtered.length ? (
            <p className="mt-6 text-center text-xs text-slate-500">
              Không tìm thấy “{query}”. Bạn có thể nhập tọa độ bất kỳ ở nút “Nhập tọa độ”.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
