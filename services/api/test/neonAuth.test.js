/**
 * POST /auth/neon — verify JWT Neon Auth (EdDSA/JWKS) + liên kết user Mongo.
 * Không gọi mạng, không chạm MongoDB: khóa Ed25519 sinh tại chỗ, JWKS cục bộ,
 * model User được thay bằng bản giả trong bộ nhớ.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPair, exportJWK, createLocalJWKSet, SignJWT } = require('jose');

const {
  createNeonTokenVerifier,
  normalizeNeonClaims,
  readNeonAuthConfig,
} = require('../features/auth/lib/neonAuthToken');
const { findOrLinkNeonUser } = require('../features/auth/lib/neonUser');
const { loginWithNeon } = require('../features/auth/services/authAccountService');
const { verifyToken } = require('../features/auth/lib/jwt');
const { neonLoginBody } = require('../features/auth/schemas/authSchemas');

const BASE_URL = 'https://ep-test-123.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth';
const ORIGIN = new URL(BASE_URL).origin;

async function makeKeys(kid = 'test-key') {
  const { publicKey, privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519' });
  const jwk = { ...(await exportJWK(publicKey)), kid, alg: 'EdDSA', use: 'sig' };
  return { privateKey, jwks: createLocalJWKSet({ keys: [jwk] }), kid };
}

function signToken(keys, claims = {}, { issuer = ORIGIN, audience = ORIGIN, expiresIn = '15m', iat } = {}) {
  const jwt = new SignJWT({
    id: 'neon-user-1',
    email: 'Learner@Example.com',
    name: 'Learner',
    emailVerified: true,
    image: null,
    role: 'user',
    banned: false,
    ...claims,
  })
    .setProtectedHeader({ alg: 'EdDSA', kid: keys.kid })
    .setSubject(claims.sub || 'neon-user-1')
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expiresIn);
  if (iat !== undefined) jwt.setIssuedAt(iat);
  else jwt.setIssuedAt();
  return jwt.sign(keys.privateKey);
}

/** Model User giả: đủ `findOne` / `create` / `save` cho luồng liên kết. */
function fakeUserModel(seed = []) {
  let nextId = 1;
  const rows = [];
  const wrap = (data) => {
    const doc = { _id: data._id || `u${nextId++}`, role: 'student', accountStatus: 'active', ...data };
    doc.saveCount = 0;
    doc.save = async () => {
      doc.saveCount += 1;
      return doc;
    };
    rows.push(doc);
    return doc;
  };
  seed.forEach(wrap);
  return {
    rows,
    async findOne(query) {
      return (
        rows.find((r) => Object.entries(query).every(([k, v]) => r[k] === v)) || null
      );
    },
    async create(data) {
      if (data.email && rows.some((r) => r.email === data.email)) {
        const err = new Error('E11000 duplicate key');
        err.code = 11000;
        throw err;
      }
      return wrap(data);
    },
  };
}

// --- Verifier ------------------------------------------------------------------

test('verifier accepts a valid EdDSA token and normalizes claims', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const claims = await verify(await signToken(keys));
  assert.equal(claims.sub, 'neon-user-1');
  assert.equal(claims.email, 'learner@example.com');
  assert.equal(claims.name, 'Learner');
  assert.equal(claims.emailVerified, true);
  assert.equal(claims.banned, false);
});

test('verifier accepts iss/aud equal to the full Auth URL as well as its origin', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: `${BASE_URL}/`, jwks: keys.jwks });
  const claims = await verify(await signToken(keys, {}, { issuer: BASE_URL, audience: BASE_URL }));
  assert.equal(claims.sub, 'neon-user-1');
});

test('verifier rejects a foreign issuer', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const token = await signToken(keys, {}, { issuer: 'https://evil.example.com' });
  await assert.rejects(() => verify(token), (err) => err.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED');
});

test('verifier rejects a foreign audience', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const token = await signToken(keys, {}, { audience: 'https://other-app.example.com' });
  await assert.rejects(() => verify(token), (err) => err.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED');
});

test('verifier rejects an expired token', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const past = Math.floor(Date.now() / 1000) - 3600;
  const token = await signToken(keys, {}, { iat: past - 900, expiresIn: past });
  await assert.rejects(() => verify(token), (err) => err.code === 'ERR_JWT_EXPIRED');
});

test('verifier rejects a token signed by a key not in the JWKS', async () => {
  const trusted = await makeKeys('trusted');
  const attacker = await makeKeys('trusted'); // cùng kid, khác khóa
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: trusted.jwks });
  const token = await signToken(attacker);
  await assert.rejects(() => verify(token), (err) => err.code === 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED');
});

