"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EncyclopediaArticleSchema = exports.ArticleTimelineItemSchema = exports.ArticleCheckSchema = exports.ArticleSectionSchema = exports.BodyFactsSchema = exports.ENCYCLOPEDIA_DEPTH_VI = exports.ENCYCLOPEDIA_DEPTHS = void 0;
exports.parseEncyclopediaArticle = parseEncyclopediaArticle;
exports.encyclopediaUnitId = encyclopediaUnitId;
exports.parseEncyclopediaUnitId = parseEncyclopediaUnitId;
exports.encyclopediaHref = encyclopediaHref;
exports.checkpointPassed = checkpointPassed;
exports.buildInfobox = buildInfobox;
exports.buildCompareRows = buildCompareRows;
const zod_1 = require("zod");
/**
 * Bài bách khoa (`article:<entityId>`) — docs/plans/solar-encyclopedia-and-knowledge-graph.md §B.2.
 * Infobox và mục "so với Trái Đất" tự sinh từ `facts`, không viết tay.
 */
exports.ENCYCLOPEDIA_DEPTHS = ['beginner', 'explorer', 'researcher'];
exports.ENCYCLOPEDIA_DEPTH_VI = {
    beginner: 'Cơ bản',
    explorer: 'Khám phá',
    researcher: 'Nghiên cứu',
};
const num = zod_1.z.number().finite();
/** Số liệu chuẩn (NASA NSSDC Planetary / Sun Fact Sheet, hệ mét). */
exports.BodyFactsSchema = zod_1.z.object({
    kind: zod_1.z.enum(['star', 'terrestrial', 'gas-giant', 'ice-giant']),
    diameterKm: num,
    /** 10^24 kg */
    massE24Kg: num,
    densityKgM3: num,
    gravityMS2: num,
    escapeKmS: num,
    /** Chu kỳ tự quay so với sao (giờ); âm = quay nghịch. */
    rotationHours: num,
    /** Một ngày Mặt Trời (giờ) — null với Mặt Trời. */
    dayHours: num.nullable(),
    /** Bán trục lớn (triệu km) — null với Mặt Trời. */
    distanceMkm: num.nullable(),
    perihelionMkm: num.nullable(),
    aphelionMkm: num.nullable(),
    orbitalPeriodDays: num.nullable(),
    orbitalVelocityKmS: num.nullable(),
    inclinationDeg: num.nullable(),
    eccentricity: num.nullable(),
    /** Độ nghiêng trục so với mặt phẳng quỹ đạo. */
    obliquityDeg: num,
    meanTempC: num,
    /** null = không có bề mặt rắn. */
    surfacePressureBar: num.nullable(),
    moons: zod_1.z.object({ count: zod_1.z.number().int().min(0), atLeast: zod_1.z.boolean().default(false), asOf: zod_1.z.number().int() }),
    rings: zod_1.z.boolean(),
    globalMagneticField: zod_1.z.boolean(),
    atmosphereVi: zod_1.z.string(),
});
exports.ArticleSectionSchema = zod_1.z.object({
    heading: zod_1.z.string().min(1),
    paragraphs: zod_1.z.array(zod_1.z.string().min(1)).min(1),
    /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
    conceptIds: zod_1.z.array(zod_1.z.string()).default([]),
});
exports.ArticleCheckSchema = zod_1.z.object({
    id: zod_1.z.string().min(1),
    question: zod_1.z.string().min(1),
    options: zod_1.z.array(zod_1.z.string().min(1)).min(3).max(5),
    answer: zod_1.z.number().int().min(0),
    explanation: zod_1.z.string().min(1),
    /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
    conceptId: zod_1.z.string().min(1),
});
exports.ArticleTimelineItemSchema = zod_1.z.object({
    year: zod_1.z.number().int(),
    /** Năm kết thúc (khoảng thời gian, vd. sứ mệnh 2004–2017). */
    untilYear: zod_1.z.number().int().optional(),
    kind: zod_1.z.enum(['discovery', 'mission', 'observation', 'theory']),
    textVi: zod_1.z.string().min(1),
    /** Tàu vũ trụ trong catalog 3D (nếu có) → link sang Explore. */
    entityId: zod_1.z.string().optional(),
});
const depthRecord = (item) => zod_1.z.object({ beginner: zod_1.z.array(item).min(1), explorer: zod_1.z.array(item).min(1), researcher: zod_1.z.array(item).min(1) });
exports.EncyclopediaArticleSchema = zod_1.z.object({
    id: zod_1.z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/),
    titleVi: zod_1.z.string().min(1),
    titleEn: zod_1.z.string().min(1),
    kickerVi: zod_1.z.string().min(1),
    leadVi: zod_1.z.string().min(1),
    facts: exports.BodyFactsSchema,
    sections: depthRecord(exports.ArticleSectionSchema),
    checks: depthRecord(exports.ArticleCheckSchema),
    timeline: zod_1.z.array(exports.ArticleTimelineItemSchema).min(1),
    sources: zod_1.z.array(zod_1.z.object({ label: zod_1.z.string(), url: zod_1.z.string().url() })).min(1),
    updatedAt: zod_1.z.string(),
});
function parseEncyclopediaArticle(raw) {
    const article = exports.EncyclopediaArticleSchema.parse(raw);
    for (const depth of exports.ENCYCLOPEDIA_DEPTHS) {
        for (const check of article.checks[depth]) {
            if (check.answer >= check.options.length)
                throw new Error(`${article.id}/${check.id}: answer ngoài phạm vi`);
        }
    }
    return article;
}
// ── Đơn vị học (mastery / spaced review) ────────────────────────────────────
const UNIT_PREFIX = 'enc:';
/** Mỗi depth của một bài là một "đơn vị học" — dùng làm lessonId trong learning-state. */
function encyclopediaUnitId(articleId, depth) {
    return `${UNIT_PREFIX}${articleId}:${depth}`;
}
function parseEncyclopediaUnitId(raw) {
    if (typeof raw !== 'string' || !raw.startsWith(UNIT_PREFIX))
        return null;
    const rest = raw.slice(UNIT_PREFIX.length);
    const cut = rest.lastIndexOf(':');
    if (cut <= 0)
        return null;
    const depth = rest.slice(cut + 1);
    if (!exports.ENCYCLOPEDIA_DEPTHS.includes(depth))
        return null;
    return { articleId: rest.slice(0, cut), depth };
}
function encyclopediaHref(articleId, depth) {
    const base = `/encyclopedia/${encodeURIComponent(articleId)}`;
    return depth && depth !== 'beginner' ? `${base}?depth=${depth}` : base;
}
/** Đạt checkpoint: đúng ≥ 2/3 (làm tròn lên). */
function checkpointPassed(correct, total) {
    return total > 0 && correct >= Math.ceil((total * 2) / 3);
}
// ── Infobox & so sánh (tự sinh) ─────────────────────────────────────────────
const AU_MKM = 149.598;
function fmt(n, digits = 0) {
    return n.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}
