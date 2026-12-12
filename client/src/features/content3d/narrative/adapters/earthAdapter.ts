import type { EarthStage, MajorEvent } from '@/features/content3d/earth/lib/earthHistoryTypes'
import { telemetryForEarthStage } from '@/features/content3d/earth/lib/earthStageTelemetry'
import { GEO_PERIODS } from '@/features/content3d/earth/lib/geologicTimeScale'
import { narrativeVisualForBeatId } from '@/features/content3d/narrative/lib/defaultVisual'
import { geologicPeriodVi } from '@/features/content3d/narrative/lib/geologicTimeVi'
import type {
  NarrativeBeat,
  NarrativeBeatEnvironment,
  NarrativeBeatPanel,
  NarrativeBeatVisual,
  NarrativeMajorEvent,
  PlanetNarrativeBundle,
} from '@/features/content3d/narrative/types'

export function earthStageToBeat(stage: EarthStage, order: number): NarrativeBeat {
  const tel = telemetryForEarthStage(stage.id)

  const visual: NarrativeBeatVisual = {
    globeTint: stage.earthColor,
    atmosphereColor: stage.atmosphereColor ?? '#22d3ee',
    atmosphereThickness: tel.atmosphereThickness,
    waterCoverage: tel.waterCoverage,
    dustOpacity: tel.dustOpacity,
    volcanicGlow: tel.volcanicGlow,
    textureUrl: stage.textureUrl,
  }

  const env: NarrativeBeatEnvironment = {
    confidence: tel.confidence,
    liquidWater: tel.liquidWater,
    volcanism: tel.volcanism,
    surfaceTempMinC: tel.surfaceTempMinC,
    surfaceTempMaxC: tel.surfaceTempMaxC,
    surfacePressureRepresentativePa: tel.surfacePressureRepresentativePa,
    surfacePressureBasis: tel.surfacePressureBasis,
    o2Percent: stage.o2,
    co2Ppm: stage.co2,
    dayLengthHours: tel.dayLengthHours,
    eon: stage.eon,
    era: stage.era,
    period: stage.period,
    epoch: stage.epoch ?? null,
  }

  const panel: NarrativeBeatPanel = {
    descriptionVi: stage.description,
    compareNoteVi: tel.compareNoteVi,
    environmentNoteVi: tel.environmentNoteVi,
    pressureCitationVi: '',
    surfaceTempNoteVi: '',
    ...(stage.guide ? { guideVi: stage.guide } : {}),
  }

  return {
    id: stage.id,
    order,
    name: stage.name,
    nameEn: stage.name,
    ageLabelVi: stage.timeDisplay,
    icon: stage.icon,
    accentColor: stage.atmosphereColor ?? stage.earthColor,
    timeMa: stage.time,
    timeMaEnd: stage.minMa,
    panel,
    visual,
    environment: env,
    flags: {
      hasDebris: stage.hasDebris,
      hasMeteorites: stage.hasMeteorites,
      hasMoon: stage.hasMoon,
      isExtinction: stage.isExtinction,
    },
    majorEvents: (stage.majorEvents ?? []).map((e) => ({
      title: e.name,
      summary: e.description ?? '',
      type: e.type,
    })),
    resources: stage.resources,
  }
}

/**
 * Cửa sổ truy vấn hóa thạch: beat chỉ lưu tuổi đại diện (timeMa) + tuổi kết thúc (timeMaEnd).
 * Nếu beat kết thúc đúng ranh giới một kỷ ICS, mở rộng phía già về đầu kỷ — ví dụ beat Ordovic
 * (450 → 443,8 Ma) truy vấn cả kỷ 485,4 → 443,8 Ma như timeline tĩnh trước đây.
 */
function fossilWindowMaxMa(beat: NarrativeBeat): number {
  const end = beat.timeMaEnd
  const periodVi = geologicPeriodVi(beat.environment.period)
  if (end == null || !periodVi) return beat.timeMa
  const unit = GEO_PERIODS.find((u) => u.nameVi === periodVi)
  if (unit && Math.abs(unit.endMa - end) < 0.5 && unit.startMa > beat.timeMa) return unit.startMa
  return beat.timeMa
}

export function beatToEarthStage(beat: NarrativeBeat): EarthStage {
  const e = beat.environment
  return {
    id: beat.id,
    name: beat.name,
    time: beat.timeMa,
    timeDisplay: beat.ageLabelVi,
    maxMa: fossilWindowMaxMa(beat),
    minMa: beat.timeMaEnd,
    eon: e.eon ?? 'Liên đại Hiển Sinh',
    era: e.era ?? null,
    period: e.period ?? null,
    epoch: e.epoch ?? null,
    o2: e.o2Percent ?? 21,
    co2: e.co2Ppm ?? 420,
    dayLength: e.dayLengthHours ?? 24,
    earthColor: beat.visual.globeTint,
    atmosphereColor: beat.visual.atmosphereColor,
    textureUrl: beat.visual.textureUrl,
    hasDebris: beat.flags.hasDebris,
    hasMeteorites: beat.flags.hasMeteorites,
    hasMoon: beat.flags.hasMoon,
    isExtinction: beat.flags.isExtinction,
    description: beat.panel.descriptionVi,
    icon: beat.icon,
    ...(beat.panel.guideVi ? { guide: beat.panel.guideVi } : {}),
    majorEvents: beat.majorEvents.map((ev) => ({
      name: ev.title,
      description: ev.summary,
      type: ev.type as MajorEvent['type'],
    })),
    resources: beat.resources,
    climate: {
      globalTemp: (e.surfaceTempMinC + e.surfaceTempMaxC) / 2,
    },
    continental: {
      oceanCoverage: Math.round(beat.visual.waterCoverage * 100),
    },
  }
}

export function earthStagesToBundle(stages: EarthStage[], entityId: string): PlanetNarrativeBundle {
  return {
    entityId,
    kind: 'earth',
    beats: stages.map((s, i) => earthStageToBeat(s, i + 1)),
    sites: [],
    published: true,
  }
}

export function narrativeToEarthStages(bundle: PlanetNarrativeBundle): EarthStage[] {
  return bundle.beats
    .slice()
    .sort((a, b) => a.order - b.order)
    .map(beatToEarthStage)
}

/** Bổ sung visual mặc định nếu thiếu. */
export function ensureBeatVisual(beat: NarrativeBeat): NarrativeBeat {
  if (beat.visual?.globeTint) return beat
  return { ...beat, visual: { ...narrativeVisualForBeatId(beat.id), ...beat.visual } }
}
