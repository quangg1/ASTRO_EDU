'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { DeepSkyPhoto } from './DeepSkyPhoto'
import {
  SkyHudSheet,
  computeSunSkyState,
  equatorialToHorizontal,
  foldVi,
  isFeaturedConstellation,
  isDeepSkyShowpiece,
  skyTargetDisplayNames,
  type SkyEphemerisBody,
  type SkyExploreTarget,
  type SkyObserver,
} from '@/features/explore/public'

type Filter = 'visible' | 'featured' | 'zodiac' | 'all'

type Props = {
  open: boolean
  onClose: () => void
  constellationTargets: SkyExploreTarget[]
  bodyTargets: SkyExploreTarget[]
  /** 110 vật thể Messier. */
  deepSkyTargets?: SkyExploreTarget[]
  activeId: string
  observer: SkyObserver
  ephemerisBodies: SkyEphemerisBody[]
  onSelect: (id: string) => void
  /** Chòm sao chưa tải (catalog HIP / CDN). */
  loadingConstellations?: boolean
  /** Đã thử lại mà vẫn không tải được — hiện nút thử lại thay vì "Đang tải…" vô hạn. */
  constellationsFailed?: boolean
  onRetryConstellations?: () => void
}

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'visible', label: 'Đang thấy' },
  { id: 'featured', label: 'Nổi tiếng' },
  { id: 'zodiac', label: 'Hoàng đạo' },
  { id: 'all', label: 'Tất cả' },
]

function altitudeOf(raDeg: number, decDeg: number, observer: SkyObserver): number {
  return equatorialToHorizontal(raDeg, decDeg, observer).altDeg
}

function AltBadge({ alt }: { alt: number }) {
  if (alt <= 0) return <span className="text-[10px] text-slate-600">dưới chân trời</span>
  return (
    <span className={`text-[10px] tabular-nums ${alt < 15 ? 'text-amber-300/80' : 'text-emerald-300/90'}`}>
      cao {Math.round(alt)}°
    </span>
  )
}

