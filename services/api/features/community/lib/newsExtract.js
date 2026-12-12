/**
 * Hàm thuần (không mạng, không DB) cho pipeline tin: chuẩn hóa URL, khóa chống trùng,
 * trích APOD, thời gian đọc, lọc tin rác. Tách riêng để test được.
 */

const TRACKING_PARAMS = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ref|cmpid|ocid|rss|src)$/i;

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&#8216;|&lsquo;/g, '‘')
    .replace(/&#8220;|&ldquo;/g, '“')
    .replace(/&#8221;|&rdquo;/g, '”')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&');
}

function htmlToText(html) {
  if (!html) return '';
  return decodeEntities(
    String(html)
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      // Thẻ inline bỏ hẳn (không chèn khoảng trắng) để không thành "Shower ." sau link.
      .replace(/<\/?(a|span|em|strong|b|i|u|sup|sub|abbr|small|mark|time)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\f\v\r]+/g, ' ')
    .replace(/ +([.,;:!?)])/g, '$1')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Văn bản thuần → các <p> (đã escape). */
function textToParagraphHtml(text) {
  return String(text || '')
    .split(/\n{1,}/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n');
}

/**
 * URL chuẩn để so trùng: bỏ hash, tham số theo dõi, `www.`, dấu `/` cuối; ép https.
 * Trả '' nếu không phải URL http(s).
 */
function canonicalizeUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (!/^https?:$/.test(u.protocol)) return '';
    u.protocol = 'https:';
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) u.searchParams.delete(key);
    }
    u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    const qs = u.searchParams.toString();
    return `${u.protocol}//${u.hostname}${u.pathname === '/' ? '' : u.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return '';
  }
}

/**
 * Tiêu đề rút gọn để bắt cùng một tin đăng ở nhiều feed (ESA/Webb ↔ ESA/Hubble,
 * APOD trong feed NASA ↔ APOD Basic). Bỏ tiền tố kiểu "Science Release:",
 * "APOD: 2026 December 12 –", dấu câu, chữ hoa.
 */
function titleDedupeKey(title) {
  let t = decodeEntities(title).toLowerCase();
  t = t.replace(/^apod:\s*\d{4}\s+[a-z]+\s+\d{1,2}\s*[–—-]\s*/i, '');
  t = t.replace(/^(science|photo|organisation|organization|picture of the month|announcement)\s+release:\s*/i, '');
  t = t.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/[^a-z0-9]+/g, ' ').trim();
  if (t.length < 12) return '';
  return t.slice(0, 120);
}

/** Tiêu đề hiển thị gốc: bỏ "APOD: 2026 December 12 – ", "Science Release: " nếu có. */
function cleanSourceTitle(title) {
  return decodeEntities(title)
    .replace(/^APOD:\s*\d{4}\s+\w+\s+\d{1,2}\s*[–—-]\s*/i, '')
    .replace(/^(science|photo|organisation|organization|picture of the month|announcement)\s+release:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const WORDS_PER_MINUTE = 220;

function countWords(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Phút đọc (≥1) từ số từ; null nếu không đủ dữ liệu để ước lượng. */
function readingMinutesFromWords(words) {
  if (!words || words < 40) return null;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/**
 * Văn bản đầu vào cho tóm tắt: với trang APOD cào cả trang (bài cũ) thì chỉ giữ đoạn
 * "Explanation:" → trước "Tomorrow's picture:".
 */
function cleanNewsText(text) {
  let t = String(text || '').replace(/\s+/g, ' ').trim();
  const apod = t.search(/\bExplanation:\s*/);
  if (apod >= 0) {
    t = t
      .slice(apod)
      .replace(/^Explanation:\s*/, '')
      .replace(/\s*(Tomorrow's picture:|Watch:|Follow APOD).*$/i, '');
  }
  return t.trim();
}

/** Tin không phải thiên văn / quảng cáo (Space.com có mục deal, đánh giá sản phẩm). */
const JUNK_TITLE_RE = new RegExp(
  [
    String.raw`\b(?:deals|deal alert|lowest price|on sale|black friday|cyber monday|prime day|coupons?|buying guide|gift guide|giveaway|sponsored)\b`,
    String.raw`\$\d+(?:\.\d+)? off`,
    String.raw`\d+% off`,
    String.raw`\bsave \$`,
    String.raw`\breview:`,
    String.raw`\bbest [\w\s-]{0,40}(?:to buy|for (?:beginners|kids|astrophotography))\b`,
  ].join('|'),
  'i',
);

function isLikelyJunkNews({ title, link }) {
  if (JUNK_TITLE_RE.test(String(title || ''))) return true;
  if (/\/(deals?|shopping|coupons?|reviews?)\//i.test(String(link || ''))) return true;
  return false;
}

/**
 * Ảnh APOD trên assets.science.nasa.gov có thể rất lớn (hàng chục MB) — đổi sang
 * dịch vụ resize `dynamicimage` (đã kiểm tra trả JPEG 200).
 */
function apodDisplayImageUrl(url, width = 1600) {
  const s = String(url || '').trim();
  if (!s) return null;
  const m = s.match(/^https:\/\/assets\.science\.nasa\.gov\/content\/dam\/(.+?)(?:\?.*)?$/i);
  if (m) return `https://assets.science.nasa.gov/dynamicimage/assets/${m[1]}?w=${width}&h=${width}&fit=clip`;
  return s;
}

