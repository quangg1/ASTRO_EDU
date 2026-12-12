/**
 * Tìm kiếm lai: full-text (bỏ dấu, có cụm 2 âm tiết) + vector (pgvector cosine), gộp bằng RRF.
 * Câu hỏi nối tiếp ngắn ("tại sao vậy?") được ghép với câu hỏi trước + chủ đề đang xem.
 */
const { query, ensureSchema, isRagDbConfigured } = require('./ragDb');
const { embedQuery, isEmbeddingConfigured } = require('./gatewayEmbed');

const RRF_K = 60;
const MIN_COSINE = Number(process.env.RAG_MIN_COSINE || 0.42);
// Từ dừng so khớp CÓ DẤU (bỏ dấu trước thì "đỏ" trùng "đó", "sao" (ngôi sao) trùng "sao" (vì sao)…).
const STOP = new Set(
  'là và của có cho với các những một này đó thì mà khi được bị để từ trong ra vào lên xuống như nào gì bao nhiêu không thể hãy giúp mình tôi bạn em anh chị ơi nhé ạ vậy thế à hả cái việc về theo hay hoặc nên rất quá cũng đã đang sẽ tại vì trên dưới ở bởi nhau giữa'.split(' '),
);
// Bản không dấu cho người gõ không dấu (chấp nhận nhập nhằng kiểu "do" = đó/đỏ).
const STOP_ASCII = new Set([...STOP].map((w) => norm(w)).filter((w) => !['sao', 'do'].includes(w)));

function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

const TIME_INTENT_RE =
  /\b(toi nay|toi mai|dem nay|dem mai|hom nay|ngay mai|tuan nay|tuan sau|thang nay|thang sau|khi nao|luc nao|bao gio|sap toi|sap dien ra|ngay may|may gio)\b/;

/** Đồng nghĩa hay gặp (vector sẽ bắt phần còn lại khi có embedding). */
const SYNONYMS = [
  ['hố đen', 'lỗ đen'],
  ['dải ngân hà', 'ngân hà'],
  ['vệ tinh tự nhiên', 'mặt trăng'],
  ['sao chổi', 'comet'],
  ['tiểu hành tinh', 'asteroid'],
  ['sao lùn trắng', 'white dwarf'],
  ['siêu tân tinh', 'supernova'],
];

/** Thêm từ đồng nghĩa — GIỮ chế độ dấu của câu gốc (thêm từ có dấu vào câu không dấu sẽ đổi cả cách so khớp). */
function expandSynonyms(text, accented) {
  const t = String(text || '').normalize('NFC').toLowerCase();
  const probe = accented ? t : norm(t);
  const form = (w) => (accented ? w : norm(w));
  const extra = [];
  for (const group of SYNONYMS) {
    if (group.some((w) => probe.includes(form(w)))) extra.push(...group.map(form).filter((w) => !probe.includes(w)));
  }
  return extra.length ? `${text} ${extra.join(' ')}` : text;
}

/** Câu hỏi có dấu tiếng Việt không (gõ có dấu → so khớp có dấu, chính xác hơn). */
function hasDiacritics(text) {
  return /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(String(text || "").normalize("NFC"));
}

/** Âm tiết có nghĩa của câu hỏi — giữ dấu nếu người dùng gõ có dấu, ngược lại bỏ dấu (khớp lớp D). */
function queryTokens(text, accented = hasDiacritics(text)) {
  const toks = String(text || '')
    .normalize('NFC')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t && !STOP.has(t))
    .map((t) => (accented ? t : norm(t).replace(/[^a-z0-9]/g, '')))
    .filter((t) => accented || !STOP_ASCII.has(t))
    .filter((t) => t.length > 1)
    .slice(0, 24);
  return toks;
}

/** tsquery OR các âm tiết có nghĩa + cụm 2 âm tiết liền nhau (tiếng Việt ghép từ bằng âm tiết). */
function buildTsQuery(text, accented = hasDiacritics(text)) {
  const toks = queryTokens(text, accented);
  if (!toks.length) return null;
  const terms = new Set(toks);
  for (let i = 0; i + 1 < toks.length; i += 1) terms.add(`(${toks[i]} <-> ${toks[i + 1]})`);
  return [...terms].slice(0, 40).join(' | ');
}

