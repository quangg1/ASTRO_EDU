/**
 * Crawl tin thiên văn từ RSS — dùng chung cho script CLI, dry-run và scheduler API.
 *
 * Luồng:
 *  1. Đọc mọi feed (constants/newsSources hoặc env CRAWL_RSS_FEEDS), mỗi feed lấy tối đa
 *     N tin mới nhất chưa có trong DB; APOD trích riêng (tiêu đề, ảnh/video, Explanation, credit).
 *  2. Chống trùng giữa các feed: URL chuẩn hóa + khóa tiêu đề.
 *  3. Bổ sung từ trang gốc (og:image nếu thiếu, văn bản để ước lượng phút đọc + làm đầu vào tóm tắt).
 *  4. Lớp tiếng Việt (tiêu đề + tóm tắt + chủ đề) theo lô; lỗi → giữ tiếng Anh, pass sau thử lại.
 *  5. Ghi DB, rồi chạy pass bù tiếng Việt cho tin cũ.
 *
 * Bước 1–4 không đụng DB khi truyền `isKnown` giả (xem scripts/news-dry-run.js).
 */

const { JSDOM } = require('jsdom');
const { Readability } = require('@mozilla/readability');
const Parser = require('rss-parser');

const fetchFn = globalThis.fetch || require('node-fetch');

const forumRepository = require('../repositories/forumRepository');
const postRepository = require('../repositories/postRepository');
const { ensureNewsForumRecord } = require('./forumBootstrapService');
const {
  DEFAULT_FEEDS,
  NEWS_SOURCES,
  describeFeedSource,
  isApodLink,
  resolveFeedUrls,
} = require('../constants/newsSources');
const { guessTopicsFromText } = require('../constants/newsTopics');
const {
  htmlToText,
  textToParagraphHtml,
  canonicalizeUrl,
  titleDedupeKey,
  cleanSourceTitle,
  countWords,
  readingMinutesFromWords,
  isLikelyJunkNews,
  extractApodItem,
  apodContentHtml,
  clipText,
  decodeEntities,
} = require('../lib/newsExtract');
const {
  summarizeArticlesVi,
  localizePendingNews,
  isNewsLocalizationEnabled,
} = require('./newsLocalizationService');

/** User-Agent trình duyệt thật — một số site trả nội dung rỗng cho bot rõ ràng */
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const FEED_TIMEOUT_MS = 25000;
const PAGE_TIMEOUT_MS = 20000;
const MAX_PAGE_HTML = 1_500_000;
const SUMMARY_INPUT_CHARS = 2400;

