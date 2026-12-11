"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.urn = exports.UrnSchema = exports.URN_KINDS = void 0;
exports.isUrnKind = isUrnKind;
exports.parseUrn = parseUrn;
exports.formatUrn = formatUrn;
exports.defaultUrnHref = defaultUrnHref;
const zod_1 = require("zod");
/**
 * Một định danh chung cho mọi thứ học được / khám phá được (docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.1).
 *
 *   entity:planet-saturn            concept:orbital_resonance
 *   lesson:lp:<lessonId>            lesson:course:<courseSlug>/<lessonSlug>
 *   path:<moduleId>                 path:<moduleId>/<nodeId>
 *   event:<eventId>                 post:<postId>
 *   small-body:<number|name>        constellation:<id>       stage:<id>
 *   article:<entityId>              (bài bách khoa của một thiên thể)
 *   anchor:<bodyId>/<anchorId>      (điểm neo trên bề mặt, vd. anchor:planet-mars/jezero)
 */
exports.URN_KINDS = [
    'entity',
    'article',
    'anchor',
    'concept',
    'lesson',
    'path',
    'event',
    'post',
    'small-body',
    'constellation',
    'stage',
];
const KIND_SET = new Set(exports.URN_KINDS);
/** Phần id: không khoảng trắng, không ký tự điều khiển; `/` và `:` được phép (lesson:course:a/b). */
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.:\/()+-]{0,199}$/;
function isUrnKind(value) {
    return typeof value === 'string' && KIND_SET.has(value);
}
function parseUrn(raw) {
    if (typeof raw !== 'string')
        return null;
    const value = raw.trim();
    const cut = value.indexOf(':');
    if (cut <= 0)
        return null;
    const kind = value.slice(0, cut);
    const id = value.slice(cut + 1);
    if (!isUrnKind(kind) || !ID_PATTERN.test(id))
        return null;
    if (kind === 'lesson' && !/^(lp:|course:[^/]+\/).+/.test(id))
        return null;
    if (kind === 'anchor' && !/^[^/]+\/[^/]+$/.test(id))
        return null;
    return { kind, id, urn: `${kind}:${id}` };
}
function formatUrn(kind, id) {
    const urn = `${kind}:${String(id).trim()}`;
    if (!parseUrn(urn))
        throw new Error(`URN không hợp lệ: ${urn}`);
    return urn;
}
exports.UrnSchema = zod_1.z.string().refine((v) => parseUrn(v) !== null, { message: 'URN không hợp lệ' });
/** Các dạng hay dùng — tránh tự ghép chuỗi ở nhiều nơi. */
exports.urn = {
    entity: (id) => formatUrn('entity', id),
    article: (id) => formatUrn('article', id),
    anchor: (bodyId, anchorId) => formatUrn('anchor', `${bodyId}/${anchorId}`),
    concept: (id) => formatUrn('concept', id),
    lpLesson: (lessonId) => formatUrn('lesson', `lp:${lessonId}`),
    courseLesson: (courseSlug, lessonSlug) => formatUrn('lesson', `course:${courseSlug}/${lessonSlug}`),
    pathModule: (moduleId) => formatUrn('path', moduleId),
    pathNode: (moduleId, nodeId) => formatUrn('path', `${moduleId}/${nodeId}`),
    event: (eventId) => formatUrn('event', eventId),
    post: (postId) => formatUrn('post', postId),
    smallBody: (key) => formatUrn('small-body', String(key)),
};
/**
 * Đường dẫn mặc định khi node không mang sẵn `href` (bài LP cần module/node nên luôn mang sẵn).
 */
function defaultUrnHref(raw) {
    const parsed = parseUrn(raw);
    if (!parsed)
        return null;
    const { kind, id } = parsed;
    const enc = encodeURIComponent;
    switch (kind) {
        case 'entity':
            return id === 'sun' ? '/explore' : `/explore?entity=${enc(id)}`;
        case 'article':
            return `/encyclopedia/${enc(id)}`;
        case 'anchor': {
            const [bodyId, anchorId] = id.split('/');
            return `/explore?entity=${enc(bodyId)}&anchor=${enc(anchorId)}`;
        }
        case 'concept':
            return `/tutorial/knowledge-map?c=${enc(id)}`;
        case 'lesson': {
            if (id.startsWith('course:')) {
                const [slug, lessonSlug] = id.slice('course:'.length).split('/');
                return `/courses/${enc(slug)}/learn/${enc(lessonSlug)}`;
            }
            return null;
        }
        case 'path': {
            const [moduleId, nodeId] = id.split('/');
            return nodeId ? `/tutorial/${enc(moduleId)}/${enc(nodeId)}` : `/tutorial/${enc(moduleId)}`;
        }
        case 'event':
            return `/calendar?event=${enc(id)}`;
        case 'post':
            return `/community/post/${enc(id)}`;
        case 'small-body':
            return `/explore?sb=${enc(id)}`;
        case 'constellation':
            return `/explore?view=sky&target=${enc(id)}`;
        case 'stage':
            return `/explore?stage=${enc(id)}`;
        default:
            return null;
    }
}
