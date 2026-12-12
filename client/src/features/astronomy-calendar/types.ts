export type AstronomyEventType =

  | 'moon_phase'

  | 'meteor_shower'

  | 'lunar_eclipse'

  | 'solar_eclipse'

  | 'planet_highlight'



export type AstronomyEventKind = 'observable' | 'educational'



export type AstronomyEventDifficulty = 'beginner' | 'intermediate' | 'advanced'



export type AstronomyEventSource =

  | 'computed:astronomy-engine'

  | 'catalog:iau-meteors'

  | 'editorial'

  | string



export type AstronomyEventEngagement = {

  reminded: boolean

  checkedIn: boolean

  gemAwarded: boolean

  gemAmount: number

  observationPhotoUrl?: string | null

  checkedInAt?: string | null

}



export type AstronomyEventContent = {

  typeLabelVi: string

  subtitleVi: string

  subtitleEn: string

  descriptionVi: string

  observationTipsVi: string

  visibilityLabelVi: string

  legendLabelVi?: string

  legendGroup?: 'moon' | 'meteor' | 'eclipse' | 'planet' | 'conjunction'

  accentColor?: string | null

  iconKey?: string | null

}



export type AstronomyCalendarEvent = {

  id: string

  type: AstronomyEventType

  eventKind?: AstronomyEventKind

  source: AstronomyEventSource

  titleVi: string

  summaryVi: string

  startAt: string

  endAt: string

  peakAt: string | null

  isLive: boolean

  exploreView: 'sky' | 'solar' | null

  exploreTarget: string | null

  exploreHref: string

  lessonHref?: string | null

  quizHref?: string | null

  ctaLabelVi?: string

  difficulty?: AstronomyEventDifficulty | null

  moonPhaseHint?: string | null

  featured?: boolean

  priority: number

  content?: AstronomyEventContent

  engagement?: AstronomyEventEngagement

  /** Link La bàn bầu trời đúng mục tiêu, đúng giờ xem tốt nhất, đúng vị trí. */
  skyHref?: string | null

  /** Thông tin quan sát tính theo vị trí người xem (API, astronomy-engine). */
  observing?: AstronomyObserving | null

}



export type SkyWeatherSnapshot = {

  cloudCoverPct: number

  isDay: boolean

  weatherCode: number

  precipitationMm: number

  windSpeedKmh: number

  labelVi: string

  fetchedAt: string

  source: string

}



export type AstronomyObserverInfo = {

  lat: number

  lon: number

  tzOffsetMinutes: number

  presetId: string

  labelVi: string

}



export type AstronomyVisibilityStatus = 'visible' | 'partly' | 'not_visible' | 'educational'

export type AstronomyObservingFact = { labelVi: string; valueVi: string }

export type AstronomyMoonVisual = {
  kind: 'moon'
  phaseDeg: number
  illuminationPct: number
  /** Góc rìa sáng tính từ thiên đỉnh (ngược chiều kim đồng hồ khi nhìn lên trời); null = không xoay. */
  brightLimbAngleDeg: number | null
  at: string | null
}

export type AstronomyEclipseContact = {
  key: string
  labelVi: string
  at: string | null
  timeVi: string
  moonAltDeg?: number
  sunAltDeg?: number
}

export type AstronomyLunarEclipseVisual = {
  kind: 'lunar_eclipse'
  eclipseKind: 'penumbral' | 'partial' | 'total' | string
  umbralMagnitude: number
  penumbralMagnitude: number
  umbraRadiusKm: number
  penumbraRadiusKm: number
  moonRadiusKm: number
  /** km trong mặt phẳng vuông góc trục bóng: x = Đông, y = Bắc. */
  peak: { x: number; y: number }
  path: Array<{ at: string | null; x: number; y: number }>
  contacts: AstronomyEclipseContact[]
}

export type AstronomySolarEclipseVisual = {
  kind: 'solar_eclipse'
  eclipseKind: 'partial' | 'annular' | 'total' | 'hybrid' | string
  localKind: string | null
  obscurationPct: number | null
  viewLabelVi: string
  disc: {
    sunRadiusDeg: number
    moonRadiusDeg: number
    moonOffsetEastDeg: number
    moonOffsetNorthDeg: number
    sunAltDeg: number
    sunAzDeg: number
  } | null
  greatest: { lat: number; lon: number } | null
  contacts: AstronomyEclipseContact[]
  visibleFromObserver: boolean
}

export type AstronomyMeteorVisual = {
  kind: 'meteor_shower'
  radiantRaDeg: number
  radiantDecDeg: number
  constellationNative: string
  constellationVi: string
  at: string | null
  lat: number
  lon: number
  radiantAltDeg: number
  radiantAzDeg: number
  moon: { altDeg: number; azDeg: number; illuminationPct: number }
  zhr: number
  velocityKms: number
  profile: Array<{ at: string | null; radiantAltDeg: number; sunAltDeg: number; moonAltDeg: number }>
}

export type AstronomyPlanetsVisual = {
  kind: 'planets'
  at: string | null
  sunAltDeg: number
  bodies: Array<{ id: string; nameVi: string; altDeg: number; azDeg: number; mag: number | null }>
  moon: { altDeg: number; azDeg: number; illuminationPct: number; phaseDeg: number } | null
}

