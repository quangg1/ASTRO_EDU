/**
 * Lớp tiếng Việt cho tin crawl ("Tóm tắt tự động").
 *
 * Idempotent: chỉ xử lý tin có viStatus ≠ 'done' và viAttempts < MAX_ATTEMPTS, nên
 * chạy lại sau mỗi lần crawl sẽ tự bù tin cũ / tin lỗi mạng. Lỗi model → giữ tiếng
 * Anh (title/content gốc không bao giờ bị ghi đè), tăng viAttempts.
 */
const postRepository = require('../repositories/postRepository');
const { summarizeNewsBatchVi } = require('../../../lib/ai/tasks/summarizeNewsVi');
const { isNeonGatewayConfigured } = require('../../../lib/ai/chatCompletion');
const { NEWS_TOPICS, normalizeTopicKeys, guessTopicsFromText } = require('../constants/newsTopics');
const { htmlToText, cleanNewsText, cleanSourceTitle } = require('../lib/newsExtract');
const { sourceForArticleUrl } = require('../constants/newsSources');

const MAX_ATTEMPTS = 3;

function envInt(name, fallback, min, max) {
  const n = parseInt(process.env[name] ?? '', 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Bật mặc định khi có Neon gateway hoặc Groq; NEWS_AI_ENABLED=false để tắt hẳn. */
function isNewsLocalizationEnabled() {
  if (String(process.env.NEWS_AI_ENABLED || 'true').toLowerCase() === 'false') return false;
  return isNeonGatewayConfigured() || Boolean(String(process.env.GROQ_API_KEY || '').trim());
}

/** Văn bản gửi model: nội dung đã làm sạch (APOD cũ chỉ giữ đoạn Explanation). */
function articleInputFromPost(post, extraText = '') {
  const body = cleanNewsText(extraText || htmlToText(post.content || ''));
  return {
    id: String(post._id || post.id),
    title: cleanSourceTitle(post.title || ''),
    text: body,
    sourceName: post.sourceName || '',
  };
}

/** Tin cũ (trước khi có sourceLogoUrl) → bù id + logo nguồn theo URL bài. */
function sourceBackfill(post) {
  if (post.sourceLogoUrl || !post.sourceUrl) return {};
  const src = sourceForArticleUrl(post.sourceUrl);
  return src ? { sourceId: src.id, sourceLogoUrl: src.logoUrl } : {};
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * Tóm tắt một danh sách bài (không đụng DB) — dùng chung cho pass DB và dry-run.
 * @param {Array<{ id: string, title: string, text: string, sourceName?: string }>} articles
 * @returns {Promise<{ results: Map<string, {titleVi, summaryVi, topics}>, provider: string|null, errors: string[] }>}
 */
async function summarizeArticlesVi(articles, { batchSize } = {}) {
  const size = batchSize || envInt('NEWS_AI_BATCH_SIZE', 4, 1, 8);
  const results = new Map();
  const errors = [];
  let provider = null;
  for (const batch of chunk(articles, size)) {
    const res = await summarizeNewsBatchVi(batch, {
      topics: NEWS_TOPICS,
      normalizeTopics: (raw) => normalizeTopicKeys(raw, 3),
    });
    if (res.provider) provider = res.provider;
    for (const [id, value] of res.results) results.set(id, value);
    if (!res.ok) errors.push(...res.errors);
  }
  return { results, provider, errors };
}

function reindexForSearch(post) {
  setImmediate(() => {
    const { appendCommunityPostChunk } = require('../../agent/services/ragIndexService');
    // Gộp tiếng Việt vào chunk RAG để trợ lý tìm được tin bằng câu hỏi tiếng Việt.
    const merged = {
      ...post,
      title: post.titleVi ? `${post.titleVi} (${post.title})` : post.title,
      content: post.summaryVi ? `<p>${post.summaryVi}</p>${post.content || ''}` : post.content,
    };
    appendCommunityPostChunk(merged).catch((e) => {
      console.warn('[ragIndex] news vi index:', e.message);
    });
  });
}

/**
 * Pass DB: lấy tin chưa có tiếng Việt, tóm tắt theo lô, lưu lại.
 * @returns {Promise<{ processed: number, localized: number, failed: number, provider: string|null, skipped?: string }>}
 */
async function localizePendingNews({ limit, logger } = {}) {
  if (!isNewsLocalizationEnabled()) {
    return { processed: 0, localized: 0, failed: 0, provider: null, skipped: 'disabled' };
  }
  const max = limit ?? envInt('NEWS_AI_MAX_PER_RUN', 24, 1, 100);
  const posts = await postRepository.listNewsNeedingLocalization({ limit: max, maxAttempts: MAX_ATTEMPTS });
  if (!posts.length) return { processed: 0, localized: 0, failed: 0, provider: null };

  const articles = posts.map((p) => articleInputFromPost(p)).filter((a) => a.title || a.text);
  const { results, provider, errors } = await summarizeArticlesVi(articles);

  let localized = 0;
  let failed = 0;
  for (const post of posts) {
    const id = String(post._id);
    const vi = results.get(id);
    if (vi) {
      const topics = vi.topics.length
        ? vi.topics
        : post.topics?.length
          ? post.topics
          : guessTopicsFromText(`${post.title} ${htmlToText(post.content)}`);
      const updated = await postRepository.updateById(post._id, {
        $set: {
          titleVi: vi.titleVi,
          summaryVi: vi.summaryVi,
          topics,
          viStatus: 'done',
          viProvider: provider,
          viGeneratedAt: new Date(),
          ...sourceBackfill(post),
        },
        $inc: { viAttempts: 1 },
      });
      if (updated) reindexForSearch(updated);
      localized += 1;
    } else {
      const attempts = (post.viAttempts || 0) + 1;
      const fallbackTopics = post.topics?.length
        ? post.topics
        : guessTopicsFromText(`${post.title} ${htmlToText(post.content)}`);
      await postRepository.updateById(post._id, {
        $set: {
          viStatus: attempts >= MAX_ATTEMPTS ? 'failed' : null,
          topics: fallbackTopics,
          ...sourceBackfill(post),
        },
        $inc: { viAttempts: 1 },
      });
      failed += 1;
    }
  }

  const summary = { processed: posts.length, localized, failed, provider };
  if (errors.length) summary.errors = [...new Set(errors)].slice(0, 5);
  const log = logger?.info ? (m, d) => logger.info(m, d) : (m, d) => console.log(m, d);
  log('news_localization_done', summary);
  return summary;
}

module.exports = {
  localizePendingNews,
  summarizeArticlesVi,
  articleInputFromPost,
  isNewsLocalizationEnabled,
  MAX_ATTEMPTS,
};
