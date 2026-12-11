/**
 * Điểm neo bề mặt (`anchor:<bodyId>/<anchorId>`): địa danh có toạ độ trên một thiên thể — ảnh thật,
 * giải thích, kiểm tra nhanh. Explore vẽ marker + bay camera (components/3d/showcase/SurfaceAnchors);
 * feature này lo dữ liệu (API → bản sao tĩnh) và UI cửa sổ quan sát.
 */
export { fetchBodyAnchors, fetchAnchor, fetchAnchorIndex, recordAnchorCheck } from './api/anchorsApi'
export { useBodyAnchors, useAnchorDetail } from './hooks/useAnchors'
export { AnchorObservationCard, AnchorList, type AnchorObservationCardProps } from './ui/AnchorObservationCard'
export { AnchorCheckpoint } from './ui/AnchorCheckpoint'
export { anchorHref, anchorUnitId, type SurfaceAnchor, type SurfaceAnchorSummary } from '@galaxies/contracts'
