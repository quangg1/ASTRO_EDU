'use client'

import { clsx } from 'clsx'
import { ChevronsLeft } from 'lucide-react'
import { FeaturedOrganisms } from '@/features/content3d/earth/ui/FeaturedOrganisms'
import { getIconicOrganismsForStage, getStageById } from '@/features/content3d/earth/public'
import { usePlanetNarrativeStore } from '@/features/content3d/narrative/stores/planetNarrativeStore'
import { formatGeologicLabelVi } from '@/features/content3d/narrative/lib/geologicTimeVi'
import { EarthBeatChangesSection } from '@/features/content3d/narrative/ui/EarthBeatChangesSection'
import {
  CONFIDENCE_VI,
  DetailShell,
  SectionTitle,
  StatRow,
  tempRange,
  VOL_VI,
  WATER_VI,
} from '@/features/content3d/narrative/ui/narrativeDetailShared'
import { StageGuideSections, StageSceneCard } from '@/features/content3d/narrative/ui/StageGuideSections'

const EARTH_ENTITY_ID = 'planet-earth'

export function NarrativeBeatDetailLeft({
  entityLabel,
  onCollapse,
}: {
  entityLabel: string
  /** Có thì hiện nút thu gọn trong header panel (overlay lo trạng thái thu gọn). */
  onCollapse?: () => void
}) {
  const beat = usePlanetNarrativeStore((s) => s.currentBeat)
  const entityId = usePlanetNarrativeStore((s) => s.entityId)
  const showInfoPanel = usePlanetNarrativeStore((s) => s.showInfoPanel)
  const prevBeat = usePlanetNarrativeStore((s) => (s.currentBeatIndex > 0 ? s.beats[s.currentBeatIndex - 1] ?? null : null))
  const isEarth = entityId === EARTH_ENTITY_ID
  const accent = beat.accentColor || '#ea580c'

  if (!showInfoPanel) return null

  const geoLabel = formatGeologicLabelVi(beat.environment)
  // Beat từ DB có thể chưa có nội dung mở rộng — lấy từ dữ liệu tĩnh theo id (Trái Đất).
  const guide = beat.panel.guideVi ?? (isEarth ? getStageById(beat.id)?.guide : undefined)
  const hasGuideOrganisms = (guide?.organisms?.length ?? 0) > 0
  const iconicCount = isEarth ? getIconicOrganismsForStage(beat.id).length : 0
  const featured =
    isEarth && iconicCount > 0 ? (
      hasGuideOrganisms ? (
        <details className="mt-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
          <summary className="cursor-pointer select-none text-[11.5px] text-ds-muted hover:text-slate-200">
            Thẻ sinh vật &amp; mô hình 3D ({iconicCount})
          </summary>
          <div className="mt-2">
            <FeaturedOrganisms stageId={beat.id} variant="compact" />
          </div>
        </details>
      ) : (
        <div className="mt-4 border-t border-ds-border pt-3">
          <FeaturedOrganisms stageId={beat.id} variant="compact" />
        </div>
      )
    ) : null

  return (
    <DetailShell accent={accent}>
      <div className="shrink-0 border-b border-ds-border px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: accent }}>
            Giai đoạn đang xem
          </p>
          {onCollapse ? (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Thu gọn panel giai đoạn"
              title="Thu gọn — nhìn quả cầu rõ hơn"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 text-ds-muted hover:bg-white/10 hover:text-white"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <div className="mt-2 flex items-start gap-3">
          <span className="text-3xl leading-none">{beat.icon}</span>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-ds-subtle">{entityLabel}</p>
            <h2 className="font-display text-[1.35rem] font-semibold leading-snug text-white">{beat.name}</h2>
            <p className="text-[13px] text-ds-muted">{beat.ageLabelVi}</p>
          </div>
        </div>
        <span
          className={clsx(
            'mt-2 inline-block rounded px-2 py-0.5 text-[11px]',
            beat.environment.confidence === 'consensus'
              ? 'bg-emerald-500/20 text-emerald-200'
              : beat.environment.confidence === 'model'
                ? 'bg-amber-500/20 text-amber-100'
                : 'bg-violet-500/20 text-violet-100',
          )}
        >
          {CONFIDENCE_VI[beat.environment.confidence]}
        </span>
      </div>

      <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain px-4 py-3 [scrollbar-gutter:stable]">
        {isEarth ? (
          <>
            <p className="text-[14.5px] leading-[1.7] text-slate-200">{beat.panel.descriptionVi}</p>
            <StageSceneCard scene={guide?.scene} accent={accent} />
            <div className="mt-4">
              <EarthBeatChangesSection beat={beat} prevBeat={prevBeat} accent={accent} />
            </div>
          </>
        ) : null}

        <SectionTitle accent={accent}>Điều kiện bề mặt</SectionTitle>
        <StatRow label="Nhiệt độ bề mặt" value={tempRange(beat)} accent={accent} />
        <StatRow label="Nước lỏng" value={WATER_VI[beat.environment.liquidWater]} accent={accent} />
        <StatRow label="Hoạt động núi lửa" value={VOL_VI[beat.environment.volcanism]} accent={accent} />
        {beat.environment.dustActivity != null ? (
          <StatRow label="Bão bụi" value={`Mức ${beat.environment.dustActivity}/3`} accent={accent} />
        ) : null}
        {beat.environment.dayLengthHours != null ? (
          <StatRow
            label="Một ngày"
            value={`${beat.environment.dayLengthHours.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`}
            accent={accent}
          />
        ) : null}

        {geoLabel ? (
          <>
            <SectionTitle accent={accent}>Phân vị địa chất</SectionTitle>
            <p className="text-[13px] leading-snug text-ds-muted">{geoLabel}</p>
          </>
        ) : null}

        {!isEarth ? (
          <>
            <SectionTitle accent={accent}>Tóm tắt giai đoạn</SectionTitle>
            <p className="text-[14px] leading-relaxed text-ds-muted">{beat.panel.descriptionVi}</p>
          </>
        ) : null}
        {beat.panel.compareNoteVi ? (
          <p className="mt-2 text-[12.5px] italic leading-snug text-ds-subtle">{beat.panel.compareNoteVi}</p>
        ) : null}

        {isEarth ? (
          <StageGuideSections guide={guide} accent={accent} organismsExtra={featured} />
        ) : guide ? (
          <>
            <StageSceneCard scene={guide.scene} accent={accent} />
            <StageGuideSections guide={guide} accent={accent} />
          </>
        ) : null}
      </div>
    </DetailShell>
  )
}
