/**
 * Dry-run pipeline tin: đọc feed → trích/chống trùng → (tùy chọn) tóm tắt tiếng Việt → IN KẾT QUẢ.
 * KHÔNG kết nối MongoDB, KHÔNG ghi gì.
 *
 * Chạy:
 *   cd services/api
 *   node scripts/news-dry-run.js                       # 3 tin, mỗi feed tối đa 1, có tóm tắt AI
 *   node scripts/news-dry-run.js --max 5 --per-feed 2
 *   node scripts/news-dry-run.js --feeds https://science.nasa.gov/feed/apod-basic/,https://www.eso.org/public/news/feed/
 *   node scripts/news-dry-run.js --no-ai --no-page     # chỉ đọc feed, không gọi model / trang gốc
 *   node scripts/news-dry-run.js --list-feeds          # in danh sách feed mặc định
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const {
  collectNewsCandidates,
  localizeCandidates,
  candidateToPost,
} = require('../features/community/services/newsCrawlService');
const { resolveFeedUrls, DEFAULT_FEEDS } = require('../features/community/constants/newsSources');
const { topicLabel } = require('../features/community/constants/newsTopics');

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

async function main() {
  if (hasFlag('--list-feeds')) {
    console.log('Feed mặc định:\n' + DEFAULT_FEEDS.map((f) => `  - ${f}`).join('\n'));
    console.log(`\nĐang dùng (env CRAWL_RSS_FEEDS nếu có):\n${resolveFeedUrls().map((f) => `  - ${f}`).join('\n')}`);
    return;
  }

  const maxItems = Math.max(1, Math.min(10, parseInt(argValue('--max') || '3', 10) || 3));
  const perFeed = Math.max(1, Math.min(5, parseInt(argValue('--per-feed') || '1', 10) || 1));
  const feedsArg = argValue('--feeds');
  const feedUrls = feedsArg ? feedsArg.split(',').map((s) => s.trim()).filter(Boolean) : resolveFeedUrls();

  console.log(`[dry-run] ${feedUrls.length} feed · tối đa ${maxItems} tin · ${perFeed}/feed · không ghi DB\n`);

  const t0 = Date.now();
  const { candidates, feedErrors } = await collectNewsCandidates({
    feedUrls,
    perFeed,
    maxItems,
    fetchPageMeta: !hasFlag('--no-page'),
    delayMs: 300,
    isKnown: async () => new Set(),
    log: (m) => console.log(`  ${m}`),
  });
  console.log(`[dry-run] ${candidates.length} ứng viên sau ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (feedErrors.length) console.log('[dry-run] feed lỗi:', feedErrors);

  if (!hasFlag('--no-ai')) {
    const t1 = Date.now();
    const vi = await localizeCandidates(candidates);
    console.log(
      `[dry-run] tiếng Việt: ${vi.localized}/${candidates.length} (provider=${vi.provider || '—'}) sau ${((Date.now() - t1) / 1000).toFixed(1)}s`,
    );
    if (vi.errors?.length) console.log('[dry-run] lỗi AI:', vi.errors);
  }

  for (const c of candidates) {
    const post = candidateToPost(c, 'dry-run');
    console.log('\n────────────────────────────────────────');
    console.log(`Nguồn       : ${post.sourceName} (${post.sourceId}) · logo ${post.sourceLogoUrl || '—'}`);
    console.log(`Gốc         : ${post.title}`);
    console.log(`Link        : ${post.sourceUrl}`);
    console.log(`Đăng        : ${post.publishedAt.toISOString()} · ${post.readingMinutes ?? '?'} phút đọc`);
    console.log(`Ảnh         : ${post.imageUrl || '—'}${post.videoUrl ? `\nVideo       : ${post.videoUrl}` : ''}`);
    if (post.imageCredit) console.log(`Credit      : ${post.imageCredit}`);
    console.log(`Chủ đề      : ${post.topics.map((t) => `${t} (${topicLabel(t)})`).join(', ') || '—'}`);
    console.log(`Khóa trùng  : ${post.dedupeKey || '—'}`);
    console.log(`Nội dung EN : ${post.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240)}…`);
    if (post.viStatus === 'done') {
      console.log(`Tiêu đề VI  : ${post.titleVi}`);
      console.log(`Tóm tắt VI  : ${post.summaryVi}`);
    } else {
      console.log('Tiêu đề VI  : (chưa có — giữ tiếng Anh)');
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
