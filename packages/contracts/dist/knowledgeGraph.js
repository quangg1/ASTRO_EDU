"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GROUP_LABEL_VI = exports.GROUP_ORDER = exports.KnowledgeEdgeSchema = exports.EDGE_SOURCES = exports.EDGE_TYPES = void 0;
exports.buildKnowledgeGraph = buildKnowledgeGraph;
exports.getNeighbors = getNeighbors;
exports.foldSearchText = foldSearchText;
exports.searchGraph = searchGraph;
exports.graphStats = graphStats;
exports.toGraphSnapshot = toGraphSnapshot;
exports.encodeCompactSnapshot = encodeCompactSnapshot;
exports.decodeCompactSnapshot = decodeCompactSnapshot;
const zod_1 = require("zod");
const urn_1 = require("./urn");
/**
 * Đồ thị tri thức: một bảng cạnh duy nhất nối bài học, khái niệm, thiên thể, sự kiện, thảo luận.
 * Hàm thuần — API, client (snapshot offline) và script dùng chung một luật.
 */
exports.EDGE_TYPES = [
    'about',
    'explains',
    'prerequisite',
    'partOf',
    'orbits',
    'visitedBy',
    'mentions',
    'illustrates',
    'relatedTo',
];
/**
 * cms: người biên soạn gắn trong Studio · scene: bài học tự khai báo cảnh 3D ·
 * curated: dữ liệu seed đã duyệt trong repo · derived: suy ra từ cấu trúc (catalog, lộ trình) ·
 * ai-suggested: gợi ý máy, chỉ hiện khi reviewed=true.
 */
