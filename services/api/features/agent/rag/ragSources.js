/**
 * Gom tài liệu cho RAG từ Mongo. Mỗi tài liệu → nhiều đoạn (chunk) có tiêu đề, mục, link.
 * Nguồn: bài lộ trình (từng MỤC), khái niệm, bách khoa Hệ Mặt Trời, sự kiện thiên văn, bài cộng đồng/tin.
 */
const { chunkText, stripHtml } = require('./ragChunker');

/** @typedef {{ sourceType: string, sourceId: string, title: string, section: string, href: string|null, text: string, meta?: object }} RagDoc */

function lessonHref(moduleId, nodeId, lessonId) {
  return `/tutorial/${encodeURIComponent(moduleId)}/${encodeURIComponent(nodeId)}/${encodeURIComponent(lessonId)}`;
}

/** @returns {Promise<RagDoc[]>} */
async function lessonDocs() {
  const { getMainCurriculum } = require('../../learning-path/services/learningPathQueryService');
  const { collectLpLessons } = require('../../learning-path/lib/collectLpLessons');
  const doc = await getMainCurriculum();
  const out = [];
  for (const { mod, node, lesson, depth } of collectLpLessons(doc)) {
    const id = String(lesson?.id || '').trim();
    if (!id) continue;
    const title = lesson.titleVi || lesson.title || id;
    const href = lessonHref(mod.id, node.id, id);
    const meta = { moduleId: mod.id, nodeId: node.id, lessonId: id, depth: depth || null };
    if (lesson.body) out.push({ sourceType: 'lesson', sourceId: id, title, section: 'Mở đầu', href, text: lesson.body, meta });
    for (const s of lesson.sections || []) {
      const body = [s?.body, s?.text, s?.content, Array.isArray(s?.items) ? s.items.map((x) => (typeof x === 'string' ? `• ${x}` : x?.text || x?.title || '')).join('\n') : '']
        .filter(Boolean)
        .join('\n\n');
      if (!stripHtml(body)) continue;
      const anchor = s?.id ? `#${encodeURIComponent(s.id)}` : '';
      out.push({
        sourceType: 'lesson',
        sourceId: id,
        title,
        section: s?.title || s?.subtitle || '',
        href: href + anchor,
        text: body,
        meta: { ...meta, sectionId: s?.id || null },
      });
    }
  }
  return out;
}

async function conceptDocs() {
  const { listPublishedConcepts } = require('../../concepts/services/conceptService');
  const rows = await listPublishedConcepts();
  return rows
    .filter((c) => c.explanation)
    .map((c) => ({
      sourceType: 'concept',
      sourceId: c.id,
      title: c.title || c.id,
      section: [c.domain, c.subdomain].filter(Boolean).join(' › '),
      href: null,
      text: [c.explanation, ...(c.examples || []).map((e) => `Ví dụ: ${e}`), c.aliases?.length ? `Tên khác: ${c.aliases.join(', ')}` : '']
        .filter(Boolean)
        .join('\n\n'),
      meta: { conceptId: c.id },
    }));
}

async function encyclopediaDocs() {
  const encyclopedia = require('../../encyclopedia/services/encyclopediaService');
  const { items } = await encyclopedia.list();
  const out = [];
  for (const it of items || []) {
    const a = await encyclopedia.get(it.id).then((r) => r.article).catch(() => null);
    if (!a) continue;
    const href = `/explore?view=solar&entity=${encodeURIComponent(a.id)}`;
    out.push({ sourceType: 'encyclopedia', sourceId: a.id, title: a.titleVi, section: 'Tổng quan', href, text: [a.kickerVi, a.leadVi].filter(Boolean).join('\n\n'), meta: {} });
    const levels = a.sections && typeof a.sections === 'object' ? a.sections : {};
    for (const [level, secs] of Object.entries(levels)) {
      for (const s of Array.isArray(secs) ? secs : []) {
        const text = (s.paragraphs || []).join('\n\n');
        if (text) out.push({ sourceType: 'encyclopedia', sourceId: a.id, title: a.titleVi, section: s.heading || level, href, text, meta: { level } });
      }
    }
  }
  return out;
}

async function calendarDocs() {
  const { listUpcomingPublished } = require('../../astronomy-calendar/services/astronomyEventService');
  const rows = await listUpcomingPublished({ now: new Date(Date.now() - 30 * 86400000), limit: 400 });
  return rows.map((e) => ({
    sourceType: 'event',
    sourceId: e.eventId,
    title: e.titleVi,
    section: [e.typeLabelVi, e.startAt ? new Date(e.startAt).toISOString().slice(0, 10) : ''].filter(Boolean).join(' · '),
    href: `/calendar?event=${encodeURIComponent(e.eventId)}`,
    text: [e.summaryVi, e.descriptionVi, e.observationTipsVi ? `Cách quan sát: ${e.observationTipsVi}` : '', e.visibilityLabelVi].filter(Boolean).join('\n\n'),
    meta: { startAt: e.startAt, endAt: e.endAt },
  }));
}

async function communityDocs() {
  const { listPostsForRagIndex } = require('../../community/services/communityReadService');
  const { posts } = await listPostsForRagIndex({
    discussionLimit: Number(process.env.RAG_COMMUNITY_MAX_POSTS || 300),
    newsLimit: Number(process.env.RAG_NEWS_MAX_POSTS || 200),
  });
  return posts.map((p) => ({
    sourceType: 'community',
    sourceId: String(p._id),
    title: p.title || '',
    section: p.sourceName || p.contextTitle || '',
    href: `/community/post/${p._id}`,
    text: p.content || '',
    meta: { kind: p?.isCrawled || p?.isExternalArticle ? 'news' : 'discussion' },
  }));
}

const SOURCE_LOADERS = {
  lesson: lessonDocs,
  concept: conceptDocs,
  encyclopedia: encyclopediaDocs,
  event: calendarDocs,
  community: communityDocs,
};

/** Tài liệu → đoạn (đã chia), id ổn định theo nguồn + thứ tự. */
function docsToChunks(docs) {
  const out = [];
  const counters = new Map();
  for (const d of docs) {
    for (const piece of chunkText(d.text)) {
      const key = `${d.sourceType}:${d.sourceId}`;
      const n = counters.get(key) || 0;
      counters.set(key, n + 1);
      out.push({ ...d, id: `${key}:${n}`, content: piece });
    }
  }
  return out;
}

module.exports = { SOURCE_LOADERS, docsToChunks };
