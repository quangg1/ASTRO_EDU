/**
 * Nguồn tin thiên văn mặc định (đã kiểm tra trả RSS hợp lệ — 12/2026).
 *
 * Ghi đè bằng env `CRAWL_RSS_FEEDS` (danh sách URL, phân tách bằng dấu phẩy hoặc
 * xuống dòng). Feed không nằm trong registry vẫn chạy được: tên lấy từ <title>
 * của feed, logo là `https://<host>/favicon.ico`.
 *
 * Không đưa vào mặc định (đã thử):
 *  - https://www.nasa.gov/rss/dyn/breaking_news.rss — nay toàn trang STEM hàng không + APOD trùng.
 *  - https://science.nasa.gov/feed/ — XML lỗi, rss-parser không đọc được.
 *  - https://skyandtelescope.org/feed/ — 403 (chặn bot).
 *  - https://noirlab.edu/public/news/feed/ — 405.
 *  - https://apod.nasa.gov/apod.rss — đã chuyển hướng sang trang HTML; dùng feed APOD Basic bên dưới.
 *  - https://www.nasa.gov/feeds/iotd-feed/ — ảnh gốc hàng chục MB (không resize được), lẫn tin ngoài thiên văn.
 */
const NEWS_SOURCES = [
  {
    id: 'apod',
    name: 'NASA APOD',
    feedUrl: 'https://science.nasa.gov/feed/apod-basic/',
    kind: 'apod',
    hosts: ['apod.nasa.gov'],
    /** APOD trên science.nasa.gov nằm dưới /image-article/apod-… */
    linkPattern: /science\.nasa\.gov\/image-article\/apod-/i,
    logoUrl: 'https://science.nasa.gov/wp-content/plugins/nasa-hds-core-setup/assets/favicons/favicon-32x32.png',
    perFeed: 2,
  },
  {
    id: 'nasa-jpl',
    name: 'NASA JPL',
    feedUrl: 'https://www.jpl.nasa.gov/feeds/news/',
    hosts: ['jpl.nasa.gov'],
    logoUrl: 'https://www.jpl.nasa.gov/favicon.ico',
  },
  {
    // Không có feed mặc định: chỉ để feed nasa.gov thêm qua env có tên + logo đẹp.
    id: 'nasa',
    name: 'NASA',
    feedUrl: null,
    hosts: ['nasa.gov', 'science.nasa.gov'],
    logoUrl: 'https://www.nasa.gov/wp-content/plugins/nasa-hds-core-setup/assets/favicons/favicon-32x32.png',
  },
  {
    id: 'esa',
    name: 'ESA',
    feedUrl: 'https://www.esa.int/rssfeed/Our_Activities/Space_Science',
    hosts: ['esa.int'],
    logoUrl: 'https://www.esa.int/favicon.ico',
  },
  {
    id: 'eso',
    name: 'ESO',
    feedUrl: 'https://www.eso.org/public/news/feed/',
    hosts: ['eso.org'],
    logoUrl: 'https://www.eso.org/favicon.ico',
  },
  {
    id: 'esa-webb',
    name: 'ESA/Webb',
    feedUrl: 'https://esawebb.org/news/feed/',
    hosts: ['esawebb.org'],
    logoUrl: 'https://esawebb.org/assets/images/logo.ico',
    perFeed: 2,
  },
  {
    id: 'esa-hubble',
    name: 'ESA/Hubble',
    feedUrl: 'https://esahubble.org/news/feed/',
    hosts: ['esahubble.org'],
    logoUrl: 'https://esahubble.org/assets/images/favicon.031037e8e407.ico',
    perFeed: 2,
  },
  {
    id: 'universe-today',
    name: 'Universe Today',
    feedUrl: 'https://www.universetoday.com/feed/',
    hosts: ['universetoday.com'],
    logoUrl: 'https://www.universetoday.com/favicon.ico',
  },
  {
    id: 'space-com',
    name: 'Space.com',
    feedUrl: 'https://www.space.com/feeds/all',
    hosts: ['space.com'],
    logoUrl: 'https://www.space.com/favicon.ico',
  },
];

const DEFAULT_FEEDS = NEWS_SOURCES.map((s) => s.feedUrl).filter(Boolean);

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function hostMatches(host, candidates) {
  return candidates.some((h) => host === h || host.endsWith(`.${h}`));
}

/** Nguồn theo URL feed (khớp chính xác), rồi theo host. */
function findSourceByFeedUrl(feedUrl) {
  const norm = String(feedUrl || '').trim().replace(/\/+$/, '');
  const exact = NEWS_SOURCES.find((s) => s.feedUrl && s.feedUrl.replace(/\/+$/, '') === norm);
  if (exact) return exact;
  const host = hostOf(feedUrl);
  return NEWS_SOURCES.find((s) => s.kind !== 'apod' && hostMatches(host, s.hosts)) || null;
}

/**
 * Mô tả nguồn cho một feed: registry nếu có, không thì suy ra từ host/tiêu đề feed.
 * @returns {{ id: string, name: string, logoUrl: string|null, kind: string, perFeed: number|null, feedUrl: string }}
 */
function describeFeedSource(feedUrl, feedTitle = '') {
  const known = findSourceByFeedUrl(feedUrl);
  if (known) {
    return {
      id: known.id,
      name: known.name,
      logoUrl: known.logoUrl || null,
      kind: known.kind || 'rss',
      perFeed: known.perFeed || null,
      feedUrl,
    };
  }
  const host = hostOf(feedUrl);
  return {
    id: host || 'rss',
    name: String(feedTitle || '').trim().slice(0, 80) || host || 'RSS',
    logoUrl: host ? `https://${new URL(feedUrl).hostname}/favicon.ico` : null,
    kind: /apod/i.test(feedUrl) ? 'apod' : 'rss',
    perFeed: null,
    feedUrl,
  };
}

/** Link bài là APOD (dù xuất hiện trong feed nào) → xử lý bằng bộ trích APOD. */
function isApodLink(link) {
  const s = String(link || '');
  return /apod\.nasa\.gov\/apod\/ap\d{6}\.html/i.test(s) || NEWS_SOURCES[0].linkPattern.test(s);
}

/**
 * Nguồn (id + logo) theo URL bài — dùng để bù logo cho tin cũ crawl trước khi có trường này.
 * @returns {{ id: string, logoUrl: string|null } | null}
 */
function sourceForArticleUrl(url) {
  if (isApodLink(url)) return { id: NEWS_SOURCES[0].id, logoUrl: NEWS_SOURCES[0].logoUrl };
  const host = hostOf(url);
  if (!host) return null;
  const known = NEWS_SOURCES.find((s) => s.kind !== 'apod' && hostMatches(host, s.hosts));
  if (known) return { id: known.id, logoUrl: known.logoUrl || null };
  return { id: host, logoUrl: `https://${new URL(url).hostname}/favicon.ico` };
}

/** Danh sách feed: env `CRAWL_RSS_FEEDS` (phẩy / xuống dòng) hoặc mặc định. */
function resolveFeedUrls(envValue = process.env.CRAWL_RSS_FEEDS) {
  const raw = String(envValue || '').trim();
  if (!raw) return [...DEFAULT_FEEDS];
  const list = raw
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => /^https?:\/\//i.test(s));
  return list.length ? [...new Set(list)] : [...DEFAULT_FEEDS];
}

module.exports = {
  NEWS_SOURCES,
  DEFAULT_FEEDS,
  describeFeedSource,
  findSourceByFeedUrl,
  isApodLink,
  sourceForArticleUrl,
  resolveFeedUrls,
  hostOf,
};