exports.EDGE_SOURCES = ['cms', 'scene', 'curated', 'derived', 'ai-suggested'];
exports.KnowledgeEdgeSchema = zod_1.z.object({
    from: urn_1.UrnSchema,
    to: urn_1.UrnSchema,
    type: zod_1.z.enum(exports.EDGE_TYPES),
    source: zod_1.z.enum(exports.EDGE_SOURCES),
    weight: zod_1.z.number().min(0).max(1).default(1),
    reviewed: zod_1.z.boolean().default(true),
});
const SOURCE_FACTOR = {
    cms: 1,
    scene: 0.95,
    curated: 0.9,
    derived: 0.75,
    'ai-suggested': 0.6,
};
/** Nhãn quan hệ nhìn từ node đang xem: [cạnh đi ra, cạnh đi vào]. */
const RELATION_VI = {
    about: ['Có trong bài', 'Bài học về chủ đề này'],
    explains: ['Khái niệm trong bài', 'Bài giảng giải'],
    prerequisite: ['Học tiếp', 'Nên biết trước'],
    partOf: ['Thuộc', 'Gồm'],
    orbits: ['Quay quanh', 'Quay quanh nó'],
    visitedBy: ['Tàu đã ghé thăm', 'Đã ghé thăm'],
    mentions: ['Nhắc tới', 'Được thảo luận'],
    illustrates: ['Minh hoạ khái niệm', 'Thấy được ở'],
    relatedTo: ['Liên quan', 'Liên quan'],
};
exports.GROUP_ORDER = [
    'article',
    'anchor',
    'lesson',
    'concept',
    'entity',
    'small-body',
    'event',
    'post',
    'path',
    'constellation',
    'stage',
];
exports.GROUP_LABEL_VI = {
    article: 'Bách khoa',
    anchor: 'Địa danh trên bề mặt',
    lesson: 'Bài học',
    concept: 'Khái niệm',
    entity: 'Thiên thể & tàu vũ trụ',
    'small-body': 'Tiểu hành tinh & sao chổi',
    event: 'Sự kiện bầu trời',
    post: 'Thảo luận',
    path: 'Lộ trình',
    constellation: 'Chòm sao',
    stage: 'Lịch sử Trái Đất',
};
const SOURCE_RANK = { cms: 0, scene: 1, curated: 2, derived: 3, 'ai-suggested': 4 };
function edgeKey(e) {
    if (e.type === 'relatedTo') {
        const [a, b] = e.from < e.to ? [e.from, e.to] : [e.to, e.from];
        return `${a}|${b}|relatedTo`;
    }
    return `${e.from}|${e.to}|${e.type}`;
}
/** Gộp node (node sau bổ sung trường còn thiếu) và cạnh (giữ nguồn mạnh nhất, trọng số lớn nhất). */
function buildKnowledgeGraph(input, opts = {}) {
    const nodes = new Map();
    for (const node of input.nodes) {
        const parsed = (0, urn_1.parseUrn)(node.urn);
        if (!parsed)
            continue;
        const prev = nodes.get(parsed.urn);
        nodes.set(parsed.urn, prev ? { ...node, ...prev, aliases: mergeAliases(prev.aliases, node.aliases) } : { ...node, urn: parsed.urn, kind: parsed.kind });
    }
    const unique = new Map();
    const dangling = [];
    for (const raw of input.edges) {
        if (!raw || raw.from === raw.to)
            continue;
        if (!opts.includeUnreviewed && raw.reviewed === false)
            continue;
        if (!nodes.has(raw.from) || !nodes.has(raw.to)) {
            dangling.push(raw);
            continue;
        }
        const key = edgeKey(raw);
        const prev = unique.get(key);
        if (!prev) {
            unique.set(key, { ...raw });
            continue;
        }
        if (SOURCE_RANK[raw.source] < SOURCE_RANK[prev.source])
            prev.source = raw.source;
        prev.weight = Math.max(prev.weight, raw.weight);
    }
    const adjacency = new Map();
    const push = (urnKey, adj) => {
        const list = adjacency.get(urnKey);
        if (list)
            list.push(adj);
        else
            adjacency.set(urnKey, [adj]);
    };
    for (const edge of unique.values()) {
        push(edge.from, { edge, dir: 'out' });
        push(edge.to, { edge, dir: 'in' });
    }
    return { nodes, adjacency, edgeCount: unique.size, dangling };
}
function mergeAliases(a, b) {
    if (!a?.length)
        return b;
    if (!b?.length)
        return a;
    return [...new Set([...a, ...b])];
}
function nodeHref(node) {
    return node.href ?? (0, urn_1.defaultUrnHref)(node.urn);
}
function publicNode(node) {
    return { urn: node.urn, kind: node.kind, title: node.title, subtitle: node.subtitle, href: nodeHref(node) };
}
function getNeighbors(index, rawUrn, opts = {}) {
    const parsed = (0, urn_1.parseUrn)(rawUrn);
    const center = parsed ? index.nodes.get(parsed.urn) : undefined;
    if (!parsed || !center)
        return { node: null, groups: [] };
    const limit = Math.max(1, Math.min(50, opts.limitPerGroup ?? 8));
    const kindFilter = opts.kinds?.length ? new Set(opts.kinds) : null;
    const typeFilter = opts.types?.length ? new Set(opts.types) : null;
    const best = new Map();
    const consider = (item) => {
        if (kindFilter && !kindFilter.has(item.kind))
            return;
        const prev = best.get(item.urn);
        if (!prev || item.score > prev.score)
            best.set(item.urn, item);
    };
    for (const { edge, dir } of index.adjacency.get(center.urn) ?? []) {
        if (typeFilter && !typeFilter.has(edge.type))
            continue;
        const other = index.nodes.get(dir === 'out' ? edge.to : edge.from);
        if (!other)
            continue;
        consider({
            ...publicNode(other),
            type: edge.type,
            direction: dir,
            relationVi: RELATION_VI[edge.type][dir === 'out' ? 0 : 1],
            source: edge.source,
            score: round3(edge.weight * SOURCE_FACTOR[edge.source]),
        });
    }
    // Thiên thể / sự kiện / thảo luận ít bài học trực tiếp → gợi ý bài dạy cùng khái niệm.
    const expand = opts.expandViaConcepts !== false && center.kind !== 'concept' && center.kind !== 'lesson';
    if (expand && (!kindFilter || kindFilter.has('lesson'))) {
        const directLessons = [...best.values()].filter((i) => i.kind === 'lesson').length;
        if (directLessons < limit) {
            const concepts = [...best.values()].filter((i) => i.kind === 'concept' && !i.inferred);
            for (const concept of concepts) {
                const explainers = (index.adjacency.get(concept.urn) ?? []).filter((a) => a.edge.type === 'explains' && a.dir === 'in');
                // Khái niệm càng ít bài dạy càng đặc trưng → gợi ý càng mạnh.
                const specificity = 1 / Math.sqrt(Math.max(1, explainers.length));
                for (const { edge } of explainers) {
                    const lesson = index.nodes.get(edge.from);
                    if (!lesson || lesson.urn === center.urn || best.has(lesson.urn))
                        continue;
                    consider({
                        ...publicNode(lesson),
                        type: 'explains',
                        direction: 'in',
                        relationVi: `Cùng khái niệm: ${concept.title}`,
                        source: 'derived',
                        score: round3(0.45 * concept.score * edge.weight * specificity),
                        inferred: true,
                    });
                }
            }
        }
    }
    const byKind = new Map();
    for (const item of best.values()) {
        const list = byKind.get(item.kind);
        if (list)
            list.push(item);
        else
            byKind.set(item.kind, [item]);
    }
    const groups = [];
    for (const kind of exports.GROUP_ORDER) {
        const items = byKind.get(kind);
        if (!items?.length)
            continue;
        items.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'vi'));
        groups.push({ kind, labelVi: exports.GROUP_LABEL_VI[kind], total: items.length, items: items.slice(0, limit) });
    }
    return { node: publicNode(center), groups };
}
function round3(n) {
    return Math.round(n * 1000) / 1000;
}
/** Bỏ dấu tiếng Việt + chữ thường, để "sao tho" khớp "Sao Thổ". */
function foldSearchText(s) {
    return String(s || '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[_\-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function textScore(text, q) {
    if (!text)
        return 0;
    if (text === q)
        return 100;
    if (text.startsWith(q))
        return 70;
    if (text.includes(` ${q}`))
        return 50;
    if (text.includes(q))
        return 25;
    return 0;
}
function searchGraph(index, query, opts = {}) {
    const q = foldSearchText(query);
    if (q.length < 2)
        return [];
    const kindFilter = opts.kinds?.length ? new Set(opts.kinds) : null;
    const hits = [];
    for (const node of index.nodes.values()) {
        if (kindFilter && !kindFilter.has(node.kind))
            continue;
        let score = textScore(foldSearchText(node.title), q);
        for (const alias of node.aliases ?? [])
            score = Math.max(score, textScore(foldSearchText(alias), q) - 5);
        if (!score)
            continue;
        const degree = index.adjacency.get(node.urn)?.length ?? 0;
        hits.push({ ...publicNode(node), score: score + Math.min(10, Math.sqrt(degree)) });
    }
    hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'vi'));
    return hits.slice(0, Math.max(1, Math.min(100, opts.limit ?? 20)));
}
function graphStats(index) {
    const nodesByKind = {};
    for (const node of index.nodes.values())
        nodesByKind[node.kind] = (nodesByKind[node.kind] ?? 0) + 1;
    const edgesByType = {};
    const seen = new Set();
    for (const list of index.adjacency.values()) {
        for (const { edge } of list) {
            if (seen.has(edge))
                continue;
            seen.add(edge);
            edgesByType[edge.type] = (edgesByType[edge.type] ?? 0) + 1;
        }
    }
    const isolated = [...index.nodes.keys()].filter((k) => !index.adjacency.has(k));
    return {
        nodeCount: index.nodes.size,
        edgeCount: index.edgeCount,
        nodesByKind,
        edgesByType,
        isolatedCount: isolated.length,
        danglingCount: index.dangling.length,
    };
}
/** Snapshot gọn để client dùng khi API không có (bỏ trường mặc định). */
function toGraphSnapshot(index, builtAt = new Date().toISOString()) {
    const edges = [];
    const seen = new Set();
    for (const list of index.adjacency.values()) {
        for (const { edge } of list) {
            if (seen.has(edge))
                continue;
            seen.add(edge);
            edges.push(edge);
        }
    }
    return { version: 1, builtAt, nodes: [...index.nodes.values()], edges };
}
function encodeCompactSnapshot(snapshot) {
    const idx = new Map();
    const nodes = snapshot.nodes.map((n, i) => {
        idx.set(n.urn, i);
        return [n.urn, n.title, n.subtitle ?? null, n.href ?? null, n.aliases?.length ? n.aliases : null];
    });
    const edges = [];
    for (const e of snapshot.edges) {
        const a = idx.get(e.from);
        const b = idx.get(e.to);
        if (a == null || b == null || e.reviewed === false)
            continue;
        edges.push([a, b, exports.EDGE_TYPES.indexOf(e.type), exports.EDGE_SOURCES.indexOf(e.source), Math.round(e.weight * 100)]);
    }
    return { v: 1, builtAt: snapshot.builtAt, types: exports.EDGE_TYPES, sources: exports.EDGE_SOURCES, nodes, edges };
}
function decodeCompactSnapshot(compact) {
    const nodes = [];
    for (const [u, title, subtitle, href, aliases] of compact.nodes) {
        const parsed = (0, urn_1.parseUrn)(u);
        if (!parsed)
            continue;
        nodes.push({
            urn: parsed.urn,
            kind: parsed.kind,
            title,
            ...(subtitle ? { subtitle } : {}),
            ...(href ? { href } : {}),
            ...(aliases ? { aliases } : {}),
        });
    }
    const edges = [];
    for (const [a, b, t, s, w] of compact.edges) {
        const from = compact.nodes[a]?.[0];
        const to = compact.nodes[b]?.[0];
        const type = compact.types[t];
        const source = compact.sources[s];
        if (!from || !to || !exports.EDGE_TYPES.includes(type) || !exports.EDGE_SOURCES.includes(source))
            continue;
        edges.push({ from, to, type, source, weight: w / 100, reviewed: true });
    }
    return { version: 1, builtAt: compact.builtAt, nodes, edges };
}
