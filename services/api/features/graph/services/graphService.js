const fs = require('fs');
const path = require('path');
const {
  EDGE_TYPES,
  URN_KINDS,
  getNeighbors,
  graphStats,
  parseUrn,
  searchGraph,
  toGraphSnapshot,
} = require('@galaxies/contracts');
const { AppError } = require('../../../shared/errors');
const conceptService = require('../../concepts/services/conceptService');
const learningPathContent = require('../../learning-path/services/learningPathContentService');
const courseSceneLessons = require('../../courses/services/courseSceneLessonService');
const catalogService = require('../../content3d/services/showcaseCatalogService');
const astronomyEvents = require('../../astronomy-calendar/services/astronomyEventService');
const communityRead = require('../../community/services/communityReadService');
const encyclopedia = require('../../encyclopedia/services/encyclopediaService');
const surfaceAnchors = require('../../anchors/services/anchorService');
const { knowledgeEdgeRepository } = require('../repositories/knowledgeEdgeRepository');
const { buildGraphFromSources } = require('../lib/buildGraphFromSources');

const DATA_DIR = path.join(__dirname, '../../../data');
const CACHE_MS = 5 * 60 * 1000;

const readJsonSafe = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  } catch {
    return fallback;
  }
};

/** Mỗi nguồn hỏng chỉ làm mất phần của nó, không làm sập cả đồ thị. */
async function safe(label, fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    if (!(err instanceof AppError && err.status === 404)) {
      console.warn(`[graph] nguồn "${label}" lỗi:`, err?.message || err);
    }
    return fallback;
  }
}

async function loadSources() {
  const [concepts, published, bundle, courseLessons, events, posts, storedEdges, articles, anchors] = await Promise.all([
    safe('concepts', () => conceptService.listPublishedConcepts(), []),
    safe('learning-path', () => learningPathContent.getPublishedPath({ userRole: null }), { modules: [] }),
    safe('catalog', () => catalogService.getBundle(), null),
    safe('course-lessons', () => courseSceneLessons.listPublishedSceneLessons(), []),
    safe('events', () => astronomyEvents.listUpcomingPublished({ limit: 60 }), []),
    safe('posts', () => communityRead.listLessonDiscussionPosts({ limit: 2000 }), []),
    safe('edges', () => knowledgeEdgeRepository.listAll(), []),
    safe('encyclopedia', () => encyclopedia.listForGraph(), []),
    safe('anchors', () => surfaceAnchors.listAllPublished(), []),
  ]);
  // Catalog chưa seed trong DB thì dùng bản sao gọn trong repo (client cũng dựng cảnh từ bản này).
  const entities = bundle?.catalog?.length
    ? bundle.catalog
    : readJsonSafe('graph/catalogEntities.json', { entities: [] }).entities;
  return {
    concepts,
    modules: published.modules || [],
    entities,
    entityHints: readJsonSafe('showcaseEntityConceptHints.json', { hints: {} }).hints || {},
    courseLessons,
    events: (events || []).map((e) => ({
      eventId: e.eventId,
      titleVi: e.titleVi,
      type: e.type,
      exploreView: e.exploreView,
      exploreTarget: e.exploreTarget,
      peakAt: e.peakAt,
      startAt: e.startAt,
    })),
    posts,
    storedEdges,
    articles,
    anchors,
  };
}

let cache = { index: null, builtAt: 0, pending: null };

async function getIndex() {
  if (cache.index && Date.now() - cache.builtAt < CACHE_MS) return cache.index;
  if (!cache.pending) {
    cache.pending = loadSources()
      .then((sources) => {
        cache = { index: buildGraphFromSources(sources), builtAt: Date.now(), pending: null };
        return cache.index;
      })
      .catch((err) => {
        cache.pending = null;
        throw err;
      });
  }
  // Đang dựng lại mà đã có bản cũ thì trả bản cũ ngay.
  return cache.index || cache.pending;
}

function invalidate() {
  cache = { index: cache.index, builtAt: 0, pending: null };
}

function parseList(raw, allowed) {
  if (!raw) return undefined;
  const set = new Set(allowed);
  const list = String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter((s) => set.has(s));
  return list.length ? list : undefined;
}

function requireUrn(raw) {
  const parsed = parseUrn(raw);
  if (!parsed) throw AppError.badRequest('URN không hợp lệ');
  return parsed.urn;
}

async function neighbors({ urn, kinds, types, limit }) {
  const index = await getIndex();
  const result = getNeighbors(index, requireUrn(urn), {
    kinds: parseList(kinds, URN_KINDS),
    types: parseList(types, EDGE_TYPES),
    limitPerGroup: Number(limit) || 8,
  });
  if (!result.node) throw AppError.notFound('Không có node này trong đồ thị');
  return result;
}

async function search({ q, kinds, limit }) {
  const index = await getIndex();
  return searchGraph(index, String(q || '').slice(0, 120), {
    kinds: parseList(kinds, URN_KINDS),
    limit: Number(limit) || 20,
  });
}

async function stats() {
  const index = await getIndex();
  return { ...graphStats(index), builtAt: new Date(cache.builtAt || Date.now()).toISOString() };
}

async function snapshot() {
  return toGraphSnapshot(await getIndex());
}

async function listEdgesTouching(urn) {
  return knowledgeEdgeRepository.listTouching(requireUrn(urn));
}

async function addEdge(input, { userId } = {}) {
  const from = requireUrn(input?.from);
  const to = requireUrn(input?.to);
  if (from === to) throw AppError.badRequest('Cạnh phải nối hai node khác nhau');
  if (!EDGE_TYPES.includes(input?.type)) throw AppError.badRequest('Loại cạnh không hợp lệ');
  const source = input?.source === 'ai-suggested' ? 'ai-suggested' : 'cms';
  const weight = Math.max(0, Math.min(1, Number(input?.weight ?? 1)));
  const reviewed = source === 'cms' ? true : input?.reviewed === true;
  const edge = await knowledgeEdgeRepository.upsertEdge({
    from,
    to,
    type: input.type,
    source,
    weight,
    reviewed,
    createdBy: userId ? String(userId) : null,
  });
  invalidate();
  return edge;
}

async function removeEdge(input) {
  const res = await knowledgeEdgeRepository.removeEdge({
    from: requireUrn(input?.from),
    to: requireUrn(input?.to),
    type: String(input?.type || ''),
  });
  invalidate();
  return { deleted: res?.deletedCount ?? 0 };
}

module.exports = {
  neighbors,
  search,
  stats,
  snapshot,
  listEdgesTouching,
  addEdge,
  removeEdge,
  invalidate,
  /** test */
  _loadSources: loadSources,
};
