/** Showcase 3D catalog / orbit experience surface. */
export { useShowcaseStore } from './stores/showcaseStore'
export type { ShowcaseCameraState, ShowcaseCameraSpherical, ShowcaseEntityRef } from './types'
export { fetchExploreContextualQuiz } from './api/exploreContextualQuizApi'
export type { ExploreContextualQuizResponse } from './api/exploreContextualQuizApi'
export { buildExploreContextualQuiz } from './lib/buildExploreContextualQuiz'
export * from './lib/showcaseLearningBridge'
export { resolveExplorePanelConfig, deriveExploreStateBadge } from './lib/resolveExplorePanelConfig'
export {
  listShowcaseSatellitesForPlanet,
  resolveShowcaseHostPlanetName,
  resolveShowcaseOrbitPeriodSeconds,
  isShowcaseSatelliteEntity,
} from './lib/showcaseCatalogRuntime'
export * from './lib/entityLod'
export * from './lib/gltfAssetCache'
export * from './lib/stressEntities'
export {
  PLANET_ACCENT,
  SHOWCASE_DEFAULT_ACCENT,
  resolvePlanetAccent,
} from './lib/planetAccent'
export {
  fetchPublicShowcaseEntityContents,
  fetchEditorShowcaseEntityContents,
  saveShowcaseEntityContents,
  createShowcaseEntity,
  deleteShowcaseEntity,
} from './api/showcaseEntitiesApi'
export type {
  ShowcaseEntityContentDTO,
  ShowcasePanelBlockDTO,
  ShowcasePanelConfigDTO,
  ShowcaseEditorCatalogItem,
  ShowcaseEditorFetchResult,
  CreateShowcaseEntityInput,
} from './api/showcaseEntitiesApi'
export {
  fetchJplShowcaseOrbits,
  syncShowcaseOrbitEntityFromJpl,
} from './api/showcaseOrbitsApi'
export type { ShowcaseJplOrbitDTO } from './api/showcaseOrbitsApi'
export {
  fetchPublicShowcaseCatalogBundle,
  fetchEditorShowcaseCatalogBundle,
  saveShowcaseCatalogBundleEditor,
} from './api/showcaseCatalogApi'
export {
  NASA_SHOWCASE_ITEMS,
  SHOWCASE_ORBIT_ENTITIES,
  NASA_SHOWCASE_STORIES,
  hydrateShowcaseCatalogBundle,
  getNasaCatalogItemById,
  getShowcaseOrbitEntityById,
  getShowcaseStoryById,
  listShowcaseStoriesForPlanet,
  resolveShowcaseOrbitParentPlanetName,
} from './lib/showcaseCatalogRuntime'
export {
  filterShowcaseOrbitsForUser,
  entityNeedsOrbitUnlock,
  expandVisibleOrbitEntitiesForFocus,
  isShowcaseOrbitAlwaysVisible,
  resolveStoryUnlockEntityId,
} from './lib/filterShowcaseOrbits'
export type { ShowcaseUnlockFlags } from './lib/filterShowcaseOrbits'
export type {
  ShowcaseStoryCampaign,
  ShowcaseStoryWaypoint,
  ShowcaseStoryCamera,
} from './lib/showcaseStoryTypes'
export { DEFAULT_STORY_WAYPOINT_SEC, STORY_COST_GEM, ORBIT_COST_GEM, FREE_STARTER_STORY_IDS } from './lib/showcaseStoryTypes'
export { getStoryEntityFacts, STORY_ENTITY_FACTS } from './lib/storyEntityFacts'
export type { StoryEntityFacts, StoryEntityFact } from './lib/storyEntityFacts'
export {
  resolveCraftModelBodySceneSize,
  resolveShowcaseEntityCloseupDistance,
  resolveStoryTourCameraForWaypoint,
  showcaseEntityHasModel,
} from './lib/showcaseCameraFraming'
export type { NasaCatalogItem, NasaStory, ShowcaseOrbitEntity } from './lib/showcaseEntities'
export {
  mergeNasaCatalog,
  mergeOrbitEntities,
  buildPlanetShowcaseEntity,
  buildStudioGlobeEntity,
  hasUsableOrbitalElements,
} from './lib/mergeShowcaseCatalog'
export type { ResolvedNasaCatalogItem } from './lib/mergeShowcaseCatalog'
export { planetsData, sunData } from './lib/solarSystemData'
export type { PlanetData } from './lib/solarSystemData'
export { computeOrbitalPosition } from './lib/solarOrbitMath'

export {
  StudioShowcaseEntitiesPage,
  StudioShowcaseEntitiesPageWithSuspense,
} from './ui/studio/StudioShowcaseEntitiesPage'
export { StudioLearningCoveragePage } from './ui/studio/StudioLearningCoveragePage'
export { SceneContextField } from './ui/studio/SceneContextField'
export { ShowcaseCatalogProvider, useShowcaseCatalogGen } from './ui/ShowcaseCatalogProvider'
export * from './lib/showcaseEntities'
export * from './lib/showcaseCatalogRefresh'
export * from './lib/mergeShowcaseCatalog'
export * from './lib/solarSystemData'
export {
  fetchEntityLearningLinks,
  fetchLessonEntityIndex,
  fetchLearningLinkCoverage,
  lessonHrefForLink,
  courseLessonHref,
} from './api/entityLearningLinksApi'
export { loadLessonEntityIndex } from './lib/lessonEntityIndex'
export { useLessonEntityIndex } from './hooks/useLessonEntityIndex'
export type {
  EntityLearningLinks,
  EntityLessonLink,
  EntityCourseLessonLink,
  EntityLearningLinkSource,
  LearningLinkCoverage,
  LessonEntityIndex,
} from './api/entityLearningLinksApi'
export {
  useSimClockStore,
  getSimTimeMs,
  isSimLive,
  SIM_RATE_PRESETS,
  SIM_MIN_MS,
  SIM_MAX_MS,
  type SimRatePreset,
} from './lib/simClock'
export {
  isEphemerisPlanet,
  planetScenePosition,
  PLANET_SIDEREAL_PERIOD_DAYS,
  PLANET_SEMI_MAJOR_AXIS_AU,
  type EphemerisPlanetName,
} from './lib/planetEphemeris'
export {
  useSmallBodyStore,
  isSmallBodyGroupVisible,
} from './stores/smallBodyStore'
export {
  loadSmallBodies,
  loadSmallBodyNames,
  smallBodyPeriodYears,
  type SmallBodyData,
  type SmallBodyGroup,
  type SmallBodyMeta,
} from './lib/smallBodies'
export {
  asteroidNumberFromName,
  getDamitEntry,
  damitCredit,
  DAMIT_URL,
  type DamitEntry,
} from './lib/damitShapes'
