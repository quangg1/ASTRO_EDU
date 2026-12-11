/**
 * Đồ thị tri thức (docs/plans/solar-encyclopedia-and-knowledge-graph.md §A): URN + hàng xóm + tìm kiếm.
 * Lõi (luật, projector) ở `@galaxies/contracts`; feature này lo nạp (API → snapshot tĩnh) và UI.
 */
export { RelatedRail, type RelatedRailProps } from './ui/RelatedRail'
export { useRelated, type UseRelatedState } from './hooks/useRelated'
export { fetchRelated, searchKnowledge, type RelatedResult, type GraphResultSource } from './api/graphApi'
export { urnOf, lpLessonUrn, courseLessonUrn } from './lib/urnOf'
export { parseUrn, defaultUrnHref, EVENT_TYPE_CONCEPTS, type UrnKind, type NeighborItem } from '@galaxies/contracts'