export type AstronomyEventVisual =
  | AstronomyMoonVisual
  | AstronomyLunarEclipseVisual
  | AstronomySolarEclipseVisual
  | AstronomyMeteorVisual
  | AstronomyPlanetsVisual

export type AstronomyObserving = {
  observer?: { lat: number; lon: number; labelVi: string }
  peakAt: string | null
  peakLocalVi: string
  visibility: { status: AstronomyVisibilityStatus; labelVi: string; detailVi?: string }
  best: { at: string | null; startAt: string | null; endAt: string | null; labelVi: string } | null
  direction: { altDeg: number; azDeg: number; compassVi: string; labelVi: string } | null
  moon: { illuminationPct: number; phaseNameVi: string; altDeg: number | null; interferenceVi: string | null } | null
  howToWatchVi: string
  facts: AstronomyObservingFact[]
  sky: { view: 'sky'; target: string | null; time: string | null } | null
  visual: AstronomyEventVisual | null
}

export type AstronomyTonightPlanet = {
  id: string
  nameVi: string
  target: string
  bestAt: string | null
  bestTimeVi: string
  altDeg: number
  azDeg: number
  compassVi: string
  mag: number | null
  visibleFromVi: string | null
}

export type AstronomyTonightSky = {
  dateVi: string
  sunsetAt: string | null
  sunriseAt: string | null
  sunsetVi: string | null
  sunriseVi: string | null
  moon: {
    illuminationPct: number
    phaseDeg: number
    phaseNameVi: string
    waxing: boolean
    altDeg: number
    azDeg: number
    brightLimbAngleDeg: number
    at: string | null
    riseAt: string | null
    setAt: string | null
    riseVi: string | null
    setVi: string | null
    compassVi: string
  }
  planets: AstronomyTonightPlanet[]
  darkSkyVi: string
  observer: { lat: number; lon: number; labelVi: string }
}

export type AstronomyCalendarResponse = {

  generatedAt: string

  source?: string

  observer: AstronomyObserverInfo

  /** Chỉ có ở /tonight: bầu trời đêm nay (Mặt Trăng, hành tinh). */
  sky?: AstronomyTonightSky | null

  presets: Array<AstronomyObserverInfo & { id: string }>

  live: AstronomyCalendarEvent[]

  upcoming: AstronomyCalendarEvent[]

  events: AstronomyCalendarEvent[]

}



export type AstronomyMonthDayMap = Record<string, AstronomyCalendarEvent[]>



export type AstronomyMoonPhaseStripItem = {

  date: string

  titleVi: string

  eventId: string

  phaseDeg?: number | null

}



export type AstronomyMonthResponse = {

  year: number

  month: number

  observer: Pick<AstronomyObserverInfo, 'lat' | 'lon' | 'presetId' | 'labelVi'> & { tzOffsetMinutes?: number }

  days: AstronomyMonthDayMap

  moonPhases: AstronomyMoonPhaseStripItem[]

  events: AstronomyCalendarEvent[]

}



export type AstronomyFeaturedUrgency = {
  event: AstronomyCalendarEvent
  countdownMs: number
  daysUntil?: number
  labelVi: string
  urgencyTagVi?: string
  isWithinUrgentWindow?: boolean
  gemCheckInAmount?: number | null
}

export type AstronomyFeaturedResponse = {
  urgency: AstronomyFeaturedUrgency | null
  secondaryUrgency?: AstronomyFeaturedUrgency | null
  nextEclipse: AstronomyCalendarEvent | null
  featured: AstronomyCalendarEvent[]
  observer: AstronomyObserverInfo
  gemCheckInAmount?: number
}



export type AstronomyEventAdmin = {

  id: string

  eventId: string

  computeId: string | null

  status: 'draft' | 'review' | 'published' | 'archived'

  eventKind: AstronomyEventKind

  type: AstronomyEventType

  source: string

  titleVi: string

  summaryVi: string

  subtitleVi: string

  subtitleEn: string

  descriptionVi: string

  observationTipsVi: string

  visibilityLabelVi: string

  typeLabelVi: string

  startAt: string

  endAt: string

  peakAt: string | null

  exploreView: 'sky' | 'solar' | null

  exploreTarget: string | null

  lessonHref: string | null

  quizHref: string | null

  difficulty: AstronomyEventDifficulty | null

  moonPhaseHint: string | null

  priority: number

  featured: boolean

  urgencyRank: number

  gemRewardOverride: number | null

  authoredBy: string | null

  publishedBy: string | null

  publishedAt: string | null

  reviewNote: string

}



export type CreateAstronomyEventPayload = Partial<AstronomyEventAdmin> & {
  eventId: string
  startAt: string
  endAt: string
}



export type CalendarFilterChip =

  | 'all'

  | 'observable'

  | 'educational'

  | 'meteor_shower'

  | 'moon_phase'

  | 'eclipse'



export type AstronomyEventTypeKit = {

  type: AstronomyEventType

  typeLabelVi: string

  legendLabelVi: string

  legendGroup: 'moon' | 'meteor' | 'eclipse' | 'planet' | 'conjunction'

  accentColor: string | null

  iconKey: string

  defaultVisibilityLabelVi: string

  defaultObservationTipsVi: string

  descriptionHintVi: string

  updatedAt?: string

}