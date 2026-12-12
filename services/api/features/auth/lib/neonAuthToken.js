/**
 * Xác thực JWT do Neon Auth (Managed Better Auth) phát hành.
 *
 * - Thuật toán: EdDSA (Ed25519), khóa công khai lấy từ JWKS của branch.
 * - Token sống 15 phút, không có custom claim. Payload là user của Better Auth:
 *   `sub` (= `id`), `email`, `name`, `emailVerified`, `image`, `role`, `banned`, …
 * - `iss`/`aud`: tài liệu Neon ghi là origin của Auth URL (không có path); một số
 *   môi trường dùng nguyên Auth URL. Chấp nhận cả hai — chữ ký vẫn phải khớp JWKS
 *   của đúng branch nên không nới lỏng gì đáng kể.
 *
 * Env: NEON_AUTH_BASE_URL (bắt buộc), NEON_AUTH_JWKS_URL (tùy chọn,
 * mặc định `${NEON_AUTH_BASE_URL}/.well-known/jwks.json`).
 */
const { createRemoteJWKSet, jwtVerify } = require('jose');

const ALGORITHMS = ['EdDSA'];
const CLOCK_TOLERANCE_SEC = 5;

function trimTrailingSlash(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

/** Đọc cấu hình từ env; trả null khi Neon Auth chưa được cấu hình. */
function readNeonAuthConfig(env = process.env) {
  const baseUrl = trimTrailingSlash(env.NEON_AUTH_BASE_URL);
  if (!baseUrl) return null;
  let origin;
  try {
    origin = new URL(baseUrl).origin;
  } catch {
    return null;
  }
  const jwksUrl = trimTrailingSlash(env.NEON_AUTH_JWKS_URL) || `${baseUrl}/.well-known/jwks.json`;
  return { baseUrl, origin, jwksUrl };
}

function pickString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Chuẩn hóa payload — chịu được thiếu trường hoặc tên kiểu snake_case. */
function normalizeNeonClaims(payload) {
  const sub = pickString(payload.sub) || pickString(payload.id);
  const email = pickString(payload.email);
  const rawVerified = payload.emailVerified ?? payload.email_verified;
  return {
    sub,
    email: email ? email.toLowerCase() : null,
    name: pickString(payload.name),
    image: pickString(payload.image) || pickString(payload.picture),
    emailVerified: rawVerified === true || rawVerified === 'true',
    banned: payload.banned === true,
  };
}

/**
 * @param {{ baseUrl: string, origin?: string, jwksUrl?: string, jwks?: Function }} options
 *   `jwks` cho phép test truyền `createLocalJWKSet(...)` thay vì gọi mạng.
 * @returns {(token: string) => Promise<ReturnType<typeof normalizeNeonClaims>>}
 */
function createNeonTokenVerifier({ baseUrl, origin, jwksUrl, jwks } = {}) {
  const base = trimTrailingSlash(baseUrl);
  if (!base) throw new Error('createNeonTokenVerifier: thiếu baseUrl');
  const baseOrigin = origin || new URL(base).origin;
  const keySet = jwks || createRemoteJWKSet(new URL(jwksUrl || `${base}/.well-known/jwks.json`));
  const accepted = Array.from(new Set([baseOrigin, base]));

  return async function verifyNeonToken(token) {
    const { payload } = await jwtVerify(token, keySet, {
      algorithms: ALGORITHMS,
      issuer: accepted,
      audience: accepted,
      requiredClaims: ['sub', 'exp'],
      clockTolerance: CLOCK_TOLERANCE_SEC,
    });
    const claims = normalizeNeonClaims(payload);
    if (!claims.sub) throw new Error('Neon token thiếu sub');
    return claims;
  };
}

let cachedVerifier = null;
let cachedKey = '';

/** Verifier mặc định dựng từ env (cache JWKS giữa các request). Null nếu chưa cấu hình. */
function getDefaultNeonTokenVerifier(env = process.env) {
  const config = readNeonAuthConfig(env);
  if (!config) return null;
  const key = `${config.baseUrl}|${config.jwksUrl}`;
  if (!cachedVerifier || cachedKey !== key) {
    cachedVerifier = createNeonTokenVerifier(config);
    cachedKey = key;
  }
  return cachedVerifier;
}

module.exports = {
  readNeonAuthConfig,
  normalizeNeonClaims,
  createNeonTokenVerifier,
  getDefaultNeonTokenVerifier,
};
