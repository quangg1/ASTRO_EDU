const { AppError } = require('../../../shared/errors');
const {
  applyLearningPathLearnerPolicy,
} = require('../../../shared/security/learnerContentPolicy');
const { listConceptIds } = require('../../concepts/services/conceptService');
const { learningPathRepository } = require('../repositories/learningPathRepository');
const {
  normalizeModules,
  validateModulesByConceptIds,
  normalizeEmbeddedConcepts,
} = require('../lib/learningPathNormalize');

const MISSING = () =>
  new AppError(404, 'LEARNING_PATH_MISSING', 'Chưa có dữ liệu lộ trình');

/** Chỉ admin được xem đáp án; người học nhận bản đã lược bỏ. */
/**
 * Bộ đệm lộ trình (tài liệu ~3 MB trên Atlas): trước đây mỗi request đều kéo nguyên tài liệu qua mạng
 * (~1 s) — kể cả learning-links của Khám phá / Bầu trời. Xoá khi lưu trong Studio; tự hết hạn sau 60 s
 * (script apply-db ghi thẳng vào DB).
 */
const PATH_CACHE_TTL_MS = 60_000;
let pathCache = null; // { at, doc, published: { learner, admin }, outline: { learner, admin } }

async function loadMainDocCached() {
  if (pathCache && Date.now() - pathCache.at < PATH_CACHE_TTL_MS) return pathCache;
  const doc = await learningPathRepository.findMain();
  pathCache = { at: Date.now(), doc, published: {}, outline: {} };
  return pathCache;
}

function invalidatePublishedPathCache() {
  pathCache = null;
}

/** Bản rút gọn cho Khám phá / dashboard / mục lục: bỏ thân bài, giữ cấu trúc + khái niệm. */
function toOutline(path) {
  return {
    ...path,
    modules: (path.modules || []).map((m) => ({
      ...m,
      nodes: (m.nodes || []).map((n) => {
        const depths = {};
        for (const [k, list] of Object.entries(n.depths || {})) {
          depths[k] = (list || []).map((lesson) => {
            const { sections: _s, body: _b, recallQuiz, conceptAnchors, ...rest } = lesson || {};
            return {
              ...rest,
              // Liên kết thiên thể ↔ bài cần conceptId của anchor (không cần đoạn văn).
              conceptAnchors: (conceptAnchors || []).map((x) => ({ conceptId: x?.conceptId })).filter((x) => x.conceptId),
              recallQuizCount: Array.isArray(recallQuiz) ? recallQuiz.length : 0,
            };
          });
        }
        return { ...n, depths };
      }),
    })),
  };
}

async function getPublishedPath({ userRole, outline = false }) {
  const cache = await loadMainDocCached();
  const doc = cache.doc;
  if (!doc) throw MISSING();
  if (!doc.published) {
    throw new AppError(404, 'LEARNING_PATH_UNAVAILABLE', 'Lộ trình chưa khả dụng');
  }
  const key = userRole === 'admin' ? 'admin' : 'learner';
  if (!cache.published[key]) {
    cache.published[key] = applyLearningPathLearnerPolicy(
      { modules: doc.modules || [], concepts: doc.concepts || [] },
      { includeQuizSecrets: key === 'admin' },
    );
  }
  if (!outline) return cache.published[key];
  if (!cache.outline[key]) cache.outline[key] = toOutline(cache.published[key]);
  return cache.outline[key];
}

async function getPathForEditor() {
  const doc = await learningPathRepository.findMain();
  if (!doc) throw MISSING();
  return {
    modules: doc.modules || [],
    concepts: doc.concepts || [],
    published: doc.published,
  };
}

/** Nội dung bài đổi thì chỉ mục RAG của trợ giảng cũng phải dựng lại. */
function scheduleRagReindex() {
  try {
    // Nạp muộn: agent là feature tùy chọn, thiếu nó cũng không được chặn lưu bài.
    const { scheduleReindexAllLessons } = require('../../agent/services/ragIndexService');
    scheduleReindexAllLessons();
  } catch (err) {
    console.warn('LP save: RAG reindex schedule skipped:', err.message);
  }
}

async function savePath({ modules, concepts, published }) {
  const { modules: normalized, invalidSectionCount } = normalizeModules(modules);
  const embeddedConcepts = Array.isArray(concepts) ? normalizeEmbeddedConcepts(concepts) : null;

  const conceptIdSet = new Set(await listConceptIds());
  const { modules: validatedModules, invalidConceptIds } = validateModulesByConceptIds(
    normalized,
    conceptIdSet,
  );
  const nextPublished = typeof published === 'boolean' ? published : true;

  let doc = await learningPathRepository.findMainDoc();
  if (!doc) {
    doc = learningPathRepository.createMain({
      modules: validatedModules,
      concepts: embeddedConcepts ?? [],
      published: nextPublished,
    });
  } else {
    doc.modules = validatedModules;
    doc.markModified('modules');
    if (embeddedConcepts !== null) {
      doc.concepts = embeddedConcepts;
      doc.markModified('concepts');
    }
    doc.published = nextPublished;
  }
  await doc.save();

  scheduleRagReindex();

  const fresh = await learningPathRepository.findMain();
  invalidatePublishedPathCache();
  return {
    modules: fresh?.modules || [],
    concepts: fresh?.concepts || [],
    published: fresh?.published ?? true,
    invalidConceptIds,
    invalidSectionCount,
  };
}

module.exports = { getPublishedPath, getPathForEditor, savePath, invalidatePublishedPathCache, toOutline };
