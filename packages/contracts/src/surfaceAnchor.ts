import { z } from 'zod'
import { ArticleCheckSchema, ENCYCLOPEDIA_DEPTHS } from './encyclopedia'

/**
 * Điểm neo trên bề mặt (`anchor:<bodyId>/<anchorId>`) — một địa danh có toạ độ trên một thiên thể,
 * kèm ảnh thật, đoạn giải thích, câu kiểm tra. Explore bay camera tới đó và mở "cửa sổ quan sát".
 *
 * Toạ độ: vĩ độ planetocentric (−90..90), kinh độ ĐÔNG dương (−180..180) — quy ước IAU/USGS
 * cho Sao Hỏa, Mặt Trăng, Titan, Europa và quy ước địa lý cho Trái Đất.
 */

export const ANCHOR_KINDS = [
  'landing-site',
  'volcano',
  'crater',
  'canyon',
  'basin',
  'mare',
  'mountain',
  'polar',
  'plain',
  'lake',
  'sea',
  'chaos',
  'storm',
  'plume',
  'ice',
  'impact',
  'observatory',
  'feature',
] as const
export type AnchorKind = (typeof ANCHOR_KINDS)[number]

export const ANCHOR_KIND_VI: Record<AnchorKind, string> = {
  'landing-site': 'Bãi đáp',
  volcano: 'Núi lửa',
  crater: 'Hố va chạm',
  canyon: 'Hẻm núi',
  basin: 'Lòng chảo',
  mare: 'Biển (mare)',
  mountain: 'Núi',
  polar: 'Vùng cực',
  plain: 'Đồng bằng',
  lake: 'Hồ',
  sea: 'Biển',
  chaos: 'Địa hình hỗn loạn',
  storm: 'Bão',
  plume: 'Cột phun',
  ice: 'Băng',
  impact: 'Dấu va chạm',
  observatory: 'Đài quan sát',
  feature: 'Địa danh',
}

export const AnchorMediaSchema = z.object({
  url: z.string().url(),
  /** Bản nhỏ cho danh sách (nếu có). */
  thumbUrl: z.string().url().optional(),
  captionVi: z.string().min(1),
  credit: z.string().min(1),
  license: z.enum(['public-domain', 'cc-by', 'cc-by-sa', 'other']),
  sourceUrl: z.string().url().optional(),
  /** id trong thư viện ảnh NASA (images.nasa.gov) để tra lại. */
  nasaId: z.string().optional(),
})
export type AnchorMedia = z.infer<typeof AnchorMediaSchema>

export const SurfaceAnchorSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  bodyId: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  kind: z.enum(ANCHOR_KINDS),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  /** Một dòng hiện trên nhãn marker. */
  blurbVi: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1).max(4),
  /** Con số nổi bật: "Cao 22 km", "Hạ cánh 18/2/2021"… */
  stats: z.array(z.object({ labelVi: z.string().min(1), value: z.string().min(1) })).max(4).default([]),
  conceptIds: z.array(z.string()).default([]),
  /** Mục bách khoa nên đọc tiếp. */
  article: z.object({ id: z.string(), depth: z.enum(ENCYCLOPEDIA_DEPTHS) }).optional(),
  /** Tàu/robot trong catalog 3D đã tới đây. */
  missionEntityIds: z.array(z.string()).default([]),
  media: z.array(AnchorMediaSchema).max(6).default([]),
  checks: z.array(ArticleCheckSchema).min(1).max(3),
  /** Camera dừng ở khoảng cách = bán kính × hệ số (nhỏ = sát hơn). */
  viewDistance: z.number().min(1.15).max(4).default(1.8),
  order: z.number().int().default(0),
})
export type SurfaceAnchor = z.infer<typeof SurfaceAnchorSchema>

/** Gói điểm neo của một thiên thể (một file seed / một lần gọi API). */
export const BodyAnchorSetSchema = z.object({
  bodyId: z.string(),
  /** Ghi chú về quy ước toạ độ / texture nếu khác thường. */
  noteVi: z.string().optional(),
  anchors: z.array(SurfaceAnchorSchema).min(1),
})
export type BodyAnchorSet = z.infer<typeof BodyAnchorSetSchema>

export type SurfaceAnchorSummary = Pick<
  SurfaceAnchor,
  'id' | 'bodyId' | 'lat' | 'lng' | 'kind' | 'titleVi' | 'blurbVi' | 'order' | 'viewDistance'
> & { thumbUrl?: string }

export function parseBodyAnchorSet(raw: unknown): BodyAnchorSet {
  const set = BodyAnchorSetSchema.parse(raw)
  const seen = new Set<string>()
  for (const a of set.anchors) {
    if (a.bodyId !== set.bodyId) throw new Error(`${a.id}: bodyId ${a.bodyId} ≠ ${set.bodyId}`)
    if (seen.has(a.id)) throw new Error(`${set.bodyId}: trùng id ${a.id}`)
    seen.add(a.id)
    for (const c of a.checks) {
      if (c.answer >= c.options.length) throw new Error(`${a.id}/${c.id}: answer ngoài phạm vi`)
    }
  }
  return set
}

export function summarizeAnchor(a: SurfaceAnchor): SurfaceAnchorSummary {
  const thumb = a.media[0]?.thumbUrl || a.media[0]?.url
  return {
    id: a.id,
    bodyId: a.bodyId,
    lat: a.lat,
    lng: a.lng,
    kind: a.kind,
    titleVi: a.titleVi,
    blurbVi: a.blurbVi,
    order: a.order,
    viewDistance: a.viewDistance,
    ...(thumb ? { thumbUrl: thumb } : {}),
  }
}

// ── Đơn vị học (mastery / spaced review) ────────────────────────────────────

const UNIT_PREFIX = 'anc:'

export function anchorUnitId(bodyId: string, anchorId: string): string {
  return `${UNIT_PREFIX}${bodyId}/${anchorId}`
}

export function parseAnchorUnitId(raw: unknown): { bodyId: string; anchorId: string } | null {
  if (typeof raw !== 'string' || !raw.startsWith(UNIT_PREFIX)) return null
  const [bodyId, anchorId, extra] = raw.slice(UNIT_PREFIX.length).split('/')
  if (!bodyId || !anchorId || extra !== undefined) return null
  return { bodyId, anchorId }
}

export function anchorHref(bodyId: string, anchorId: string): string {
  return `/explore?entity=${encodeURIComponent(bodyId)}&anchor=${encodeURIComponent(anchorId)}`
}

// ── Hình học ─────────────────────────────────────────────────────────────────

/** Khoảng cách góc lớn (độ) giữa hai toạ độ — để gợi ý "địa danh gần đây". */
export function angularDistanceDeg(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = Math.PI / 180
  const s =
    Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lng - b.lng) * r)
  return Math.acos(Math.min(1, Math.max(-1, s))) / r
}