/** Câu hỏi để truy xuất: ghép câu trước nếu câu hiện tại ngắn/chỉ trỏ, thêm chủ đề màn hình. */
function buildRetrievalQuery(messages, sessionContext) {
  const users = (messages || []).filter((m) => m.role === 'user').map((m) => (typeof m.content === 'string' ? m.content : ''));
  const last = users[users.length - 1] || '';
  const parts = [last];
  const followUp = last.length < 40 || /(này|đó|vậy|thế|nó|kia|ấy|tiếp)\s*\??$/i.test(last.trim());
  if (followUp && users.length >= 2) parts.unshift(users[users.length - 2]);
  const sc = sessionContext || {};
  const topic = sc.activeSectionTitle || sc.lessonTitle || sc.narrativeBeatName || sc.planet || '';
  if (topic && followUp) parts.push(topic);
  return parts.filter(Boolean).join('\n').slice(0, 1200);
}

/**
 * @returns {Promise<Array<{ id, sourceType, sourceId, title, section, href, content, score, via: string[] }>>}
 */
async function hybridSearch(text, { limit = 5, sourceTypes = null, boostSourceId = null } = {}) {
  if (!isRagDbConfigured() || !String(text || '').trim()) return [];
  await ensureSchema();
  const pool = 24;
  const typeFilter = Array.isArray(sourceTypes) && sourceTypes.length ? sourceTypes : null;
  const accented = hasDiacritics(text);
  text = expandSynonyms(text, accented);
  const ts = buildTsQuery(text, accented);

  const toks = queryTokens(text, accented);
  // Gõ có dấu → chỉ tính vị trí A/B/C (có dấu); gõ không dấu → chỉ tính lớp D (không dấu).
  const weightCase = accented
    ? "CASE w WHEN 'A' THEN 3 WHEN 'B' THEN 2 WHEN 'C' THEN 1 ELSE 0 END"
    : "CASE w WHEN 'D' THEN 1 ELSE 0 END";
  const bigrams = [];
  for (let i = 0; i + 1 < toks.length; i += 1) bigrams.push(`(${toks[i]} <-> ${toks[i + 1]})`);

  const [kw, vecRows] = await Promise.all([
    ts && toks.length
      ? query(
          // BM25 (k1=1.2, b=0.75) trên tsvector: tf có trọng số trường (tiêu đề A=3, mục B=2, nội dung C=1),
          // idf từ rag_terms; cộng thưởng khi khớp cụm 2 âm tiết ("sao hỏa", "mưa sao băng").
          `WITH p AS (
             SELECT (SELECT value FROM rag_stats WHERE key = 'n') AS n,
                    (SELECT value FROM rag_stats WHERE key = 'avgdl') AS avgdl
           ), cand AS (
             SELECT id, tsv, length(tsv) AS dl, title, section FROM rag_chunks
             WHERE tsv @@ to_tsquery('simple', $1) AND ($2::text[] IS NULL OR source_type = ANY($2))
             -- Không LIMIT ở đây: từ phổ biến ("sao") khớp gần hết kho, cắt trước khi chấm điểm sẽ bỏ sót đoạn đúng.
           ), tf AS (
             SELECT c.id, c.dl, u.lexeme,
                    (SELECT sum(${weightCase}) FROM unnest(u.weights) w) AS f
             FROM cand c, unnest(c.tsv) u WHERE u.lexeme = ANY($3::text[])
           ), bm AS (
             SELECT tf.id,
                    sum(ln(1 + (p.n - t.df + 0.5) / (t.df + 0.5)) * tf.f * 2.2
                        / (tf.f + 1.2 * (0.25 + 0.75 * tf.dl / p.avgdl))) AS s
             FROM tf JOIN rag_terms t ON t.term = tf.lexeme, p
             WHERE tf.f > 0
             GROUP BY tf.id
           )
           SELECT bm.id, bm.s + CASE WHEN $4::text IS NULL THEN 0
                                     ELSE 6 * ts_rank_cd(c.tsv, to_tsquery('simple', $4)) END
                         -- Gõ không dấu: lớp D không biết tiêu đề/mục → thưởng khi khớp tiêu đề/mục đã bỏ dấu.
                         + CASE WHEN $5::boolean THEN 0 ELSE coalesce(tb.s, 0) END AS r
           FROM bm JOIN cand c ON c.id = bm.id
           LEFT JOIN LATERAL (
             SELECT 2 * sum(ln(1 + (p.n - t.df + 0.5) / (t.df + 0.5))) AS s
             FROM unnest(tsvector_to_array(to_tsvector('simple', rag_norm(c.title || ' ' || c.section)))) w(lex)
             JOIN rag_terms t ON t.term = w.lex, p
             WHERE w.lex = ANY($3::text[])
           ) tb ON true
           ORDER BY r DESC LIMIT ${pool}`,
          [ts, typeFilter, toks, bigrams.length ? bigrams.join(' | ') : null, accented],
        ).then((r) => r.rows).catch((e) => (console.warn('[rag] bm25:', e.message), []))
      : [],
    (async () => {
      if (!isEmbeddingConfigured()) return [];
      const v = await embedQuery(text);
      if (!v) return [];
      const { rows } = await query(
        `SELECT id, 1 - (embedding <=> $1::vector) AS sim FROM rag_chunks
         WHERE embedding IS NOT NULL AND ($2::text[] IS NULL OR source_type = ANY($2))
         ORDER BY embedding <=> $1::vector LIMIT ${pool}`,
        [`[${v.join(',')}]`, typeFilter],
      );
      return rows.filter((r) => r.sim >= MIN_COSINE);
    })().catch((e) => (console.warn('[rag] vector:', e.message), [])),
  ]);

  // Gõ không dấu: vector của câu không dấu kém (lệch nghĩa) → tin từ khóa hơn.
  const weights = { kw: 1, vec: accented ? 1 : 0.35 };
  const fused = new Map();
  const add = (rows, tag) =>
    rows.forEach((r, i) => {
      const cur = fused.get(r.id) || { id: r.id, score: 0, via: [] };
      cur.score += weights[tag] / (RRF_K + i + 1);
      cur.via.push(tag);
      fused.set(r.id, cur);
    });
  add(kw, 'kw');
  add(vecRows, 'vec');
  if (!fused.size) return [];

  const ids = [...fused.keys()];
  const { rows: docs } = await query(
    'SELECT id, source_type, source_id, title, section, href, content FROM rag_chunks WHERE id = ANY($1)',
    [ids],
  );
  // Câu hỏi có ý thời gian ("tối mai", "khi nào"…) → ưu tiên sự kiện thiên văn trong lịch.
  const timeIntent = TIME_INTENT_RE.test(norm(text));
  const ranked = docs
    .map((d) => {
      const f = fused.get(d.id);
      let score = f.score;
      if (f.via.length === 2) score *= 1.15; // khớp cả từ khóa lẫn ngữ nghĩa
      if (boostSourceId && d.source_id === boostSourceId) score *= 1.25; // bài đang mở
      if (timeIntent && d.source_type === 'event') score *= 1.8;
      return {
        id: d.id,
        sourceType: d.source_type,
        sourceId: d.source_id,
        title: d.title,
        section: d.section,
        href: d.href,
        content: d.content,
        score,
        via: f.via,
      };
    })
    .sort((a, b) => b.score - a.score);

  // Không lấy quá 2 đoạn cùng một nguồn để đa dạng hơn.
  const perSource = new Map();
  const out = [];
  for (const r of ranked) {
    const k = `${r.sourceType}:${r.sourceId}`;
    if ((perSource.get(k) || 0) >= 2) continue;
    perSource.set(k, (perSource.get(k) || 0) + 1);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

const TYPE_LABEL = { lesson: 'Bài học', concept: 'Khái niệm', encyclopedia: 'Bách khoa', event: 'Sự kiện', community: 'Cộng đồng' };

/** Khối ngữ cảnh có đánh số để model trích dẫn [1], [2]… */
function formatRagContext(hits) {
  return hits
    .map((h, i) => {
      const head = `[${i + 1}] ${TYPE_LABEL[h.sourceType] || h.sourceType}: ${h.title}${h.section ? ` › ${h.section}` : ''}`;
      return `${head}\n${h.content}`;
    })
    .join('\n\n---\n\n');
}

function ragSourcesForClient(hits) {
  return hits.map((h, i) => ({
    n: i + 1,
    type: h.sourceType,
    title: h.title,
    section: h.section || null,
    href: h.href || null,
  }));
}

module.exports = { hybridSearch, buildRetrievalQuery, formatRagContext, ragSourcesForClient, buildTsQuery, queryTokens };
