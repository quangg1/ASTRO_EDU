/**
 * Embedding qua Neon AI Gateway (/v1/embeddings, OpenAI-compatible).
 * Mặc định qwen3-embedding-0-6b, 1024 chiều (khớp cột vector(1024)).
 * Qwen3: câu hỏi cần tiền tố "Instruct: …\nQuery: …", tài liệu thì để nguyên.
 */
const { EMBED_DIM } = require('./ragDb');

const MODEL = process.env.RAG_EMBED_MODEL || 'qwen3-embedding-0-6b';
const TIMEOUT_MS = Number(process.env.RAG_EMBED_TIMEOUT_MS || 12000);
const QUERY_INSTRUCT =
  'Instruct: Cho một câu hỏi của người học về thiên văn học (tiếng Việt), tìm đoạn bài học/tài liệu trả lời được câu hỏi đó\nQuery: ';

function gatewayConfig() {
  const host = String(process.env.NEON_AI_GATEWAY_BASE_URL || '').trim().replace(/\/$/, '');
  const token = String(process.env.NEON_AI_GATEWAY_TOKEN || '').trim();
  return host && token ? { host, token } : null;
}

function isEmbeddingConfigured() {
  return Boolean(gatewayConfig());
}

/** @param {string[]} inputs @returns {Promise<number[][] | null>} null khi gateway lỗi/chưa có credits */
async function embedTexts(inputs) {
  const cfg = gatewayConfig();
  if (!cfg || !inputs.length) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${cfg.host}/v1/embeddings`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, input: inputs, dimensions: EMBED_DIM }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const reason = data?.error?.message || data?.unavailable_reason || res.statusText;
      console.warn(`[rag] embeddings ${res.status}: ${String(reason).slice(0, 160)}`);
      return null;
    }
    const rows = Array.isArray(data.data) ? [...data.data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)) : [];
    const out = rows.map((r) => r.embedding);
    return out.length === inputs.length && out.every((v) => Array.isArray(v) && v.length === EMBED_DIM) ? out : null;
  } catch (e) {
    console.warn('[rag] embeddings failed:', e?.name === 'AbortError' ? 'timeout' : e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function embedQuery(text) {
  const out = await embedTexts([QUERY_INSTRUCT + String(text || '').slice(0, 2000)]);
  return out ? out[0] : null;
}

module.exports = { embedTexts, embedQuery, isEmbeddingConfigured, EMBED_MODEL: MODEL };
