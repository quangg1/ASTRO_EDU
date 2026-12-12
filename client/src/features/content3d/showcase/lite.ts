/**
 * Cửa nhập nhẹ của showcase: không kéo theo three.js, React Three Fiber, trang Studio
 * hay dữ liệu chòm sao. Dùng cho layout gốc và các trang không hiển thị 3D;
 * cảnh 3D thì dùng `./public`.
 */
export { ShowcaseCatalogProvider, useShowcaseCatalogGen } from './ui/ShowcaseCatalogProvider'
export { useLessonEntityIndex } from './hooks/useLessonEntityIndex'
export { loadLessonEntityIndex } from './lib/lessonEntityIndex'
export type { LessonEntityIndex } from './api/entityLearningLinksApi'
export {
  loadBridgeVisitedEntityMap,
  saveBridgeVisitedEntityMap,
  loadDiscoveryMap,
  saveDiscoveryMap,
} from './lib/bridgeStorage'
export {
  NASA_SHOWCASE_ITEMS,
  NASA_SHOWCASE_STORIES,
  getNasaCatalogItemById,
  getShowcaseOrbitEntityById,
} from './lib/showcaseCatalogRuntime'
export { fetchPublicShowcaseCatalogBundle } from './api/showcaseCatalogApi'
export { exploreTargetsForSceneContext, suggestExploreTargetsForLesson } from './lib/showcaseLearningBridge'
