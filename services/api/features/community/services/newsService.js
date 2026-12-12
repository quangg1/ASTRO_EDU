const forumRepository = require('../repositories/forumRepository');
const postRepository = require('../repositories/postRepository');
const { buildForumPostFilter } = require('../lib/postListQuery');
const { NEWS_TOPICS } = require('../constants/newsTopics');

const EMPTY_HINT = 'Chưa có tin thiên văn. Chạy: npm run crawl-news';

/** Chỉ bài crawl từ RSS mới là "tin" — bài người dùng viết không lọt vào đây. */
function newsFilter(forum, query) {
  return { ...buildForumPostFilter(forum, query), isCrawled: true };
}

async function listNewsCategories() {
  const forum = await forumRepository.findNewsForum();
  if (!forum) return [];
  const categories = await postRepository.listRssCategories(forum._id);
  return categories.filter(Boolean).sort((a, b) => a.localeCompare(b, 'en'));
}

/**
 * Chủ đề tin (nhãn tiếng Việt) kèm số bài — theo thứ tự cố định của taxonomy,
 * bỏ chủ đề chưa có bài.
 */
async function listNewsTopics() {
  const forum = await forumRepository.findNewsForum();
  if (!forum) return [];
  const counts = await postRepository.countNewsTopics(forum._id);
  const byKey = new Map(counts.map((c) => [c.key, c.count]));
  return NEWS_TOPICS.map((t) => ({ key: t.key, label: t.label, count: byKey.get(t.key) || 0 })).filter(
    (t) => t.count > 0,
  );
}

async function listNews({ query }) {
  const forum = await forumRepository.findNewsForum();
  if (!forum) return { data: [], total: 0, message: EMPTY_HINT };

  const { page, limit, sort } = query;
  const filter = newsFilter(forum, query);

  const [data, total] = await Promise.all([
    postRepository.listPage(filter, { sort, skip: (page - 1) * limit, limit, news: true }),
    postRepository.count(filter),
  ]);

  return { data, total, page, limit };
}

module.exports = { listNewsCategories, listNewsTopics, listNews };
