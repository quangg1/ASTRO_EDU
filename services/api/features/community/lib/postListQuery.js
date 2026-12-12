const { escapeRegex } = require('../../../shared/escapeRegex');
const { isNewsForum } = require('../constants/forumCatalog');

const MIN_QUERY_LEN = 2;

/** Tin RSS: từ khóa có thể nằm trong tiêu đề/tóm tắt tiếng Việt hoặc bản gốc (credit NASA trong content). */
function titleOrContentMatch(qStr) {
  const re = new RegExp(escapeRegex(qStr), 'i');
  return { $or: [{ title: re }, { titleVi: re }, { summaryVi: re }, { content: re }] };
}

function normalizeQueryString(q) {
  const s = typeof q === 'string' ? q.trim() : '';
  return s.length >= MIN_QUERY_LEN ? s : '';
}

/** Khóa chủ đề tin (planets, stars…) — chỉ chấp nhận chữ thường/gạch nối. */
function normalizeTopic(raw) {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return /^[a-z][a-z-]{1,30}$/.test(s) ? s : '';
}

function categoryMatch(cat) {
  return { rssCategories: new RegExp(`^${escapeRegex(cat)}$`, 'i') };
}

/**
 * Filter danh sách bài theo loại forum — tin vs thảo luận tách logic chuyên biệt.
 */
function buildForumPostFilter(forum, query = {}, viewerRole = null, viewerDoc = null) {
  const base = { forumId: forum._id };
  const { publicVisibilityFilter } = require('./moderationAccess');
  const vis = publicVisibilityFilter(viewerRole, viewerDoc);
  if (vis.isHidden) {
    base.isHidden = vis.isHidden;
  }
  const qStr = normalizeQueryString(query.q);
  const cat = typeof query.category === 'string' ? query.category.trim() : '';
  const topic = normalizeTopic(query.topic);
  const tag = typeof query.tag === 'string' ? query.tag.trim().toLowerCase() : '';
  const courseSlug = typeof query.courseSlug === 'string' ? query.courseSlug.trim() : '';
  const lessonSlug = typeof query.lessonSlug === 'string' ? query.lessonSlug.trim() : '';
  const pathSource = typeof query.pathSource === 'string' ? query.pathSource.trim() : '';
  const learningLessonId =
    typeof query.learningLessonId === 'string' ? query.learningLessonId.trim() : '';

  const extra = [];

  if (isNewsForum(forum)) {
    if (topic) {
      extra.push({ topics: topic });
    }
    if (cat) {
      extra.push(categoryMatch(cat));
    }
    if (qStr) {
      extra.push(titleOrContentMatch(qStr));
    }
  } else {
    if (tag) {
      extra.push({ tags: tag });
    }
    if (pathSource === 'course' || pathSource === 'learning-path') {
      extra.push({ pathSource });
    }
    if (courseSlug) {
      extra.push({ courseSlug });
    }
    if (lessonSlug) {
      extra.push({ lessonSlug });
    }
    if (learningLessonId) {
      extra.push({ learningLessonId });
    }
    if (qStr) {
      const re = new RegExp(escapeRegex(qStr), 'i');
      extra.push({ $or: [{ title: re }, { content: re }] });
    }
  }

  if (extra.length === 0) return base;
  if (extra.length === 1) return { ...base, ...extra[0] };
  return { ...base, $and: extra };
}

/**
 * Tìm toàn cộng đồng — scope: news | discussion | all
 */
function buildGlobalSearchFilter({
  forumIds,
  scope,
  q,
  tag,
  category,
  topic,
  viewerRole = null,
  viewerDoc = null,
}) {
  const qStr = normalizeQueryString(q);
  const cat = typeof category === 'string' ? category.trim() : '';
  const topicKey = normalizeTopic(topic);
  const tagNorm = typeof tag === 'string' ? tag.trim().toLowerCase() : '';
  const { publicVisibilityFilter } = require('./moderationAccess');

  const filter = { forumId: { $in: forumIds }, ...publicVisibilityFilter(viewerRole, viewerDoc) };
  const extra = [];

  if (scope === 'news') {
    if (cat) extra.push(categoryMatch(cat));
    if (topicKey) extra.push({ topics: topicKey });
    if (qStr) extra.push(titleOrContentMatch(qStr));
  } else if (scope === 'discussion') {
    if (tagNorm) extra.push({ tags: tagNorm });
    if (qStr) {
      const re = new RegExp(escapeRegex(qStr), 'i');
      extra.push({ $or: [{ title: re }, { content: re }] });
    }
  } else {
    if (tagNorm) extra.push({ tags: tagNorm });
    if (cat) extra.push(categoryMatch(cat));
    if (topicKey) extra.push({ topics: topicKey });
    // Gồm cả tiêu đề/tóm tắt tiếng Việt của tin (thảo luận không có các trường này).
    if (qStr) extra.push(titleOrContentMatch(qStr));
  }

  if (extra.length === 0) return filter;
  if (extra.length === 1) return { ...filter, ...extra[0] };
  return { ...filter, $and: extra };
}

module.exports = {
  MIN_QUERY_LEN,
  normalizeQueryString,
  normalizeTopic,
  buildForumPostFilter,
  buildGlobalSearchFilter,
};
