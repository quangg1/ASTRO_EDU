const {
  buildKnowledgeGraph,
  matchConceptHints,
  mergeProjections,
  projectAnchors,
  projectArticles,
  projectCalendarEvents,
  projectCatalog,
  projectConcepts,
  projectCourseLessons,
  projectLearningPath,
  projectPosts,
  projectStoredEdges,
} = require('@galaxies/contracts');

/**
 * Hàm thuần: nguồn dữ liệu đã nạp → chỉ mục đồ thị. Service lo nạp; test và script gọi thẳng.
 *
 * @param {object} sources
 * @param {object[]} [sources.concepts]
 * @param {object[]} [sources.modules]        — lộ trình đã publish
 * @param {object[]} [sources.entities]       — catalog 3D
 * @param {Record<string,string[]>} [sources.entityHints] — entityId → từ khóa (showcaseEntityConceptHints.json)
 * @param {object[]} [sources.courseLessons]
 * @param {object[]} [sources.events]
 * @param {object[]} [sources.posts]
 * @param {object[]} [sources.storedEdges]    — KnowledgeEdge trong DB
 * @param {object[]} [sources.articles]       — bài bách khoa đã publish
 * @param {object[]} [sources.anchors]        — điểm neo bề mặt đã publish
 * @param {{ includeUnreviewed?: boolean }} [opts]
 */
function buildGraphFromSources(sources, opts = {}) {
  const concepts = sources.concepts || [];
  const hints = matchConceptHints(sources.entityHints || {}, concepts);
  const projection = mergeProjections(
    projectConcepts(concepts),
    projectLearningPath(sources.modules || []),
    projectCatalog(sources.entities || [], { hints }),
    projectCourseLessons(sources.courseLessons || []),
    projectCalendarEvents(sources.events || []),
    projectPosts(sources.posts || []),
    projectArticles(sources.articles || []),
    projectAnchors(sources.anchors || []),
    projectStoredEdges(sources.storedEdges || []),
  );
  return buildKnowledgeGraph(projection, opts);
}

module.exports = { buildGraphFromSources };