function sig(n) {
    const a = Math.abs(n);
    if (a >= 100)
        return fmt(n, 0);
    if (a >= 10)
        return fmt(n, 1);
    if (a >= 1)
        return fmt(n, 2);
    return fmt(n, 3);
}
function times(value, earth) {
    if (!earth || !Number.isFinite(value))
        return null;
    const r = value / earth;
    if (Math.abs(r - 1) < 0.005)
        return 'bằng Trái Đất';
    return `×${sig(r)} Trái Đất`;
}
function durationVi(hours) {
    const h = Math.abs(hours);
    if (h < 48)
        return `${sig(h)} giờ`;
    const days = h / 24;
    if (days < 1000)
        return `${sig(days)} ngày Trái Đất`;
    return `${sig(days / 365.25)} năm Trái Đất`;
}
/** Bảng dữ kiện + "so với Trái Đất" từ số liệu thô. `earth` = facts của Trái Đất. */
function buildInfobox(f, earth, isEarth = false) {
    const cmp = (v, e) => (isEarth ? null : times(v, e));
    const rows = [
        { key: 'diameter', labelVi: 'Đường kính', value: `${fmt(f.diameterKm)} km`, compareVi: cmp(f.diameterKm, earth.diameterKm) },
        { key: 'mass', labelVi: 'Khối lượng', value: `${sig(f.massE24Kg)} × 10²⁴ kg`, compareVi: cmp(f.massE24Kg, earth.massE24Kg) },
        { key: 'density', labelVi: 'Mật độ', value: `${fmt(f.densityKgM3)} kg/m³`, compareVi: cmp(f.densityKgM3, earth.densityKgM3) },
        { key: 'gravity', labelVi: 'Trọng lực bề mặt', value: `${sig(f.gravityMS2)} m/s²`, compareVi: cmp(f.gravityMS2, earth.gravityMS2) },
        { key: 'escape', labelVi: 'Vận tốc thoát', value: `${sig(f.escapeKmS)} km/s`, compareVi: cmp(f.escapeKmS, earth.escapeKmS) },
        {
            key: 'rotation',
            labelVi: 'Tự quay một vòng',
            value: `${durationVi(f.rotationHours)}${f.rotationHours < 0 ? ' (quay nghịch)' : ''}`,
            compareVi: cmp(Math.abs(f.rotationHours), Math.abs(earth.rotationHours)),
        },
    ];
    if (f.dayHours != null) {
        rows.push({ key: 'day', labelVi: 'Một ngày (Mặt Trời mọc lại)', value: durationVi(f.dayHours), compareVi: cmp(f.dayHours, earth.dayHours ?? 24) });
    }
    if (f.orbitalPeriodDays != null) {
        rows.push({
            key: 'year',
            labelVi: 'Một năm (quanh Mặt Trời)',
            value: f.orbitalPeriodDays < 1000 ? `${sig(f.orbitalPeriodDays)} ngày` : `${sig(f.orbitalPeriodDays / 365.25)} năm`,
            compareVi: cmp(f.orbitalPeriodDays, earth.orbitalPeriodDays ?? 365.25),
        });
    }
    if (f.distanceMkm != null) {
        rows.push({
            key: 'distance',
            labelVi: 'Cách Mặt Trời (trung bình)',
            value: `${fmt(f.distanceMkm, 1)} triệu km`,
            compareVi: isEarth ? '1 AU (định nghĩa)' : `${sig(f.distanceMkm / AU_MKM)} AU`,
        });
    }
    rows.push({ key: 'obliquity', labelVi: 'Độ nghiêng trục', value: `${sig(f.obliquityDeg)}°`, compareVi: isEarth ? null : `Trái Đất ${sig(earth.obliquityDeg)}°` }, { key: 'temp', labelVi: f.kind === 'star' ? 'Nhiệt độ bề mặt (quang cầu)' : 'Nhiệt độ trung bình', value: `${fmt(f.meanTempC)} °C`, compareVi: isEarth ? null : `Trái Đất ${fmt(earth.meanTempC)} °C` }, {
        key: 'pressure',
        labelVi: 'Áp suất bề mặt',
        value: f.surfacePressureBar == null ? 'Không có bề mặt rắn' : f.surfacePressureBar < 1e-6 ? 'Gần như chân không' : `${sig(f.surfacePressureBar)} bar`,
        compareVi: f.surfacePressureBar && !isEarth && f.surfacePressureBar > 1e-6 ? times(f.surfacePressureBar, earth.surfacePressureBar ?? 1) : null,
    });
    if (f.kind !== 'star') {
        rows.push({ key: 'moons', labelVi: 'Vệ tinh đã biết', value: `${f.moons.atLeast ? '≥ ' : ''}${fmt(f.moons.count)} (${f.moons.asOf})` }, { key: 'rings', labelVi: 'Vành đai', value: f.rings ? 'Có' : 'Không' });
    }
    rows.push({ key: 'magnetic', labelVi: 'Từ trường toàn cầu', value: f.globalMagneticField ? 'Có' : 'Không' }, { key: 'atmosphere', labelVi: f.kind === 'star' ? 'Thành phần' : 'Khí quyển', value: f.atmosphereVi });
    return rows;
}
function buildCompareRows(facts) {
    const row = (key, labelVi, pick, show) => {
        const raw = facts.map(pick);
        let maxIndex = null;
        raw.forEach((v, i) => {
            if (v != null && (maxIndex == null || v > raw[maxIndex]))
                maxIndex = i;
        });
        return { key, labelVi, values: raw.map((v) => (v == null ? '—' : show(v))), maxIndex };
    };
    return [
        row('diameter', 'Đường kính', (f) => f.diameterKm, (v) => `${fmt(v)} km`),
        row('mass', 'Khối lượng (× Trái Đất)', (f) => f.massE24Kg / 5.97, (v) => sig(v)),
        row('density', 'Mật độ', (f) => f.densityKgM3, (v) => `${fmt(v)} kg/m³`),
        row('gravity', 'Trọng lực', (f) => f.gravityMS2, (v) => `${sig(v)} m/s²`),
        row('day', 'Một ngày', (f) => f.dayHours, (v) => durationVi(v)),
        row('year', 'Một năm', (f) => f.orbitalPeriodDays, (v) => (v < 1000 ? `${sig(v)} ngày` : `${sig(v / 365.25)} năm`)),
        row('distance', 'Cách Mặt Trời', (f) => (f.distanceMkm == null ? null : f.distanceMkm / AU_MKM), (v) => `${sig(v)} AU`),
        row('temp', 'Nhiệt độ TB', (f) => f.meanTempC, (v) => `${fmt(v)} °C`),
        row('obliquity', 'Nghiêng trục', (f) => f.obliquityDeg, (v) => `${sig(v)}°`),
        row('moons', 'Vệ tinh', (f) => (f.kind === 'star' ? null : f.moons.count), (v) => fmt(v)),
    ];
}
