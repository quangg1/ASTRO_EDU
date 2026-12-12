'use client'

import { useEffect } from 'react'
import { useSceneCommandStore } from '@/features/content3d/earth/stores/sceneCommandStore'
import { getPhylumColor, getPhylumInfo, phylumNameVi } from '@/features/content3d/earth/lib/fossilPhyla'
import { isMeaningfulPaleoRegion } from '@/features/content3d/earth/lib/fossilGroups'
import { fossilEnvironmentVi } from '@/features/content3d/earth/lib/fossilLabelsVi'
import { geoUnitNameViFromEn } from '@/features/content3d/earth/lib/geologicTimeScale'
import type { Fossil } from '@/types'

function Row({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className="grid grid-cols-[minmax(0,5.5rem)_1fr] gap-x-2 gap-y-0.5 text-[11px] leading-snug sm:grid-cols-[6.5rem_1fr]">
      <span className="text-ds-subtle">{label}</span>
      <span className="min-w-0 break-words text-slate-100">{String(value)}</span>
    </div>
  )
}

function formatLatLngVi(lat: number, lng: number): string {
  const fmt = (n: number) => Math.abs(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
  return `${fmt(lat)}° ${lat >= 0 ? 'Bắc' : 'Nam'} · ${fmt(lng)}° ${lng >= 0 ? 'Đông' : 'Tây'}`
}

function formatMaRangeVi(minMa: number | undefined, maxMa: number | undefined): string | undefined {
  if (minMa == null || maxMa == null || !Number.isFinite(minMa) || !Number.isFinite(maxMa)) return undefined
  const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
  if (Math.abs(maxMa - minMa) < 0.05) return `~${fmt(maxMa)} triệu năm trước`
  return `${fmt(maxMa)} – ${fmt(minMa)} triệu năm trước`
}

function fossilDetailRows(f: Fossil) {
  const hasPaleo = f.paleolat != null && f.paleolng != null
  const paleoCoords = hasPaleo ? formatLatLngVi(Number(f.paleolat), Number(f.paleolng)) : undefined
  const presentCoords = f.lat != null && f.lng != null ? formatLatLngVi(Number(f.lat), Number(f.lng)) : undefined
  const periodEra =
    [geoUnitNameViFromEn(f.period), geoUnitNameViFromEn(f.era)].filter(Boolean).join(' · ') || undefined

  return (
    <>
      <Row label="Lớp" value={f.class} />
      <Row label="Bộ" value={f.order} />
      <Row label="Họ" value={f.family} />
      <Row label="Chi" value={f.genus} />
      <Row label="Kỷ · Đại" value={periodEra} />
      <Row label="Tuổi" value={formatMaRangeVi(f.minMa, f.maxMa)} />
      <Row label="Môi trường sống" value={fossilEnvironmentVi(f.environment)} />
      <Row label="Vị trí lúc sinh vật sống" value={paleoCoords} />
      <Row label="Nơi tìm thấy (ngày nay)" value={presentCoords} />
      {/* "Mang 307" chỉ là mã mảng kiến tạo sinh tự động — không hiện cho người học. */}
      <Row label="Vùng cổ địa lý" value={isMeaningfulPaleoRegion(f.paleoRegionName) ? f.paleoRegionName : undefined} />
    </>
  )
}

/**
 * Chi tiết hóa thạch neo trong cột phải Earth History — tránh chồng FAB / panel dưới.
 * Hiện khi có hóa thạch đang chọn và `fossilDetailOpen` (nhấn chấm hoặc nhãn tên trên globe).
 */
export function FossilDetailDock() {
  const focusedFossil = useSceneCommandStore((s) => s.focusedFossil)
  const fossilDetailOpen = useSceneCommandStore((s) => s.fossilDetailOpen)
  const setFossilDetailOpen = useSceneCommandStore((s) => s.setFossilDetailOpen)
  const clearAllGlobeFossilUi = useSceneCommandStore((s) => s.clearAllGlobeFossilUi)
  const phylumMetadata = useSceneCommandStore((s) => s.phylumMetadata)

  useEffect(() => {
    if (!fossilDetailOpen || !focusedFossil) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setFossilDetailOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fossilDetailOpen, focusedFossil, setFossilDetailOpen])

  if (!fossilDetailOpen || !focusedFossil) return null

  const f = focusedFossil
  const phylumInfo = f.phylum ? getPhylumInfo(f.phylum, phylumMetadata) : null
  const phylumColor = f.phylum ? getPhylumColor(f.phylum, phylumMetadata) : '#9ca3af'

  return (
    <section
      className="flex max-h-[min(42vh,320px)] min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-ds-card border border-cyan-500/30 bg-ds-surface/95 shadow-lg backdrop-blur-md"
      role="region"
      aria-label="Chi tiết hóa thạch"
    >
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-ds-border px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] uppercase tracking-[0.16em] text-ds-subtle">Hóa thạch · PBDB</p>
          <h3 className="text-xs font-semibold italic leading-snug text-ds-text">{f.name}</h3>
          {f.phylum ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-200">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: phylumColor }} aria-hidden />
              {phylumNameVi(f.phylum, phylumMetadata)}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setFossilDetailOpen(false)}
          className="shrink-0 rounded-lg border border-ds-border px-2 py-1 text-[10px] text-ds-muted hover:bg-white/10"
          aria-label="Thu gọn chi tiết (giữ chọn trên globe)"
        >
          Thu gọn
        </button>
      </div>

      <div className="min-h-0 flex-1 touch-pan-y space-y-1.5 overflow-y-auto overscroll-y-contain px-3 py-2 [scrollbar-gutter:stable]">
        {phylumInfo?.description ? (
          <p className="mb-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1.5 text-[11px] leading-snug text-ds-muted">
            {phylumInfo.description}
          </p>
        ) : null}
        {fossilDetailRows(f)}
        <p className="pt-1 text-[9px] leading-snug text-ds-subtle">
          Dữ liệu: Paleobiology Database. “Vị trí lúc sinh vật sống” là tọa độ cổ địa lý đã tính lại theo chuyển động mảng.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-ds-border px-3 py-2">
        <button
          type="button"
          onClick={() => clearAllGlobeFossilUi()}
          className="rounded-lg border border-rose-400/35 bg-rose-950/25 px-2.5 py-1.5 text-[10px] text-rose-100 hover:bg-rose-950/40"
        >
          Bỏ chọn trên globe
        </button>
        <p className="text-[9px] text-ds-subtle">Esc · thu gọn</p>
      </div>
    </section>
  )
}

/** Giữ alias nếu còn import cũ. */
export const FossilDetailOverlay = FossilDetailDock
