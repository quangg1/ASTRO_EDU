/**
 * Chia văn bản thành đoạn ~900 ký tự, chồng lấn ~150, cắt ở ranh giới đoạn/câu.
 * Mỗi đoạn mang ngữ cảnh "Tiêu đề › Mục" để cả tìm từ khóa lẫn vector hiểu nó thuộc đâu.
 */
const TARGET = Number(process.env.RAG_CHUNK_CHARS || 900);
const OVERLAP = Number(process.env.RAG_CHUNK_OVERLAP || 150);

function stripHtml(s) {
  return String(s || '')
    .replace(/<\s*(br|\/p|\/li|\/h\d)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitSentences(paragraph) {
  return paragraph.split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ỹ0-9“"(])/u).filter(Boolean);
}

/** @returns {string[]} */
function chunkText(text, target = TARGET, overlap = OVERLAP) {
  const clean = stripHtml(text);
  if (!clean) return [];
  if (clean.length <= target * 1.2) return [clean];
  const units = [];
  for (const p of clean.split(/\n\s*\n/)) {
    const para = p.trim();
    if (!para) continue;
    if (para.length <= target) units.push(para);
    else units.push(...splitSentences(para));
  }
  const chunks = [];
  let cur = '';
  for (const u of units) {
    if (cur && cur.length + u.length + 1 > target) {
      chunks.push(cur.trim());
      const tail = cur.slice(-overlap);
      const cut = tail.search(/[.!?…]\s/);
      cur = (cut >= 0 ? tail.slice(cut + 2) : '') + ' ';
    }
    if (u.length > target * 1.5) {
      for (let i = 0; i < u.length; i += target - overlap) chunks.push(u.slice(i, i + target));
      cur = '';
      continue;
    }
    cur += (cur.trim() ? '\n' : '') + u;
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks.filter((c) => c.length >= 40);
}

module.exports = { chunkText, stripHtml };
