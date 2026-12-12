'use client'

import { clsx } from 'clsx'
import { MoveRight, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  FOSSIL_GROUPS,
  FOSSIL_GROUP_ORDER,
  fossilDriftKm,
  fossilGroupOf,
  fossilHighlightsForTime,
  isMeaningfulPaleoRegion,
  useFossilHighlightStore,
  useSceneCommandStore,
  type FossilGroupId,
  type FossilHighlight,
} from '@/features/content3d/earth/public'
import { getStaticAssetUrl } from '@/lib/apiConfig'
import type { Fossil } from '@/features/content3d/earth/lib/earthHistoryTypes'
import { DetailShell, SectionTitle } from '@/features/content3d/narrative/ui/narrativeDetailShared'
import { usePlanetNarrativeStore } from '@/features/content3d/narrative/stores/planetNarrativeStore'

function fossilCoords(f: Fossil): { lat: number; lng: number } | null {
  const lat = f.paleolat ?? f.lat
  const lng = f.paleolng ?? f.lng
  if (lat == null || lng == null) return null
  return { lat, lng }
}

export function NarrativeEarthFossilPanel() {
  const beat = usePlanetNarrativeStore((s) => s.currentBeat)
  const accent = beat.accentColor || '#4ea1ff'
  const [query, setQuery] = useState('')
  const activeGroup = useFossilHighlightStore((s) => s.group)
  const setActiveGroup = useFossilHighlightStore((s) => s.setGroup)
  const selectedHighlightId = useFossilHighlightStore((s) => s.selectedId)
  const selectHighlight = useFossilHighlightStore((s) => s.select)
  const compare = useFossilHighlightStore((s) => s.compare)
  const setCompare = useFossilHighlightStore((s) => s.setCompare)
  const stageTimeMa = beat.timeMa
  const highlights = useMemo(() => fossilHighlightsForTime(stageTimeMa), [stageTimeMa])
  const selectedHighlight = highlights.find((h) => h.id === selectedHighlightId) ?? null
  // Đổi giai đoạn → đóng thẻ hóa thạch nổi bật của giai đoạn cũ.
  useEffect(() => {
    selectHighlight(null)
  }, [stageTimeMa, selectHighlight])

  const {
    fossils,
    fossilStats,
    fossilsLoading,
    showFossils,
    toggleFossils,
    setFlyToTarget,
    setEarthRotationPaused,
    setFocusedFossil,
    setFossilDetailOpen,
    focusedFossil,
    exitFossilFocus,
  } = useSceneCommandStore()

  // Bỏ mẫu chưa xác định ngành; gộp ~70 ngành thành vài nhóm dễ hiểu.
  const known = useMemo(() => fossils.filter((f) => fossilGroupOf(f.phylum, f.class) !== 'unknown'), [fossils])
  const groups = useMemo(() => {
    const counts = new Map<FossilGroupId, number>()
    for (const f of known) {
      const g = fossilGroupOf(f.phylum, f.class)
      counts.set(g, (counts.get(g) ?? 0) + 1)
    }
    return FOSSIL_GROUP_ORDER.filter((g) => counts.has(g)).map((g) => [g, counts.get(g)!] as const)
  }, [known])

  const filtered = useMemo(() => {
    let list = known
    if (activeGroup) list = list.filter((f) => fossilGroupOf(f.phylum, f.class) === activeGroup)
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((f) => {
      const hay = [f.name, f.phylum, f.genus, f.family, f.paleoRegionName, f.environment]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [known, activeGroup, query])

  // Cuộn tới đâu tải thêm tới đó (trước đây dừng cứng ở 24 mẫu).
  const PAGE = 40
  const [limit, setLimit] = useState(PAGE)
  useEffect(() => setLimit(PAGE), [activeGroup, query, fossils])
  const preview = filtered.slice(0, limit)
  const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (limit < filtered.length && el.scrollTop + el.clientHeight > el.scrollHeight - 240) {
      setLimit((l) => Math.min(filtered.length, l + PAGE))
    }
  }

  const flyToFossil = (f: Fossil) => {
    const coords = fossilCoords(f)
    if (!coords) return
    setFocusedFossil(f)
    setFossilDetailOpen(true)
    setFlyToTarget({ lat: coords.lat, lng: coords.lng, mode: 'single', fossil: f })
    setEarthRotationPaused(true)
  }

  const flyToHighlight = (h: FossilHighlight) => {
    if (selectedHighlightId === h.id) {
      selectHighlight(null)
      exitFossilFocus()
      return
    }
    selectHighlight(h.id)
    // Khoảng cách "toàn vùng" (như khi xem một nhóm) — thấy cả ghim lẫn lục địa xung quanh.
    setFlyToTarget({ lat: h.paleolat, lng: h.paleolng, mode: 'phylum', phylumFossils: [] })
    setEarthRotationPaused(true)
  }

  /** Bật đường dịch chuyển → lùi camera về giữa cung để thấy trọn quãng đường. */
  const toggleCompare = (h: FossilHighlight) => {
    const next = !compare
    setCompare(next)
    if (!next) return
    const toVec = (lat: number, lng: number) => {
      const la = (lat * Math.PI) / 180
      const lo = (lng * Math.PI) / 180
      return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]
    }
    const a = toVec(h.paleolat, h.paleolng)
    const b = toVec(h.lat, h.lng)
    const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
    const len = Math.hypot(m[0], m[1], m[2]) || 1
    const lat = (Math.asin(m[2] / len) * 180) / Math.PI
    const lng = (Math.atan2(m[1], m[0]) * 180) / Math.PI
    setFlyToTarget({ lat, lng, mode: 'phylum', phylumFossils: [] })
    setEarthRotationPaused(true)
  }

  const flyToGroup = (group: FossilGroupId) => {
    if (activeGroup === group) {
      setActiveGroup(null)
      exitFossilFocus()
      return
    }
    setActiveGroup(group)
    const ofPhylum = known.filter((f) => fossilGroupOf(f.phylum, f.class) === group)
    let sumLat = 0
    let sumLng = 0
    let n = 0
    ofPhylum.forEach((f) => {
      const c = fossilCoords(f)
      if (!c) return
      sumLat += c.lat
      sumLng += c.lng
      n++
    })
    if (n > 0) {
      setFlyToTarget({
        lat: sumLat / n,
        lng: sumLng / n,
        mode: 'phylum',
        phylumFossils: ofPhylum,
      })
      setEarthRotationPaused(true)
    }
  }

  return (
    <DetailShell accent={accent} className="min-h-[12rem] flex-1">
      <div className="shrink-0 border-b border-ds-border px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em]" style={{ color: accent }}>
              Hóa thạch · tra cứu
            </p>
            <p className="mt-0.5 text-[11px] text-ds-muted">{beat.ageLabelVi}</p>
          </div>
          <button
            type="button"
            onClick={toggleFossils}
            className={clsx(
              'rounded-lg border px-2 py-1 text-[10px] uppercase tracking-wider transition',
              showFossils
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                : 'border-ds-border text-ds-muted hover:bg-white/5',
            )}
          >
            {showFossils ? 'Ẩn trên globe' : 'Hiện trên globe'}
          </button>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ds-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên, ngành, vùng…"
            className="w-full rounded-lg border border-white/20 bg-white/10 py-2 pl-8 pr-3 text-[12px] text-white placeholder:text-gray-500 focus:border-cyan-400/50 focus:outline-none focus:ring-1 focus:ring-cyan-400/40"
            aria-label="Tìm kiếm hóa thạch"
          />
        </div>
      </div>

      {focusedFossil || activeGroup ? (
        <div className="flex shrink-0 items-center gap-2 border-b border-ds-border bg-emerald-500/[0.07] px-4 py-2">
          <p className="min-w-0 flex-1 truncate text-[11.5px] text-slate-200">
            Đang xem{' '}
            <em className="font-medium text-emerald-200">
              {focusedFossil?.name ?? (activeGroup ? FOSSIL_GROUPS[activeGroup].nameVi : '')}
            </em>
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveGroup(null)
              exitFossilFocus()
            }}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2 py-1 text-[11px] text-slate-100 transition hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Thoát
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" onScroll={onListScroll}>
        {highlights.length ? (
          <section className="mb-4">
            <SectionTitle accent={accent}>Hóa thạch nổi bật</SectionTitle>
            {selectedHighlight ? (
              <HighlightCard
                h={selectedHighlight}
                compare={compare}
                onCompare={() => toggleCompare(selectedHighlight)}
                onClose={() => {
                  selectHighlight(null)
                  exitFossilFocus()
                }}
              />
            ) : null}
            <div className="grid grid-cols-2 gap-1.5">
              {highlights.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => flyToHighlight(h)}
                  className={clsx(
                    'flex items-center gap-2 rounded-lg border p-1.5 text-left transition',
                    selectedHighlightId === h.id
                      ? 'border-amber-300/60 bg-amber-400/10'
                      : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={getStaticAssetUrl(h.image.path)} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-md bg-black object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-medium text-slate-100">{h.nameVi.split(' — ')[0]}</span>
                    <span className="block truncate text-[10px] text-ds-subtle">{h.siteVi.split(',')[0]}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {fossilsLoading ? (
          <p className="text-[11px] text-ds-subtle">Đang tải hóa thạch thời kỳ…</p>
        ) : !fossilStats || fossilStats.total <= 0 ? (
          <FossilEmptyState timeMa={beat.timeMa} />
        ) : (
          <>
            <div className="mb-3 flex items-center gap-2 text-[11px] text-ds-muted">
              <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
              <span>
                <strong className="text-slate-100">{fossilStats.total.toLocaleString('vi-VN')}</strong> mẫu trong cơ sở dữ liệu ·{' '}
                <strong className="text-slate-100">{groups.length}</strong> nhóm sinh vật
              </span>
            </div>

            {groups.length > 0 ? (
              <>
                <SectionTitle accent={accent}>Lọc theo nhóm</SectionTitle>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {groups.map(([group, count]) => {
                    const info = FOSSIL_GROUPS[group]
                    const active = activeGroup === group
                    return (
                      <button
                        key={group}
                        type="button"
                        onClick={() => flyToGroup(group)}
                        className={clsx(
                          'rounded-lg border px-2 py-1 text-[10.5px] transition',
                          active ? 'bg-white/10 text-white' : 'border-ds-border text-ds-muted hover:bg-white/5',
                        )}
                        style={active ? { borderColor: info.color, boxShadow: `inset 0 0 0 1px ${info.color}55` } : undefined}
                        title={info.nameVi}
                      >
                        <span className="mr-1" aria-hidden>
                          {info.icon}
                        </span>
                        {info.shortVi} · {count}
                      </button>
                    )
                  })}
                </div>
              </>
            ) : null}

            <SectionTitle accent={accent}>Danh sách</SectionTitle>
            <ul className="space-y-1.5">
              {preview.map((f) => {
                const coords = fossilCoords(f)
                return (
                  <li key={f._id}>
                    <button
                      type="button"
                      disabled={!coords}
                      onClick={() => flyToFossil(f)}
                      className={clsx(
                        'w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-left transition',
                        coords ? 'hover:border-white/20 hover:bg-white/[0.06]' : 'opacity-45 cursor-not-allowed',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12px] font-medium italic text-slate-100">{f.name}</span>
                        {f.maxMa != null ? (
                          <span className="shrink-0 text-[10px] tabular-nums text-ds-subtle">
                            {f.maxMa.toFixed(1)} Ma
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[10px] text-ds-subtle">
                        {FOSSIL_GROUPS[fossilGroupOf(f.phylum, f.class)].icon}{' '}
                        {FOSSIL_GROUPS[fossilGroupOf(f.phylum, f.class)].shortVi}
                        {isMeaningfulPaleoRegion(f.paleoRegionName) ? ` · ${f.paleoRegionName}` : ''}
                      </p>
                    </button>
                  </li>
                )
              })}
            </ul>
            {filtered.length > preview.length ? (
              <button
                type="button"
                onClick={() => setLimit((l) => Math.min(filtered.length, l + PAGE))}
                className="mt-2 w-full rounded-lg border border-white/10 py-1.5 text-[11px] text-ds-muted transition hover:bg-white/5"
              >
                Xem thêm · còn {(filtered.length - preview.length).toLocaleString('vi-VN')} mẫu
              </button>
            ) : filtered.length > PAGE ? (
              <p className="mt-2 text-center text-[10px] text-ds-subtle">Đã hiện hết {filtered.length.toLocaleString('vi-VN')} mẫu</p>
            ) : null}
          </>
        )}
      </div>
    </DetailShell>
  )
}

/** Vì sao không có chấm hóa thạch — giải thích theo thời kỳ thay vì chỉ báo “trống”. */
function FossilEmptyState({ timeMa }: { timeMa: number }) {
  const text =
    timeMa > 3600
      ? 'Giai đoạn này chưa có sự sống được biết đến — và gần như không còn đá nguyên vẹn: vỏ Trái Đất cổ đã bị nóng chảy, va chạm và kiến tạo xóa gần hết.'
      : timeMa > 600
        ? 'Sự sống thời kỳ này chủ yếu là vi sinh vật thân mềm, hiếm khi hóa thạch. Dấu vết còn lại là stromatolite (đá nhiều lớp do thảm vi khuẩn tạo nên) và tín hiệu hóa học trong đá — cơ sở dữ liệu PBDB ở đây chủ yếu lưu động vật và thực vật từ kỷ Cambri trở đi.'
        : 'Chưa tải được mẫu hóa thạch cho khoảng thời gian này (dữ liệu PBDB cần kết nối máy chủ). Thử lại sau hoặc chọn giai đoạn khác.'
  return <p className="text-[11px] leading-relaxed text-ds-subtle">{text}</p>
}

function latLabel(lat: number): string {
  const v = Math.abs(lat).toLocaleString('vi-VN', { maximumFractionDigits: 0 })
  return Math.abs(lat) < 1 ? 'ngay xích đạo' : `${v}° ${lat >= 0 ? 'Bắc' : 'Nam'}`
}

function maLabel(ma: number): string {
  if (ma < 1) return `${Math.round(ma * 1000).toLocaleString('vi-VN')} nghìn`
  return ma.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu'
}

/** Thẻ một hóa thạch nổi bật: ảnh (có ghi công), vì sao quan trọng, và "Lúc đó ↔ Hôm nay". */
function HighlightCard({
  h,
  compare,
  onCompare,
  onClose,
}: {
  h: FossilHighlight
  compare: boolean
  onCompare: () => void
  onClose: () => void
}) {
  const group = FOSSIL_GROUPS[h.group]
  const drift = Math.round(fossilDriftKm(h) / 100) * 100
  const moved = drift >= 300
  return (
    <article className="mb-2 overflow-hidden rounded-xl border border-amber-300/30 bg-amber-400/[0.05]">
      <figure className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={getStaticAssetUrl(h.image.path)} alt={h.nameVi} className="h-36 w-full bg-black object-cover" />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80"
          aria-label="Đóng"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <figcaption className="truncate px-2.5 pt-1 text-[9.5px] text-ds-subtle">
          Ảnh:{' '}
          <a href={h.image.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-slate-300">
            {h.image.credit}
          </a>{' '}
          · {h.image.license}
          {h.image.noteVi ? ` · ${h.image.noteVi}` : ''}
        </figcaption>
      </figure>
      <div className="px-2.5 pb-2.5 pt-1.5">
        <p className="text-[13px] font-semibold text-white">{h.nameVi}</p>
        <p className="text-[10.5px] text-ds-subtle">
          <em>{h.latin}</em> · {group.icon} {group.shortVi}
        </p>
        <p className="mt-1 text-[11px] text-slate-300">
          {h.siteVi} · khoảng {maLabel(h.maxMa)}–{maLabel(h.minMa)} năm trước
        </p>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-200">{h.whyVi}</p>
        {moved ? (
          <div className="mt-2 rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-[11px] leading-relaxed text-slate-300">
            <p className="flex flex-wrap items-center gap-1">
              Lúc sống: <strong className="text-amber-100">{latLabel(h.paleolat)}</strong>
              <MoveRight className="h-3 w-3 text-amber-200" aria-hidden />
              Hôm nay: <strong className="text-amber-100">{latLabel(h.lat)}</strong>
            </p>
            <p className="mt-0.5">
              Trôi dạt lục địa đã đưa nơi này đi khoảng <strong className="text-white">{drift.toLocaleString('vi-VN')} km</strong>.
            </p>
            <button
              type="button"
              onClick={onCompare}
              className={clsx(
                'mt-1.5 w-full rounded-md px-2 py-1 text-[11px] font-semibold transition',
                compare ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-amber-100 hover:bg-white/15',
              )}
            >
              {compare ? 'Ẩn đường dịch chuyển' : 'Xem đường dịch chuyển trên quả cầu'}
            </button>
            <p className="mt-1 text-[9.5px] text-ds-subtle">Vị trí cổ theo mô hình kiến tạo của Paleobiology Database.</p>
          </div>
        ) : null}
      </div>
    </article>
  )
}