test('verifier rejects HS256 tokens (algorithm pinned to EdDSA)', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const token = await new SignJWT({ email: 'x@y.z' })
    .setProtectedHeader({ alg: 'HS256', kid: keys.kid })
    .setSubject('neon-user-1')
    .setIssuer(ORIGIN)
    .setAudience(ORIGIN)
    .setExpirationTime('15m')
    .sign(new TextEncoder().encode('shared-secret-shared-secret-1234'));
  await assert.rejects(() => verify(token));
});

test('verifier rejects garbage', async () => {
  const keys = await makeKeys();
  const verify = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  await assert.rejects(() => verify('not-a-jwt'));
});

test('normalizeNeonClaims tolerates missing / snake_case fields', () => {
  assert.deepEqual(normalizeNeonClaims({ sub: 'a' }), {
    sub: 'a',
    email: null,
    name: null,
    image: null,
    emailVerified: false,
    banned: false,
  });
  const c = normalizeNeonClaims({ id: 'b', email_verified: true, picture: 'https://img', email: ' A@B.C ' });
  assert.equal(c.sub, 'b');
  assert.equal(c.emailVerified, true);
  assert.equal(c.image, 'https://img');
  assert.equal(c.email, 'a@b.c');
});

test('readNeonAuthConfig derives origin + default JWKS URL; null when unset', () => {
  assert.equal(readNeonAuthConfig({}), null);
  const cfg = readNeonAuthConfig({ NEON_AUTH_BASE_URL: `${BASE_URL}/` });
  assert.equal(cfg.baseUrl, BASE_URL);
  assert.equal(cfg.origin, ORIGIN);
  assert.equal(cfg.jwksUrl, `${BASE_URL}/.well-known/jwks.json`);
  const custom = readNeonAuthConfig({ NEON_AUTH_BASE_URL: BASE_URL, NEON_AUTH_JWKS_URL: 'https://jwks.test/keys' });
  assert.equal(custom.jwksUrl, 'https://jwks.test/keys');
});

// --- Liên kết user ----------------------------------------------------------------

const verifiedClaims = (over = {}) => ({
  sub: 'neon-user-1',
  email: 'learner@example.com',
  name: 'Learner',
  image: null,
  emailVerified: true,
  banned: false,
  ...over,
});

test('findOrLinkNeonUser returns the user already linked by neonAuthId', async () => {
  const UserModel = fakeUserModel([
    { _id: 'u-linked', email: 'other@example.com', neonAuthId: 'neon-user-1', displayName: 'Old', provider: 'neon', emailVerified: true },
  ]);
  const res = await findOrLinkNeonUser(verifiedClaims(), { UserModel });
  assert.equal(String(res.user._id), 'u-linked');
  assert.equal(res.created, false);
  assert.equal(res.linked, false);
  assert.equal(res.user.displayName, 'Old', 'không ghi đè tên người dùng đã đặt');
});

test('findOrLinkNeonUser links an existing Google (Firebase) user by verified email and keeps their data', async () => {
  const UserModel = fakeUserModel([
    {
      _id: 'u-google',
      email: 'learner@example.com',
      firebaseUid: 'fb-1',
      googleId: 'g-1',
      provider: 'google',
      displayName: 'Google Learner',
      avatar: 'https://lh3/avatar',
      emailVerified: true,
      role: 'teacher',
    },
  ]);
  const res = await findOrLinkNeonUser(verifiedClaims(), { UserModel });
  assert.equal(String(res.user._id), 'u-google');
  assert.equal(res.linked, true);
  assert.equal(res.user.neonAuthId, 'neon-user-1');
  assert.equal(res.user.provider, 'neon');
  assert.equal(res.user.googleId, 'g-1');
  assert.equal(res.user.firebaseUid, 'fb-1');
  assert.equal(res.user.role, 'teacher');
  assert.equal(res.user.displayName, 'Google Learner');
  assert.equal(res.user.saveCount, 1);
  assert.equal(UserModel.rows.length, 1);
});

test('findOrLinkNeonUser links a legacy local (password) user by verified email', async () => {
  const UserModel = fakeUserModel([
    { _id: 'u-local', email: 'learner@example.com', provider: 'local', displayName: '', emailVerified: false },
  ]);
  const res = await findOrLinkNeonUser(verifiedClaims(), { UserModel });
  assert.equal(String(res.user._id), 'u-local');
  assert.equal(res.user.emailVerified, true);
  assert.equal(res.user.provider, 'neon');
  assert.equal(res.user.displayName, 'Learner', 'điền tên khi đang trống');
});

test('findOrLinkNeonUser refuses to link an existing user when the Neon email is NOT verified', async () => {
  const UserModel = fakeUserModel([
    { _id: 'u-victim', email: 'learner@example.com', provider: 'google', googleId: 'g-1', emailVerified: true },
  ]);
  await assert.rejects(
    () => findOrLinkNeonUser(verifiedClaims({ emailVerified: false }), { UserModel }),
    (err) => err.code === 'NEON_EMAIL_NOT_VERIFIED' && err.status === 403,
  );
  assert.equal(UserModel.rows[0].neonAuthId, undefined, 'không được gắn neonAuthId');
});

