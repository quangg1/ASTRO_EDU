const fetch = require('node-fetch');
const { extractFirstJsonArray, extractFirstJsonObject } = require('./json');

const GROQ_BASE_URL = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

const DEFAULT_TIMEOUT_MS = 45000;

function parseJsonContent(content, output) {
  if (output === 'array') return extractFirstJsonArray(content);
  return extractFirstJsonObject(content);
}

function csv(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * POST OpenAI-compatible /chat/completions với timeout. Trả `message.content` (chuỗi).
 * Lỗi HTTP / timeout → throw (người gọi gom vào providerErrors).
 */
async function postChatCompletion(url, token, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`http_${res.status}`);
    const data = await res.json();
    const choice = data?.choices?.[0];
    const content = choice?.message?.content || '';
    if (!content.trim()) throw new Error(`empty_content_${choice?.finish_reason || 'unknown'}`);
    return { content, usage: data?.usage || null };
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('timeout');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// ── Groq ────────────────────────────────────────────────────────────────────

async function callGroq(systemPrompt, userPrompt, output = 'object', opts = {}) {
  if (!GROQ_API_KEY) return null;
  const { content } = await postChatCompletion(
    `${GROQ_BASE_URL}/chat/completions`,
    GROQ_API_KEY,
    {
      model: GROQ_MODEL,
      temperature: opts.temperature ?? 0.25,
      ...(opts.maxTokens ? { max_tokens: opts.maxTokens } : {}),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    },
    opts.timeoutMs || DEFAULT_TIMEOUT_MS,
  ).catch((e) => {
    throw new Error(`groq_failed_${e.message}`);
  });
  return parseJsonContent(content, output);
}

// ── Neon AI Gateway (OpenAI-compatible, host trơn → `${host}/v1/chat/completions`) ──

function neonGatewayConfig() {
  const host = String(process.env.NEON_AI_GATEWAY_BASE_URL || '').trim().replace(/\/+$/, '');
  const token = String(process.env.NEON_AI_GATEWAY_TOKEN || '').trim();
  return host && token ? { host, token } : null;
}

function isNeonGatewayConfigured() {
  return Boolean(neonGatewayConfig());
}

/** Danh sách model thử lần lượt: tham số → NEON_AI_MODELS (CSV) → mặc định. */
function neonModels(override) {
  const list = Array.isArray(override) ? override : csv(override);
  if (list.length) return list;
  const fromEnv = csv(process.env.NEON_AI_MODELS);
  return fromEnv.length ? fromEnv : ['kimi-k3-1-pro-fast'];
}

/**
 * Model suy luận (kimi-k3…) phải có `reasoning_effort`, nếu không sẽ "nghĩ" hết
 * max_tokens và trả content rỗng. NEON_AI_REASONING_EFFORT=off để không gửi.
 */
function neonReasoningEffort() {
  const v = String(process.env.NEON_AI_REASONING_EFFORT || 'low').trim().toLowerCase();
  return v === 'off' || v === 'none' ? null : v;
}

async function callNeonGateway(systemPrompt, userPrompt, output = 'object', opts = {}) {
  const cfg = neonGatewayConfig();
  if (!cfg) return null;
  const effort = neonReasoningEffort();
  const errors = [];
  for (const model of neonModels(opts.models)) {
    try {
      const { content } = await postChatCompletion(
        `${cfg.host}/v1/chat/completions`,
        cfg.token,
        {
          model,
          temperature: opts.temperature ?? 0.25,
          max_tokens: opts.maxTokens || 2000,
          ...(effort ? { reasoning_effort: effort } : {}),
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
        opts.timeoutMs || DEFAULT_TIMEOUT_MS,
      );
      const parsed = parseJsonContent(content, output);
      if (parsed) return parsed;
      errors.push(`${model}:invalid_json`);
    } catch (e) {
      errors.push(`${model}:${e.message}`);
    }
  }
  throw new Error(`neon_failed_${errors.join('|')}`);
}

const PROVIDERS = {
  neon: callNeonGateway,
  groq: callGroq,
};

/**
 * Gọi lần lượt các provider tới khi có JSON hợp lệ.
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {'object'|'array'} output
 * @param {{ providers?: string[], models?: string[]|string, timeoutMs?: number, maxTokens?: number, temperature?: number }} [opts]
 *   `providers` mặc định ['groq'] (giữ hành vi cũ cho các task hiện có).
 * @returns {Promise<{ payload: any, provider: string|null, providerErrors: string[] }>}
 */
async function runWithFallback(systemPrompt, userPrompt, output = 'object', opts = {}) {
  let payload = null;
  let provider = null;
  const providerErrors = [];
  const order = Array.isArray(opts.providers) && opts.providers.length ? opts.providers : ['groq'];
  for (const name of order) {
    const call = PROVIDERS[name];
    if (!call) {
      providerErrors.push(`${name}:unknown_provider`);
      continue;
    }
    try {
      payload = await call(systemPrompt, userPrompt, output, opts);
      if (payload) {
        provider = name;
        break;
      }
      providerErrors.push(`${name}:not_configured`);
    } catch (e) {
      providerErrors.push(`${name}:${e.message}`);
    }
  }
  return { payload, provider, providerErrors };
}

module.exports = {
  runWithFallback,
  isNeonGatewayConfigured,
  neonGatewayConfig,
  neonModels,
  neonReasoningEffort,
};
