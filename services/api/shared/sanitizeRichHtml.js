/**
 * Làm sạch HTML do người dùng soạn (bình luận, bài thảo luận, bài học) bằng allowlist
 * của `sanitize-html` — client render các trường này qua dangerouslySetInnerHTML nên
 * server là lớp chặn XSS duy nhất. Không dùng regex tự viết: luôn có cách vượt qua.
 */
const sanitizeHtml = require('sanitize-html');

/** Bất kỳ thứ gì trình duyệt có thể hiểu là thẻ: `<` theo sau bởi chữ, `/`, `!` hoặc `?`. */
const TAG_LIKE_RE = /<[a-zA-Z!/?]/;

const DATA_IMAGE_RE = /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const YOUTUBE_EMBED_RE = /^https:\/\/(?:www\.youtube\.com|www\.youtube-nocookie\.com)\/embed\//i;

const DISCUSSION_TAGS = [
  'p', 'br', 'strong', 'em', 'b', 'i', 'u', 's', 'a', 'ul', 'ol', 'li',
  'blockquote', 'code', 'pre', 'h2', 'h3', 'h4', 'img', 'hr',
];

const LESSON_EXTRA_TAGS = [
  'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'iframe', 'span', 'div', 'sub', 'sup',
];

const LINK_ATTRS = ['href', 'rel', 'target'];

/** <a>: luôn kèm rel an toàn; <img>: chỉ giữ data:image raster, bỏ data:* khác. */
const transformTags = {
  a: (tagName, attribs) => {
    const next = { ...attribs, rel: 'noopener noreferrer' };
    if (next.target !== undefined && next.target !== '_blank') delete next.target;
    return { tagName, attribs: next };
  },
  img: (tagName, attribs) => {
    const next = { ...attribs };
    const src = String(next.src || '').trim();
    if (/^data:/i.test(src) && !DATA_IMAGE_RE.test(src)) delete next.src;
    return { tagName, attribs: next };
  },
};

const BASE_OPTIONS = {
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'] },
  allowedSchemesAppliedToAttributes: ['href', 'src', 'cite'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  // Nội dung thẻ nguy hiểm bị bỏ hẳn (không giữ lại phần text bên trong).
  nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'template'],
  transformTags,
};

const DISCUSSION_OPTIONS = {
  ...BASE_OPTIONS,
  allowedTags: DISCUSSION_TAGS,
  allowedAttributes: {
    a: LINK_ATTRS,
    img: ['src', 'alt'],
  },
};

const LESSON_OPTIONS = {
  ...BASE_OPTIONS,
  allowedTags: [...DISCUSSION_TAGS, ...LESSON_EXTRA_TAGS],
  allowedAttributes: {
    a: LINK_ATTRS,
    img: ['src', 'alt'],
    iframe: ['src', 'title', 'width', 'height', 'allow', 'allowfullscreen', 'frameborder'],
    span: ['class'],
    div: ['class'],
    p: ['class'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
  },
  allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com'],
  allowIframeRelativeUrls: false,
  exclusiveFilter: (frame) =>
    frame.tag === 'iframe' && !YOUTUBE_EMBED_RE.test(String(frame.attribs?.src || '')),
};

function runSanitizer(raw, options, maxLen) {
  if (typeof raw !== 'string') return '';
  const html = raw.trim().slice(0, maxLen);
  return sanitizeHtml(html, options).trim();
}

/**
 * Bình luận / bài thảo luận. Nội dung không chứa thẻ nào (markdown thuần) được giữ
 * nguyên để không làm hỏng markdown (`>` trích dẫn, `<` trong code) — client chỉ
 * đưa nội dung có thẻ HTML vào innerHTML.
 */
function sanitizeDiscussionHtml(raw, maxLen = 50000) {
  if (typeof raw !== 'string') return '';
  if (!TAG_LIKE_RE.test(raw)) return raw.trim().slice(0, maxLen);
  return runSanitizer(raw, DISCUSSION_OPTIONS, maxLen);
}

/** Bài học (khóa học, Lộ trình) — allowlist rộng hơn: bảng, hình, iframe YouTube. */
function sanitizeLessonHtml(raw, maxLen = 500000) {
  if (typeof raw !== 'string') return raw == null ? raw : '';
  if (!TAG_LIKE_RE.test(raw)) return raw;
  return runSanitizer(raw, LESSON_OPTIONS, maxLen);
}

/**
 * URL nhúng (ảnh, video, iframe): giữ http(s), ảnh data:image raster và đường dẫn
 * tương đối (asset tĩnh / `/files/...`); bỏ mọi scheme khác (javascript:, data:text/html…).
 */
function safeMediaUrl(value) {
  if (value == null) return value;
  const url = String(value).trim();
  if (!url) return url;
  // Trình duyệt bỏ qua ký tự điều khiển/khoảng trắng khi đọc scheme ("java\tscript:").
  const probe = url.replace(/[\u0000- \u007f-\u009f]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(probe);
  if (!scheme) return url;
  if (/^https?$/i.test(scheme[1])) return url;
  if (DATA_IMAGE_RE.test(probe)) return url;
  return null;
}

const SECTION_URL_FIELDS = ['imageUrl', 'videoUrl', 'embedUrl', 'modelUrl', 'notebookUrl'];

/**
 * Một section bài học: `html` (mọi loại) và `content`/`body` của section `richtext`
 * được client render dưới dạng HTML; các URL nhúng bị lọc scheme.
 */
function sanitizeLessonSection(section) {
  if (!section || typeof section !== 'object') return section;
  const next = { ...section };
  if (typeof next.html === 'string') next.html = sanitizeLessonHtml(next.html);
  if (next.type === 'richtext') {
    if (typeof next.content === 'string') next.content = sanitizeLessonHtml(next.content);
    if (typeof next.body === 'string') next.body = sanitizeLessonHtml(next.body);
  }
  for (const field of SECTION_URL_FIELDS) {
    if (field in next) next[field] = safeMediaUrl(next[field]);
  }
  return next;
}

function sanitizeLessonSections(sections) {
  return Array.isArray(sections) ? sections.map(sanitizeLessonSection) : sections;
}

module.exports = {
  sanitizeDiscussionHtml,
  sanitizeLessonHtml,
  sanitizeLessonSection,
  sanitizeLessonSections,
  safeMediaUrl,
};
