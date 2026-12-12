/**
 * Lớp tiếng Việt cho tin thiên văn: tiêu đề tiếng Việt + tóm tắt 2–4 câu + chủ đề.
 * Gom nhiều bài vào một lần gọi (rẻ hơn: một system prompt, một round-trip).
 *
 * Thuần đầu vào/đầu ra — không đụng DB. Lỗi → trả `ok: false` cho cả lô để người
 * gọi giữ bản tiếng Anh và thử lại lần sau.
 */
const { runWithFallback } = require('../chatCompletion');

const MAX_INPUT_CHARS = 2200;
const MAX_TITLE_LEN = 220;
const MAX_SUMMARY_LEN = 900;

function providerOrder() {
  const raw = String(process.env.NEWS_AI_PROVIDERS || 'neon,groq')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return raw.length ? raw : ['neon', 'groq'];
}

function buildSystemPrompt(topics) {
  const topicLines = topics.map((t) => `- "${t.key}": ${t.hint}`).join('\n');
  return [
    'Bạn là biên tập viên khoa học của CosmoLearn — ứng dụng học thiên văn cho người Việt (học sinh, sinh viên, người yêu thiên văn).',
    'Với mỗi bài tin tiếng Anh, hãy viết:',
    '1. "titleVi": tiêu đề tiếng Việt tự nhiên, chính xác, ≤ 110 ký tự, không giật tít, không thêm thông tin không có trong bài.',
    '2. "summaryVi": tóm tắt tiếng Việt 2–4 câu (60–110 từ), dễ hiểu, giữ đúng số liệu/tên riêng. Giải thích ngắn thuật ngữ khó nếu cần. Không mở đầu bằng "Bài viết này".',
    '3. "topics": 1–3 khóa chủ đề phù hợp nhất, CHỈ chọn trong danh sách:',
    topicLines,
    'Quy ước: giữ nguyên tên riêng (NASA, ESA, Webb, Hubble, JWST, tên tàu/sứ mệnh); tên thiên thể dùng tên tiếng Việt phổ biến (Sao Hỏa, Sao Mộc, Mặt Trăng, Dải Ngân Hà, thiên hà Tiên Nữ…); đơn vị theo SI (km, °C), năm ánh sáng.',
    'Chỉ trả về JSON: {"items":[{"id":"…","titleVi":"…","summaryVi":"…","topics":["…"]}]} — mỗi bài đầu vào đúng một phần tử, giữ nguyên "id".',
  ].join('\n');
}

function buildUserPrompt(articles) {
  const blocks = articles.map((a) =>
    [
      `### id: ${a.id}`,
      `Nguồn: ${a.sourceName || 'không rõ'}`,
      `Tiêu đề: ${String(a.title || '').slice(0, 300)}`,
      `Nội dung: ${String(a.text || '').replace(/\s+/g, ' ').slice(0, MAX_INPUT_CHARS)}`,
    ].join('\n'),
  );
  return `Có ${articles.length} bài:\n\n${blocks.join('\n\n')}`;
}

function cleanLine(s, max) {
  return String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/^["“]+|["”]+$/g, '')
    .trim()
    .slice(0, max);
}

/**
 * @param {Array<{ id: string, title: string, text: string, sourceName?: string }>} articles
 * @param {{ topics: Array<{key: string, hint: string}>, normalizeTopics: (raw: any) => string[], timeoutMs?: number }} opts
 * @returns {Promise<{ ok: boolean, provider: string|null, errors: string[], results: Map<string, { titleVi: string, summaryVi: string, topics: string[] }> }>}
 */
async function summarizeNewsBatchVi(articles, { topics, normalizeTopics, timeoutMs } = {}) {
  const results = new Map();
  const list = (articles || []).filter((a) => a && a.id && (a.title || a.text));
  if (!list.length) return { ok: true, provider: null, errors: [], results };

  const { payload, provider, providerErrors } = await runWithFallback(
    buildSystemPrompt(topics || []),
    buildUserPrompt(list),
    'object',
    {
      providers: providerOrder(),
      timeoutMs: timeoutMs || Number(process.env.NEWS_AI_TIMEOUT_MS || 60000),
      // ~250 token đầu ra mỗi bài + dư cho phần suy luận "low".
      maxTokens: Math.min(6000, 900 + list.length * 450),
      temperature: 0.3,
    },
  );

  const rows = Array.isArray(payload?.items) ? payload.items : Array.isArray(payload) ? payload : [];
  const wanted = new Set(list.map((a) => String(a.id)));
  for (const row of rows) {
    const id = String(row?.id || '');
    if (!wanted.has(id)) continue;
    const titleVi = cleanLine(row.titleVi, MAX_TITLE_LEN);
    const summaryVi = cleanLine(row.summaryVi, MAX_SUMMARY_LEN);
    if (titleVi.length < 4 || summaryVi.length < 30) continue;
    results.set(id, {
      titleVi,
      summaryVi,
      topics: normalizeTopics ? normalizeTopics(row.topics) : [],
    });
  }

  return {
    ok: results.size > 0,
    provider,
    errors: results.size ? [] : providerErrors.length ? providerErrors : ['no_valid_items'],
    results,
  };
}

module.exports = { summarizeNewsBatchVi, buildSystemPrompt, buildUserPrompt };