test('findOrLinkNeonUser does not create a user for an unverified email', async () => {
  const UserModel = fakeUserModel();
  await assert.rejects(
    () => findOrLinkNeonUser(verifiedClaims({ emailVerified: false }), { UserModel }),
    (err) => err.code === 'NEON_EMAIL_NOT_VERIFIED',
  );
  assert.equal(UserModel.rows.length, 0);
});

test('findOrLinkNeonUser creates a new user for a verified, unknown email', async () => {
  const UserModel = fakeUserModel();
  const res = await findOrLinkNeonUser(verifiedClaims({ email: 'new@example.com', name: null }), { UserModel });
  assert.equal(res.created, true);
  assert.equal(res.user.email, 'new@example.com');
  assert.equal(res.user.neonAuthId, 'neon-user-1');
  assert.equal(res.user.provider, 'neon');
  assert.equal(res.user.emailVerified, true);
  assert.equal(res.user.displayName, 'new');
});

test('findOrLinkNeonUser requires an email for unknown users', async () => {
  const UserModel = fakeUserModel();
  await assert.rejects(
    () => findOrLinkNeonUser(verifiedClaims({ email: null }), { UserModel }),
    (err) => err.code === 'NEON_EMAIL_REQUIRED',
  );
});

// --- Service end-to-end (verifier thật + JWKS cục bộ) --------------------------------

test('loginWithNeon issues the existing app session JWT for the linked Mongo user', async () => {
  const keys = await makeKeys();
  const verifyTokenFn = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const UserModel = fakeUserModel([
    { _id: 'u-google', email: 'learner@example.com', provider: 'google', displayName: 'G', emailVerified: true },
  ]);

  const res = await loginWithNeon(await signToken(keys), { verifyToken: verifyTokenFn, UserModel });
  assert.equal(res.linked, true);
  const appPayload = verifyToken(res.token);
  assert.equal(appPayload.sub, 'u-google');
  assert.equal(appPayload.email, 'learner@example.com');
  assert.equal(appPayload.provider, 'neon');
  assert.equal(appPayload.role, 'student');
});

test('loginWithNeon maps a bad token to 401 NEON_TOKEN_INVALID', async () => {
  const keys = await makeKeys();
  const other = await makeKeys();
  const verifyTokenFn = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  await assert.rejects(
    () => loginWithNeon('x.y.z', { verifyToken: verifyTokenFn, UserModel: fakeUserModel() }),
    (err) => err.status === 401 && err.code === 'NEON_TOKEN_INVALID',
  );
  const forged = await signToken(other);
  await assert.rejects(
    () => loginWithNeon(forged, { verifyToken: verifyTokenFn, UserModel: fakeUserModel() }),
    (err) => err.code === 'NEON_TOKEN_INVALID',
  );
});

test('loginWithNeon rejects deactivated app users and banned Neon users', async () => {
  const keys = await makeKeys();
  const verifyTokenFn = createNeonTokenVerifier({ baseUrl: BASE_URL, jwks: keys.jwks });
  const UserModel = fakeUserModel([
    { _id: 'u-off', email: 'learner@example.com', neonAuthId: 'neon-user-1', provider: 'neon', accountStatus: 'deactivated' },
  ]);
  const token = await signToken(keys);
  await assert.rejects(
    () => loginWithNeon(token, { verifyToken: verifyTokenFn, UserModel }),
    (err) => err.code === 'ACCOUNT_DEACTIVATED',
  );
  const banned = await signToken(keys, { banned: true });
  await assert.rejects(
    () => loginWithNeon(banned, { verifyToken: verifyTokenFn, UserModel: fakeUserModel() }),
    (err) => err.code === 'ACCOUNT_DEACTIVATED',
  );
});

test('loginWithNeon returns 503 when Neon Auth is not configured', async () => {
  const saved = process.env.NEON_AUTH_BASE_URL;
  delete process.env.NEON_AUTH_BASE_URL;
  try {
    await assert.rejects(() => loginWithNeon('a.b.c'), (err) => err.status === 503 && err.code === 'AUTH_UNAVAILABLE');
  } finally {
    if (saved !== undefined) process.env.NEON_AUTH_BASE_URL = saved;
  }
});

test('neonLoginBody requires a non-empty token', () => {
  assert.equal(neonLoginBody.safeParse({ token: 'a.b.c' }).success, true);
  assert.equal(neonLoginBody.safeParse({ token: '   ' }).success, false);
  assert.equal(neonLoginBody.safeParse({}).success, false);
  assert.equal(neonLoginBody.safeParse({ idToken: 'a.b.c' }).success, false);
});