function firstMatch(html, re) {
  const m = String(html || '').match(re);
  return m ? m[1] : null;
}

/** Video APOD: <video><source src> hoặc <iframe src> (YouTube/Vimeo) trong content:encoded. */
function extractVideoUrl(html) {
  const src =
    firstMatch(html, /<source[^>]+src=["']([^"']+\.(?:mp4|webm|mov)[^"']*)["']/i) ||
    firstMatch(html, /<video[^>]+src=["']([^"']+)["']/i) ||
    firstMatch(html, /<iframe[^>]+src=["']((?:https?:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|player\.vimeo\.com)[^"']+)["']/i);
  if (!src) return null;
  const abs = src.startsWith('//') ? `https:${src}` : src;
  return /^https:\/\//i.test(abs) ? decodeEntities(abs) : null;
}

/** Credit APOD dạng text ngắn (bỏ link mailto, khoảng trắng thừa). */
function cleanCredit(html) {
  const t = htmlToText(html).replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
  return t ? t.slice(0, 300) : null;
}

/**
 * Trích một mục APOD.
 *  - Feed APOD Basic: có `apod:explanation`, `apod:hdurl`, `apod:credit`, `apod:alt`.
 *  - Feed khác (vd. NASA chung) chỉ có cả trang HTML → cắt đoạn "Explanation:".
 * @param {object} item  item rss-parser (đã khai báo customFields apod:*)
 */
function extractApodItem(item) {
  const explanationHtml = item.apodExplanation || '';
  const pageHtml = item['content:encoded'] || item.content || item.description || '';
  let explanation = cleanNewsText(htmlToText(explanationHtml || pageHtml));
  if (!explanation && item.contentSnippet) explanation = cleanNewsText(item.contentSnippet);

  const credit =
    cleanCredit(item.apodCredit || item.apodCopyright || '') ||
    cleanCredit(firstMatch(pageHtml, /Credit(?:\s*&amp;\s*|\s*&\s*)Copyright:?\s*<\/(?:th|b|strong)>\s*(?:<td[^>]*>)?([\s\S]{0,600}?)<\/(?:td|center|p)>/i) || '');

  const rawImage =
    item.apodHdurl ||
    firstMatch(pageHtml, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    firstMatch(pageHtml, /<img[^>]+src=["']([^"']+)["']/i);
  const imageUrl = rawImage && /^https?:\/\//i.test(rawImage) ? apodDisplayImageUrl(decodeEntities(rawImage)) : null;
  const videoUrl = extractVideoUrl(item['content:encoded'] || '');

  return {
    title: cleanSourceTitle(item.title || ''),
    explanation,
    credit,
    imageUrl,
    imageAlt: item.apodAlt ? htmlToText(item.apodAlt).slice(0, 300) : null,
    videoUrl,
    mediaType: videoUrl ? 'video' : 'image',
  };
}

/** HTML lưu cho bài APOD: đoạn giải thích + dòng credit (đều đã escape). */
function apodContentHtml({ explanation, credit }) {
  const parts = [textToParagraphHtml(explanation)];
  if (credit) parts.push(`<p class="news-credit">Ảnh: ${escapeHtml(credit)}</p>`);
  return parts.filter(Boolean).join('\n');
}

/** Tóm tắt thuần text ngắn (≤ max ký tự, cắt ở ranh giới câu nếu được). */
function clipText(text, max = 650) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return `${(lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut).trim()}…`;
}

module.exports = {
  decodeEntities,
  htmlToText,
  escapeHtml,
  textToParagraphHtml,
  canonicalizeUrl,
  titleDedupeKey,
  cleanSourceTitle,
  countWords,
  readingMinutesFromWords,
  cleanNewsText,
  isLikelyJunkNews,
  apodDisplayImageUrl,
  extractVideoUrl,
  extractApodItem,
  apodContentHtml,
  clipText,
};
