"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BodyAnchorSetSchema = exports.SurfaceAnchorSchema = exports.AnchorMediaSchema = exports.ANCHOR_KIND_VI = exports.ANCHOR_KINDS = void 0;
exports.parseBodyAnchorSet = parseBodyAnchorSet;
exports.summarizeAnchor = summarizeAnchor;
exports.anchorUnitId = anchorUnitId;
exports.parseAnchorUnitId = parseAnchorUnitId;
exports.anchorHref = anchorHref;
exports.angularDistanceDeg = angularDistanceDeg;
const zod_1 = require("zod");
const encyclopedia_1 = require("./encyclopedia");
/**
 * Điểm neo trên bề mặt (`anchor:<bodyId>/<anchorId>`) — một địa danh có toạ độ trên một thiên thể,
 * kèm ảnh thật, đoạn giải thích, câu kiểm tra. Explore bay camera tới đó và mở "cửa sổ quan sát".
 *
 * Toạ độ: vĩ độ planetocentric (−90..90), kinh độ ĐÔNG dương (−180..180) — quy ước IAU/USGS
 * cho Sao Hỏa, Mặt Trăng, Titan, Europa và quy ước địa lý cho Trái Đất.
 */
exports.ANCHOR_KINDS = [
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
];
exports.ANCHOR_KIND_VI = {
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
};
exports.AnchorMediaSchema = zod_1.z.object({
    url: zod_1.z.string().url(),
    /** Bản nhỏ cho danh sách (nếu có). */
    thumbUrl: zod_1.z.string().url().optional(),
    captionVi: zod_1.z.string().min(1),
    credit: zod_1.z.string().min(1),
    license: zod_1.z.enum(['public-domain', 'cc-by', 'cc-by-sa', 'other']),
    sourceUrl: zod_1.z.string().url().optional(),
    /** id trong thư viện ảnh NASA (images.nasa.gov) để tra lại. */
    nasaId: zod_1.z.string().optional(),
});
exports.SurfaceAnchorSchema = zod_1.z.object({
    id: zod_1.z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
    bodyId: zod_1.z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/),
    lat: zod_1.z.number().min(-90).max(90),
    lng: zod_1.z.number().min(-180).max(180),
    kind: zod_1.z.enum(exports.ANCHOR_KINDS),
    titleVi: zod_1.z.string().min(1),
    titleEn: zod_1.z.string().min(1),
    /** Một dòng hiện trên nhãn marker. */
    blurbVi: zod_1.z.string().min(1),
    paragraphs: zod_1.z.array(zod_1.z.string().min(1)).min(1).max(4),
    /** Con số nổi bật: "Cao 22 km", "Hạ cánh 18/2/2021"… */
    stats: zod_1.z.array(zod_1.z.object({ labelVi: zod_1.z.string().min(1), value: zod_1.z.string().min(1) })).max(4).default([]),
    conceptIds: zod_1.z.array(zod_1.z.string()).default([]),
    /** Mục bách khoa nên đọc tiếp. */
    article: zod_1.z.object({ id: zod_1.z.string(), depth: zod_1.z.enum(encyclopedia_1.ENCYCLOPEDIA_DEPTHS) }).optional(),
    /** Tàu/robot trong catalog 3D đã tới đây. */
    missionEntityIds: zod_1.z.array(zod_1.z.string()).default([]),
    media: zod_1.z.array(exports.AnchorMediaSchema).max(6).default([]),
    checks: zod_1.z.array(encyclopedia_1.ArticleCheckSchema).min(1).max(3),
    /** Camera dừng ở khoảng cách = bán kính × hệ số (nhỏ = sát hơn). */
    viewDistance: zod_1.z.number().min(1.15).max(4).default(1.8),
    order: zod_1.z.number().int().default(0),
});
/** Gói điểm neo của một thiên thể (một file seed / một lần gọi API). */
exports.BodyAnchorSetSchema = zod_1.z.object({
    bodyId: zod_1.z.string(),
    /** Ghi chú về quy ước toạ độ / texture nếu khác thường. */
    noteVi: zod_1.z.string().optional(),
    anchors: zod_1.z.array(exports.SurfaceAnchorSchema).min(1),
});
function parseBodyAnchorSet(raw) {
    const set = exports.BodyAnchorSetSchema.parse(raw);
    const seen = new Set();
    for (const a of set.anchors) {
        if (a.bodyId !== set.bodyId)
            throw new Error(`${a.id}: bodyId ${a.bodyId} ≠ ${set.bodyId}`);
        if (seen.has(a.id))
            throw new Error(`${set.bodyId}: trùng id ${a.id}`);
        seen.add(a.id);
        for (const c of a.checks) {
            if (c.answer >= c.options.length)
                throw new Error(`${a.id}/${c.id}: answer ngoài phạm vi`);
        }
    }
    return set;
}
function summarizeAnchor(a) {
    const thumb = a.media[0]?.thumbUrl || a.media[0]?.url;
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
    };
}
// ── Đơn vị học (mastery / spaced review) ────────────────────────────────────
const UNIT_PREFIX = 'anc:';
function anchorUnitId(bodyId, anchorId) {
    return `${UNIT_PREFIX}${bodyId}/${anchorId}`;
}
function parseAnchorUnitId(raw) {
    if (typeof raw !== 'string' || !raw.startsWith(UNIT_PREFIX))
        return null;
    const [bodyId, anchorId, extra] = raw.slice(UNIT_PREFIX.length).split('/');
    if (!bodyId || !anchorId || extra !== undefined)
        return null;
    return { bodyId, anchorId };
}
function anchorHref(bodyId, anchorId) {
    return `/explore?entity=${encodeURIComponent(bodyId)}&anchor=${encodeURIComponent(anchorId)}`;
}
// ── Hình học ─────────────────────────────────────────────────────────────────
/** Khoảng cách góc lớn (độ) giữa hai toạ độ — để gợi ý "địa danh gần đây". */
function angularDistanceDeg(a, b) {
    const r = Math.PI / 180;
    const s = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lng - b.lng) * r);
    return Math.acos(Math.min(1, Math.max(-1, s))) / r;
}
