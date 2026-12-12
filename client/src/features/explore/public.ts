export type { ExploreView, ExploreTargetKind, SkyExploreTarget, SkyStarNode } from './lib/exploreTargets'
export {
  parseExploreView,
  isConstellationTargetId,
  isSkyOnlyTarget,
  resolveSolarEntityIdForTarget,
  getSkyTargetLabel,
  raDecToUnitVector,
} from './lib/exploreTargets'
export {
  buildExploreHref,
  mergeExplorePreservedParams,
  normalizeSkyTargetId,
  SKY_FREE_LOOK_TARGET_ID,
  EXPLORE_SOLAR_ONLY_PARAMS,
  EXPLORE_SKY_ONLY_PARAMS,
  EXPLORE_SOLAR_OVERVIEW_ENTITY_ID,
  isSolarOverviewEntityId,
} from './lib/exploreViewUrl'
export { fetchSkyExploreTargets, getBundledSkyExploreTargets, type SkyTargetsResponse } from './api/skyTargetsApi'
export {
  fetchEditorSkyTargets,
  saveEditorSkyTargets,
  emptySkyTargetEditorRow,
  type SkyTargetEditorRow,
} from './api/skyTargetsEditorApi'
export type { ExplorePassportSummary, PassportStamp, PassportStampKind } from './lib/explorePassportTypes'
export { fetchExplorePassport } from './api/explorePassportApi'
export { buildExplorePassportSummary } from './lib/buildExplorePassportSummary'
export { SKY_EXPLORE_SEED, SKY_EXPLORE_SEED_VERSION } from './data/skyExploreSeed'
export {
  DEFAULT_WESTERN_SKY_TARGET_ID,
  LEGACY_CONSTELLATION_TARGET_MAP,
  westernExploreTargetId,
  fetchWesternSkyCulture,
  loadWesternExploreTargets,
  resolveWesternConstellationTargetId,
} from './lib/westernSkyCulture'
export type { SkyObserver, SkyTimePreset } from './lib/skyObserver'
export {
  equatorialToHorizontal,
  formatObserverPlaceLabel,
  skyObserverFromLocation,
  formatObserverLocationShort,
  formatObserverTimeParam,
  isObserverTimePinned,
  parseObserverTimeParam,
  parseSkyObserverFromSearchParams,
  resolveSkyTimePreset,
  skyTimeForPreset,
} from './lib/skyObserver'
export {
  computeSkyEphemerisBodies,
  observerTimeLabel,
  type SkyEphemerisBody,
} from './lib/skyEphemeris'
export {
  SKY_OBSERVING_SITES,
  SKY_OBSERVING_SITE_GROUP_LABEL_VI,
  DEFAULT_SKY_OBSERVING_SITE_ID,
  getSkyObservingSite,
  type SkyObservingSite,
  type SkyObservingSiteGroup,
} from './data/skyObservingSites'
export {
  SKY_LOCATION_PARAM_KEYS,
  bortleLabelVi,
  bortleToMagLimit,
  bortleTone,
  clampBortle,
  customSkyLocation,
  defaultSkyLocation,
  deviceTimeZone,
  formatLatLonVi,
  formatUtcOffsetLabel,
  hasSkyLocationParams,
  loadStoredSkyLocation,
  milkyWayVisibilityForBortle,
  resolveObserverTimeZoneFromParams,
  resolveSkyLocationFromParams,
  saveSkyLocation,
  sameSkyLocationCoords,
  skyLocationDisplayName,
  skyLocationFromSite,
  skyLocationToParams,
  timeZoneOffsetMinutes,
  type SkyLocation,
  type SkyLocationSource,
} from './lib/skyLocation'
export {
  bestEveningMonths,
  computeBodyVisibility,
  computeFixedTargetVisibility,
  describeVisibilityVi,
  directionNameVi,
  formatMonthRangesVi,
  formatSkyClockVi,
  isSolarSystemSkyTarget,
  latitudeVisibilityVi,
  type SkyTargetVisibility,
} from './lib/skyVisibility'
export {
  CONSTELLATION_NAME_VI,
  STAR_NAME_VI,
  getConstellationGuideVi,
  getConstellationNameVi,
  isFeaturedConstellation,
  type ConstellationGuideVi,
} from './data/constellationGuideVi'
export {
  foldVi,
  skyTargetBrightestStars,
  skyTargetDisplayNames,
  type SkyTargetDisplayNames,
  type SkyTargetStarInfo,
} from './lib/skyTargetNames'
export { computeSunSkyState } from './lib/skyAstronomy'
export { showScreenWeatherLayers } from './lib/skyTimeMode'
export {
  resolveSkyTargetIllustrationUrl,
  skyTargetStarStats,
  skyTargetSubtitle,
} from './lib/skyTargetPanel'
export {
  fetchHipBrightCatalog,
  fetchHipCatalogIndex,
  getHipBrightCatalogSync,
  getHipCatalogIndexSync,
  preloadHipBrightCatalog,
  preloadHipCatalogIndex,
  type HipCatalogEntry,
} from './lib/hipBrightCatalogCache'
export {
  dispatchExplorePassportChanged,
  completeStoryTour,
} from './lib/explorePassportActions'
export { markPassportSkyTarget } from './lib/explorePassportStorage'
export {
  formatPassportId,
  listStoryVisaStamps,
  passportKindLabel,
  resolvePassportEntityLabel,
  resolvePassportStampVisual,
  type PassportStampVisual,
} from './lib/explorePassportDisplay'
export { mergeSkyTargetContent, type SkyTargetContentDTO } from './lib/mergeSkyTargetContent'
export { buildSkyConstellationContextualQuiz } from './lib/buildSkyContextualQuiz'
export { SkyHudSheet } from './ui/SkyHudSheet'

/** 88 chòm sao phương Tây (mã mục tiêu bầu trời) — dùng cho bộ sưu tập Sổ thám hiểm. */
export { WESTERN_CONSTELLATION_BRIDGE_MAP } from './data/westernConstellationBridge.generated'

export { useExplorePassport } from './hooks/useExplorePassport'
export { passportRank, PASSPORT_RANKS, type PassportRank } from './lib/passportRank'

export {
  getDeepSkyTargets,
  isDeepSkyTargetId,
  isDeepSkyShowpiece,
  deepSkyTargetId,
  formatLightYearsVi,
  DEEP_SKY_TYPE_VI,
  DEEP_SKY_EQUIPMENT_VI,
  type DeepSkyInfo,
  type DeepSkyEquipment,
  type DeepSkyType,
} from './lib/deepSky'

export {
  tonightWindow,
  pickTonightDeepSky,
  rateTonight,
  deepSkyEquipmentFor,
  type TonightWindow,
  type TonightDeepSkyPick,
  type TonightRating,
} from './lib/skyTonight'

export {
  BODY_RADIUS_KM,
  BODY_TINT,
  computeLiveDistance,
  hasLiveDistance,
  formatLightTimeVi,
  formatKmVi,
  type LiveDistance,
} from './lib/solarLiveFacts'