const BAD_IMAGE_SUBSTRINGS = [
  'facebook.com', 'fbcdn.net', 'fb.com', 'pixel', '1x1', 'spacer', 'placeholder', 'default-avatar',
  'gravatar', '/widgets/', 'tracking', 'doubleclick', 'google-analytics', 'data:image/svg', 'spinner',
  'loader', 'logo',
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function envInt(name, fallback, min, max) {
  const n = parseInt(process.env[name] ?? '', 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function envBool(name, fallback) {
  const v = String(process.env[name] ?? '').trim().toLowerCase();
  if (!v) return fallback;
  return v !== 'false' && v !== '0' && v !== 'no';
}

function isBadImageUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim().toLowerCase();
  if (!u.startsWith('http')) return true;
  return BAD_IMAGE_SUBSTRINGS.some((s) => u.includes(s));
}

function matchMeta(html, attr, name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<meta[^>]+${attr}=["']${esc}["'][^>]+content=["']([^"']+)["']`, 'i');
  const m = html.match(re);
  if (m) return m[1];
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${esc}["']`, 'i');
  const m2 = html.match(re2);
  return m2 ? m2[1] : null;
}

/** og:image (bỏ ảnh nhỏ < 200px — thường là icon). */
function extractPrimaryOgImage(html) {
  if (!html) return null;
  const url =
    matchMeta(html, 'property', 'og:image:secure_url') ||
    matchMeta(html, 'property', 'og:image') ||
    matchMeta(html, 'name', 'twitter:image') ||
    matchMeta(html, 'name', 'twitter:image:src');
  if (!url || isBadImageUrl(url)) return null;
  const w = matchMeta(html, 'property', 'og:image:width') || matchMeta(html, 'name', 'twitter:image:width');
  if (w) {
    const n = parseInt(w, 10);
    if (!Number.isNaN(n) && n > 0 && n < 200) return null;
  }
  return decodeEntities(url.trim());
}

function collectImgSrcsFromHtml(fragmentHtml, limit = 8) {
  if (!fragmentHtml) return [];
  const out = [];
  const imgRe = /<img\b[^>]*>/gi;
  let m;
  while ((m = imgRe.exec(fragmentHtml)) !== null && out.length < limit) {
    const tag = m[0];
    if (/\bwidth=["']?1["']?/i.test(tag) && /\bheight=["']?1["']?/i.test(tag)) continue;
    let src =
      tag.match(/\bsrc=["']([^"']+)["']/i)?.[1] ||
      tag.match(/\bdata-src=["']([^"']+)["']/i)?.[1] ||
      tag.match(/\bdata-lazy-src=["']([^"']+)["']/i)?.[1];
    if (!src) {
      const ss = tag.match(/\bsrcset=["']([^"']+)["']/i)?.[1];
      if (ss) src = ss.split(',')[0].trim().split(/\s+/)[0];
    }
    if (src && !isBadImageUrl(src)) out.push(decodeEntities(src.trim()));
  }
  return out;
}

function rssItemHtml(item) {
  const enc = item['content:encoded'] || item.contentEncoded;
  if (typeof enc === 'string' && enc.trim()) return enc;
  if (item.content) {
    if (typeof item.content === 'string') return item.content;
    if (typeof item.content === 'object' && (item.content.$value || item.content._)) {
      return item.content.$value || item.content._;
    }
  }
  return item.summary || item.description || '';
}

/** Đoạn mô tả ngắn của item (description/summary ưu tiên hơn full content:encoded). */
function rssShortText(item) {
  const short = htmlToText(item.description || item.summary || item.contentSnippet || '');
  if (short.length >= 40) return short;
  return htmlToText(rssItemHtml(item));
}

function normalizeCategoryList(raw) {
  if (raw == null) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  const out = [];
  for (const c of list) {
    let s = '';
    if (typeof c === 'string') s = c.trim();
    else if (c && typeof c === 'object') s = String(c._ || c.$ || c.value || '').trim();
    else s = String(c).trim();
    if (s) out.push(s);
  }
  return out;
}

function rssItemCategories(item) {
  const fromDc = item.dcSubject ?? item['dc:subject'];
  const merged = [
    ...normalizeCategoryList(item.categories),
    ...normalizeCategoryList(Array.isArray(fromDc) ? fromDc : fromDc != null ? [fromDc] : []),
  ];
  return [...new Set(merged)].slice(0, 30);
}

/** Ảnh từ feed (enclosure, media:*, <img> trong RSS) + credit nếu feed có. */
function rssExtractImage(item, rssHtml) {
  if (item.enclosure && item.enclosure.url) {
    const t = (item.enclosure.type || '').toLowerCase();
    const u = String(item.enclosure.url).trim();
    if (
      u.startsWith('http') &&
      !isBadImageUrl(u) &&
      (t.startsWith('image/') || /\.(jpe?g|png|gif|webp|avif)(\?|$)/i.test(u))
    ) {
      return { url: u, credit: null };
    }
  }
  const mc = item.mediaContent;
  const mediaArr = Array.isArray(mc) ? mc : mc ? [mc] : [];
  for (const m of mediaArr) {
    const u = m && (m.$?.url || m.url);
    const typ = ((m && (m.$?.type || m.type || m.$?.medium)) || '').toLowerCase();
    if (u && !isBadImageUrl(String(u)) && (typ.startsWith('image') || !typ)) {
      const credit = Array.isArray(m['media:credit']) ? String(m['media:credit'][0]?._ || m['media:credit'][0] || '') : null;
      return { url: String(u).trim(), credit: credit ? credit.slice(0, 200) : null };
    }
  }
  const thumb = item.mediaThumbnail;
  if (thumb) {
    const u = typeof thumb === 'string' ? thumb : thumb.$?.url || thumb.url;
    if (u && !isBadImageUrl(String(u))) return { url: String(u).trim(), credit: null };
  }
  const fromHtml = collectImgSrcsFromHtml(rssHtml, 4)[0];
  return fromHtml ? { url: fromHtml, credit: null } : { url: null, credit: null };
}

async function fetchPageHtml(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PAGE_TIMEOUT_MS);
  try {
    const res = await fetchFn(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    return html.length > MAX_PAGE_HTML ? html.slice(0, MAX_PAGE_HTML) : html;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Văn bản thân bài (Readability) — chỉ để ước lượng phút đọc và làm đầu vào tóm tắt, không lưu. */
function readableTextFromHtml(html, pageUrl) {
  try {
    const dom = new JSDOM(html, { url: pageUrl });
    const art = new Readability(dom.window.document).parse();
    return art?.textContent ? art.textContent.replace(/\s+/g, ' ').trim() : '';
  } catch {
    return '';
  }
}

function createParser() {
  return new Parser({
    timeout: FEED_TIMEOUT_MS,
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8' },
    customFields: {
      item: [
        ['media:content', 'mediaContent', { keepArray: true }],
        ['media:thumbnail', 'mediaThumbnail'],
        ['dc:subject', 'dcSubject'],
        ['apod:explanation', 'apodExplanation'],
        ['apod:hdurl', 'apodHdurl'],
        ['apod:credit', 'apodCredit'],
        ['apod:copyright', 'apodCopyright'],
        ['apod:alt', 'apodAlt'],
      ],
    },
  });
}

function parsePublishedAt(item) {
  const raw = item.isoDate || item.pubDate;
  const d = raw ? new Date(raw) : null;
  return d && !Number.isNaN(d.getTime()) ? d : new Date();
}

const APOD_SOURCE = NEWS_SOURCES.find((s) => s.id === 'apod');

/**
 * Item RSS → ứng viên tin (chưa ghi DB). null nếu không hợp lệ / rác.
 * @param {object} item  item rss-parser
 * @param {{ id, name, logoUrl, kind }} source
 */
function buildCandidate(item, source) {
  const link = String(item.link || item.guid || '').trim();
  if (!/^https?:\/\//i.test(link)) return null;
  const rawTitle = cleanSourceTitle(item.title || '');
  if (!rawTitle) return null;
  if (isLikelyJunkNews({ title: rawTitle, link })) return null;

  const publishedAt = parsePublishedAt(item);
  const rssCategories = rssItemCategories(item);
  const apod = source.kind === 'apod' || isApodLink(link);
  const src = apod && source.kind !== 'apod' && APOD_SOURCE
    ? { id: APOD_SOURCE.id, name: APOD_SOURCE.name, logoUrl: APOD_SOURCE.logoUrl, kind: 'apod' }
    : source;

  const base = {
    link,
    canonicalUrl: canonicalizeUrl(link),
    dedupeKey: titleDedupeKey(rawTitle),
    title: rawTitle.slice(0, 500),
    sourceId: src.id,
    sourceName: src.name,
    sourceLogoUrl: src.logoUrl || null,
    publishedAt,
    rssCategories,
    isApod: apod,
  };

  if (apod) {
    const a = extractApodItem(item);
    if (!a.explanation || a.explanation.length < 60) return null;
    const words = countWords(a.explanation);
    return {
      ...base,
      title: (a.title || rawTitle).slice(0, 500),
      contentHtml: apodContentHtml(a),
      fullText: a.explanation,
      imageUrl: a.imageUrl,
      imageAlt: a.imageAlt,
      imageCredit: a.credit,
      videoUrl: a.videoUrl,
      mediaType: a.mediaType,
      readingMinutes: readingMinutesFromWords(words) || 1,
      rssCategories: rssCategories.length ? rssCategories : ['APOD'],
      // APOD: đoạn giải thích là toàn bộ bài — đọc trọn trong app.
      isExternalArticle: false,
      needsPage: false,
    };
  }

  const rssHtml = rssItemHtml(item);
  const shortText = rssShortText(item);
  if (shortText.length < 25) return null;
  const fullRssText = htmlToText(rssHtml);
  const fullWords = countWords(fullRssText);
  const image = rssExtractImage(item, rssHtml);

  return {
    ...base,
    contentHtml: textToParagraphHtml(clipText(shortText, 650)),
    fullText: fullWords > countWords(shortText) ? fullRssText : shortText,
    imageUrl: image.url,
    imageAlt: null,
    imageCredit: image.credit,
    videoUrl: null,
    mediaType: 'image',
    // RSS có full text (JPL, Space.com) → ước lượng ngay; không thì lấy từ trang gốc.
    readingMinutes: fullWords >= 150 ? readingMinutesFromWords(fullWords) : null,
    isExternalArticle: true,
    needsPage: !image.url || fullWords < 150,
  };
}

/** Bổ sung từ trang gốc: og:image nếu thiếu, văn bản đầy đủ (phút đọc + đầu vào tóm tắt). */
async function enrichFromPage(candidate) {
  const html = await fetchPageHtml(candidate.link);
  if (!html) return candidate;
  const next = { ...candidate };
  if (!next.imageUrl) next.imageUrl = extractPrimaryOgImage(html);
  const text = readableTextFromHtml(html, candidate.link);
  const words = countWords(text);
  if (words > countWords(next.fullText)) {
    next.fullText = text;
    next.readingMinutes = readingMinutesFromWords(words);
  }
  return next;
}

function candidateKeys(c) {
  return [c.link, c.canonicalUrl, c.dedupeKey].filter(Boolean);
}

/**
 * Đọc các feed → danh sách ứng viên mới (đã chống trùng, đã bổ sung trang gốc).
 * @param {{
 *   feedUrls?: string[], perFeed?: number, maxItems?: number, fetchPageMeta?: boolean, delayMs?: number,
 *   isKnown?: (keys: { urls: string[], canonicalUrls: string[], dedupeKeys: string[] }) => Promise<Set<string>>,
 *   log?: (msg: string) => void,
 * }} options
 */
async function collectNewsCandidates(options = {}) {
  const feedUrls = options.feedUrls?.length ? options.feedUrls : resolveFeedUrls();
  const perFeedDefault = options.perFeed ?? envInt('CRAWL_MAX_PER_FEED', 4, 1, 30);
  const maxItems = options.maxItems ?? envInt('CRAWL_MAX_ITEMS', 25, 1, 200);
  const fetchPageMeta = options.fetchPageMeta ?? envBool('CRAWL_FETCH_PAGE_META', envBool('CRAWL_FETCH_OG_IMAGE', true));
  const delayMs = options.delayMs ?? envInt('CRAWL_DELAY_MS', 900, 0, 10000);
  const isKnown = options.isKnown || (async () => new Set());
  const log = options.log || ((m) => console.log(m));

  const parser = createParser();
  const seen = new Set();
  const picked = [];
  const feedErrors = [];

  for (const feedUrl of feedUrls) {
    let feed;
    try {
      feed = await parser.parseURL(feedUrl);
    } catch (e) {
      feedErrors.push({ feedUrl, error: e.message });
      log(`Lỗi đọc feed ${feedUrl}: ${e.message}`);
      continue;
    }
    const source = describeFeedSource(feedUrl, feed.title);
    const perFeed = options.perFeed ?? source.perFeed ?? perFeedDefault;

    const items = [...(feed.items || [])].sort((a, b) => parsePublishedAt(b) - parsePublishedAt(a));
    const built = items
      .slice(0, perFeed * 4)
      .map((item) => buildCandidate(item, source))
      .filter(Boolean);
    if (!built.length) continue;

    const known = await isKnown({
      urls: built.map((c) => c.link),
      canonicalUrls: built.map((c) => c.canonicalUrl).filter(Boolean),
      dedupeKeys: built.map((c) => c.dedupeKey).filter(Boolean),
    });

    let taken = 0;
    for (const c of built) {
      if (taken >= perFeed) break;
      const keys = candidateKeys(c);
      if (keys.some((k) => known.has(k) || seen.has(k))) continue;
      keys.forEach((k) => seen.add(k));
      picked.push(c);
      taken += 1;
    }
  }

  picked.sort((a, b) => b.publishedAt - a.publishedAt);
  const selected = picked.slice(0, maxItems);

  const enriched = [];
  for (const c of selected) {
    if (fetchPageMeta && c.needsPage) {
      if (delayMs) await sleep(delayMs);
      enriched.push(await enrichFromPage(c));
    } else {
      enriched.push(c);
    }
  }

  for (const c of enriched) {
    c.topics = guessTopicsFromText(`${c.title} ${clipText(c.fullText, 1500)} ${c.rssCategories.join(' ')}`);
  }

  return { candidates: enriched, feedErrors };
}

/**
 * Lớp tiếng Việt cho ứng viên (không DB). Gắn titleVi/summaryVi/topics vào từng ứng viên;
 * bài lỗi giữ nguyên (viStatus null → pass DB sau thử lại).
 */
async function localizeCandidates(candidates) {
  if (!candidates.length || !isNewsLocalizationEnabled()) return { localized: 0, provider: null, errors: [] };
  const articles = candidates.map((c, i) => ({
    id: String(i + 1),
    title: c.title,
    text: clipText(c.fullText, SUMMARY_INPUT_CHARS),
    sourceName: c.sourceName,
  }));
  const { results, provider, errors } = await summarizeArticlesVi(articles);
  let localized = 0;
  candidates.forEach((c, i) => {
    const vi = results.get(String(i + 1));
    if (!vi) return;
    c.titleVi = vi.titleVi;
    c.summaryVi = vi.summaryVi;
    if (vi.topics.length) c.topics = vi.topics;
    c.viStatus = 'done';
    c.viProvider = provider;
    localized += 1;
  });
  return { localized, provider, errors };
}

function candidateToPost(c, forumId) {
  const hasVi = c.viStatus === 'done';
  return {
    forumId,
    authorId: 'system-crawler',
    authorName: 'Tổng hợp',
    title: c.title,
    content: c.contentHtml,
    sourceUrl: c.link,
    sourceName: c.sourceName,
    sourceId: c.sourceId,
    sourceLogoUrl: c.sourceLogoUrl,
    canonicalUrl: c.canonicalUrl || null,
    dedupeKey: c.dedupeKey || null,
    publishedAt: c.publishedAt,
    imageUrl: c.imageUrl || null,
    imageAlt: c.imageAlt || null,
    imageCredit: c.imageCredit || null,
    videoUrl: c.videoUrl || null,
    mediaType: c.mediaType || null,
    readingMinutes: c.readingMinutes || null,
    isCrawled: true,
    isExternalArticle: c.isExternalArticle,
    rssCategories: c.rssCategories,
    topics: c.topics || [],
    titleVi: hasVi ? c.titleVi : null,
    summaryVi: hasVi ? c.summaryVi : null,
    viStatus: hasVi ? 'done' : null,
    viAttempts: hasVi ? 1 : 0,
    viProvider: hasVi ? c.viProvider : null,
    viGeneratedAt: hasVi ? new Date() : null,
  };
}

function indexForSearch(post) {
  setImmediate(() => {
    const { appendCommunityPostChunk } = require('../../agent/services/ragIndexService');
    const merged = post.titleVi
      ? { ...post, title: `${post.titleVi} (${post.title})`, content: `<p>${post.summaryVi || ''}</p>${post.content || ''}` }
      : post;
    appendCommunityPostChunk(merged).catch((e) => {
      console.warn('[ragIndex] news crawl index:', e.message);
    });
  });
}

async function runNewsCrawl(options = {}) {
  const log = options.logger?.info ? (msg) => options.logger.info(msg) : (msg) => console.log(msg);
  const forum = await ensureNewsForumRecord();

  const { candidates, feedErrors } = await collectNewsCandidates({
    ...options,
    log,
    isKnown: (keys) => postRepository.findExistingNewsKeys(keys),
  });

  const vi = await localizeCandidates(candidates);

  let created = 0;
  let skipped = 0;
  let errors = feedErrors.length;
  for (const c of candidates) {
    try {
      const doc = await postRepository.create(candidateToPost(c, forum._id));
      const postObj = doc.toObject ? doc.toObject() : doc;
      indexForSearch(postObj);
      await forumRepository.incrementPostCount(forum._id, 1);
      created += 1;
      log(`[${c.sourceId}]${c.viStatus === 'done' ? '[vi]' : ''} ${c.title.slice(0, 72)}${c.title.length > 72 ? '…' : ''}`);
    } catch (e) {
      if (e.code === 11000) {
        skipped += 1;
      } else {
        console.error('Lỗi ghi DB:', e.message, c.link);
        errors += 1;
      }
    }
  }

  // Bù tiếng Việt cho tin cũ / tin lần này lỗi model (idempotent, có giới hạn mỗi lần chạy).
  let backfill = null;
  if (options.localizeBacklog !== false) {
    try {
      backfill = await localizePendingNews({ logger: options.logger });
    } catch (e) {
      backfill = { error: e.message };
    }
  }

  const summary = {
    created,
    skipped,
    errors,
    localized: vi.localized,
    provider: vi.provider,
    backfill,
    ranAt: new Date().toISOString(),
  };
  log(`News crawl xong: tạo mới=${created}, trùng=${skipped}, lỗi=${errors}, tiếng Việt=${vi.localized}`);
  return summary;
}

module.exports = {
  runNewsCrawl,
  collectNewsCandidates,
  localizeCandidates,
  buildCandidate,
  candidateToPost,
  DEFAULT_FEEDS,
};
