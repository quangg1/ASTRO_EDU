/**
 * Làm sạch HTML bình luận/bài thảo luận — allowlist dùng chung ở shared/sanitizeRichHtml.
 */
const { sanitizeDiscussionHtml } = require('../../../shared/sanitizeRichHtml');

function isEffectivelyEmptyHtml(html) {
  if (!html || !html.trim()) return true;
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length === 0;
}

module.exports = { sanitizeDiscussionHtml, isEffectivelyEmptyHtml };