/** Danh mục chòm sao & hành tinh — tìm kiếm, lọc “đang thấy”, sắp theo độ cao. */
export function ExploreSkyCatalogSheet({
  open,
  onClose,
  constellationTargets,
  bodyTargets,
  deepSkyTargets = [],
  activeId,
  observer,
  ephemerisBodies,
  onSelect,
  loadingConstellations,
  constellationsFailed,
  onRetryConstellations,
}: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('featured')
  const minuteKey = Math.floor(observer.at.getTime() / 60_000)

  const rows = useMemo(() => {
    if (!open) return []
    return constellationTargets.map((t) => ({
      t,
      names: skyTargetDisplayNames(t),
      alt: altitudeOf(t.raDeg, t.decDeg, observer),
      featured: isFeaturedConstellation(t.id),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, constellationTargets, minuteKey, observer.latDeg, observer.lonDeg])

  const bodies = useMemo(() => {
    if (!open) return []
    return bodyTargets.map((t) => {
      const eph = ephemerisBodies.find((b) => b.id === t.id)
      return {
        t,
        names: skyTargetDisplayNames(t),
        alt: altitudeOf(eph?.raDeg ?? t.raDeg, eph?.decDeg ?? t.decDeg, observer),
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bodyTargets, ephemerisBodies, minuteKey, observer.latDeg, observer.lonDeg])

  const [allDeepSky, setAllDeepSky] = useState(false)
  const deepSky = useMemo(() => {
    if (!open) return []
    return deepSkyTargets.map((t) => ({
      t,
      names: skyTargetDisplayNames(t),
      alt: altitudeOf(t.raDeg, t.decDeg, observer),
      showpiece: isDeepSkyShowpiece(t),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deepSkyTargets, minuteKey, observer.latDeg, observer.lonDeg])

  const night = computeSunSkyState(observer).altDeg < -6
  const q = foldVi(query.trim())

  const list = useMemo(() => {
    let out = rows
    if (q) out = out.filter((r) => r.names.search.includes(q))
    else if (filter === 'visible') out = out.filter((r) => r.alt > 10)
    else if (filter === 'featured') out = out.filter((r) => r.featured)
    else if (filter === 'zodiac') out = out.filter((r) => r.t.zodiac)
    return [...out].sort((a, b) => {
      const av = a.alt > 0 ? 1 : 0
      const bv = b.alt > 0 ? 1 : 0
      if (av !== bv) return bv - av
      if (filter === 'visible' || filter === 'featured') return b.alt - a.alt
      return a.names.primary.localeCompare(b.names.primary, 'vi')
    })
  }, [rows, q, filter])

  const bodyList = q ? bodies.filter((b) => b.names.search.includes(q)) : bodies
  const deepSkyList = useMemo(() => {
    const qm = q.replace(/\s+/g, '')
    const out = q
      ? deepSky.filter((d) => d.names.search.includes(q) || d.t.id === `dso-${qm}`)
      : allDeepSky
        ? deepSky
        : deepSky.filter((d) => d.showpiece)
    // Đang ở trên trời trước, rồi sáng trước.
    return [...out].sort((a, b) => {
      const av = a.alt > 10 ? 1 : 0
      const bv = b.alt > 10 ? 1 : 0
      if (av !== bv) return bv - av
      return (a.t.mag ?? 99) - (b.t.mag ?? 99)
    })
  }, [deepSky, q, allDeepSky])

  return (
    <SkyHudSheet
      open={open}
      onClose={onClose}
      subtitle="Danh mục"
      title="Chòm sao, hành tinh & thiên hà"
      maxHeightClass="max-h-[min(52vh,440px)]"
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm: Lạp Hộ, sao Hỏa, Tiên Nữ, M42…"
            aria-label="Tìm chòm sao hoặc hành tinh"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-8 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400/40"
          />
        </div>

        {bodyList.length ? (
          <section>
            <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Hệ Mặt Trời
            </p>
            <div className="flex flex-wrap gap-1.5">
              {bodyList.map(({ t, names, alt }) => {
                const active = t.id === activeId
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelect(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition ${
                      active
                        ? 'bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/35'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${alt > 0 ? 'bg-emerald-400' : 'bg-slate-600'}`}
                      aria-hidden
                    />
                    {names.primary}
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        <section>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Chòm sao</p>
            {!q ? (
              <div className="flex gap-1" role="tablist" aria-label="Lọc chòm sao">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.id}
                    onClick={() => setFilter(f.id)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                      filter === f.id
                        ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {filter === 'visible' && !night && !q ? (
            <p className="mb-2 rounded-lg bg-amber-500/[0.08] px-2.5 py-1.5 text-[11px] text-amber-100/80">
              Trời đang sáng nên mắt thường chưa thấy sao — danh sách cho biết chòm nào đang ở trên đường chân
              trời.
            </p>
          ) : null}

          {constellationsFailed && !rows.length ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2.5 text-xs text-amber-100/90">
              <span>Không tải được dữ liệu 88 chòm sao (mạng chập chờn?).</span>
              {onRetryConstellations ? (
                <button
                  type="button"
                  onClick={onRetryConstellations}
                  className="shrink-0 rounded-full border border-amber-200/30 px-3 py-1 font-medium text-amber-50 hover:bg-amber-200/10"
                >
                  Thử lại
                </button>
              ) : null}
            </div>
          ) : loadingConstellations && !rows.length ? (
            <p className="px-1 py-3 text-xs text-slate-500">Đang tải 88 chòm sao…</p>
          ) : list.length ? (
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {list.map(({ t, names, alt }) => {
                const active = t.id === activeId
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(t.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                        active
                          ? 'bg-sky-500/20 ring-1 ring-sky-400/40'
                          : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-slate-100">
                          {names.primary}
                        </span>
                        {names.secondary ? (
                          <span className="block truncate text-[10px] text-slate-500">{names.secondary}</span>
                        ) : null}
                      </span>
                      <AltBadge alt={alt} />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-1 py-3 text-xs text-slate-500">
              {q
                ? `Không có chòm sao nào khớp “${query}”.`
                : filter === 'visible'
                  ? 'Không có chòm sao nào cao trên 10° lúc này.'
                  : 'Không có chòm sao trong mục này.'}
            </p>
          )}
        </section>

        {deepSkyList.length ? (
          <section>
            <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-300/80">
                Thiên hà, tinh vân & cụm sao (Messier)
              </p>
              {!q ? (
                <button
                  type="button"
                  onClick={() => setAllDeepSky((v) => !v)}
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-200"
                >
                  {allDeepSky ? 'Chỉ vật nổi bật' : `Xem cả ${deepSky.length}`}
                </button>
              ) : null}
            </div>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {deepSkyList.map(({ t, names, alt }) => {
                const active = t.id === activeId
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(t.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                        active ? 'bg-violet-500/20 ring-1 ring-violet-400/40' : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <DeepSkyPhoto target={t} className="h-8 w-8" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-slate-100">{names.primary}</span>
                        <span className="block truncate text-[10px] text-slate-500">
                          M{t.deepSky?.messier} · {t.deepSky?.typeVi} · cấp {t.mag?.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}
                        </span>
                      </span>
                      <AltBadge alt={alt} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </SkyHudSheet>
  )
}
