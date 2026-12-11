const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { SurfaceAnchorSchema, parseBodyAnchorSet, summarizeAnchor } = require('@galaxies/contracts');
const { AppError } = require('../../../shared/errors');
const { surfaceAnchorRepository: repo } = require('../repositories/surfaceAnchorRepository');

/**
 * Nguồn sự thật: collection `surfaceanchors`. data/anchors/<bodyId>.json là seed — nạp khi khởi động /
 * bằng script, và là bản dự phòng khi DB chưa kết nối.
 */
const SEED_DIR = path.join(__dirname, '../../../data/anchors');
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;

const hashOf = (v) => crypto.createHash('sha1').update(JSON.stringify(v)).digest('hex');
const dbReady = () => mongoose.connection.readyState === 1;
const byOrder = (a, b) => a.bodyId.localeCompare(b.bodyId) || a.order - b.order || a.id.localeCompare(b.id);

function readSeedSets() {
  if (!fs.existsSync(SEED_DIR)) return [];
  return fs
    .readdirSync(SEED_DIR)
    // `_*.json` là file làm việc (vd. ứng viên ảnh), không phải seed.
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => parseBodyAnchorSet(JSON.parse(fs.readFileSync(path.join(SEED_DIR, f), 'utf8'))));
}

let seedCache = null;
function seedAnchors() {
  if (!seedCache) seedCache = readSeedSets().flatMap((s) => s.anchors).sort(byOrder);
  return seedCache;
}

function toDocFields(a) {
  const { id, ...rest } = a;
  return { ...rest, anchorId: id };
}

function fromDoc(doc) {
  if (!doc) return null;
  return {
    id: doc.anchorId,
    bodyId: doc.bodyId,
    lat: doc.lat,
    lng: doc.lng,
    kind: doc.kind,
    titleVi: doc.titleVi,
    titleEn: doc.titleEn,
    blurbVi: doc.blurbVi,
    paragraphs: doc.paragraphs || [],
    stats: doc.stats || [],
    conceptIds: doc.conceptIds || [],
    ...(doc.article ? { article: doc.article } : {}),
    missionEntityIds: doc.missionEntityIds || [],
    media: doc.media || [],
    checks: doc.checks || [],
    viewDistance: doc.viewDistance ?? 1.8,
    order: doc.order ?? 0,
  };
}

async function fromDb(fn) {
  if (!dbReady()) return null;
  try {
    return await fn();
  } catch (err) {
    console.warn('[anchors] đọc DB lỗi, dùng seed:', err?.message || err);
    return null;
  }
}

function requireId(raw, label) {
  const v = String(raw || '').trim();
  if (!ID_RE.test(v)) throw AppError.badRequest(`${label} không hợp lệ`);
  return v;
}

/** Tóm tắt (đủ vẽ marker + danh sách). Có `body` thì chỉ của thiên thể đó. */
async function list({ body } = {}) {
  const bodyId = body ? requireId(body, 'Mã thiên thể') : null;
  const rows = await fromDb(() => repo.listPublished(bodyId ? { bodyId } : {}));
  if (rows && rows.length) return { items: rows.map((d) => summarizeAnchor(fromDoc(d))), source: 'db' };
  // DB đã có điểm neo cho thiên thể này nhưng đều ẩn → không lộ seed.
  if (rows && bodyId && (await fromDb(() => repo.countForBody(bodyId)))) return { items: [], source: 'db' };
  const items = seedAnchors().filter((a) => !bodyId || a.bodyId === bodyId);
  return { items: items.map(summarizeAnchor), source: 'seed' };
}

async function get(bodyRaw, anchorRaw) {
  const bodyId = requireId(bodyRaw, 'Mã thiên thể');
  const anchorId = requireId(anchorRaw, 'Mã địa danh');
  const doc = await fromDb(() => repo.findPublished(bodyId, anchorId));
  if (doc) return { anchor: fromDoc(doc), source: 'db' };
  const hidden = await fromDb(() => repo.findAny(bodyId, anchorId));
  if (!hidden) {
    const seed = seedAnchors().find((a) => a.bodyId === bodyId && a.id === anchorId);
    if (seed) return { anchor: seed, source: 'seed' };
  }
  throw AppError.notFound('Chưa có địa danh này');
}

/** Cho đồ thị tri thức + learning-state: đầy đủ, đã publish. */
async function listAllPublished() {
  const rows = await fromDb(() => repo.listPublished());
  if (rows && rows.length) return rows.map(fromDoc);
  return seedAnchors();
}

/** Seed → DB: thêm cái chưa có, cập nhật cái origin 'seed' mà file đổi, giữ cái đã sửa trong Studio. */
async function syncSeed({ dryRun = false } = {}) {
  const existing = new Map((await repo.listSeedState()).map((d) => [`${d.bodyId}/${d.anchorId}`, d]));
  const plan = [];
  for (const a of seedAnchors()) {
    const key = `${a.bodyId}/${a.id}`;
    const hash = hashOf(a);
    const cur = existing.get(key);
    let action = 'unchanged';
    if (!cur) action = 'insert';
    else if (cur.origin === 'cms') action = 'skip-cms';
    else if (cur.seedHash !== hash) action = 'update';
    plan.push({ id: key, action });
    if (dryRun || (action !== 'insert' && action !== 'update')) continue;
    await repo.upsertAnchor(a.bodyId, a.id, {
      ...toDocFields(a),
      origin: 'seed',
      seedHash: hash,
      revision: (cur?.revision || 0) + 1,
      published: true,
    });
  }
  return plan;
}

async function saveFromStudio(bodyRaw, anchorRaw, body, { userId } = {}) {
  const bodyId = requireId(bodyRaw, 'Mã thiên thể');
  const anchorId = requireId(anchorRaw, 'Mã địa danh');
  let anchor;
  try {
    anchor = SurfaceAnchorSchema.parse({ ...body, id: anchorId, bodyId });
    for (const c of anchor.checks) if (c.answer >= c.options.length) throw new Error(`${c.id}: answer ngoài phạm vi`);
  } catch (err) {
    throw AppError.validation('Địa danh không hợp lệ', err?.issues || err?.message);
  }
  const cur = await repo.findAny(bodyId, anchorId);
  const saved = await repo.upsertAnchor(bodyId, anchorId, {
    ...toDocFields(anchor),
    origin: 'cms',
    updatedBy: userId ? String(userId) : null,
    revision: (cur?.revision || 0) + 1,
    ...(typeof body?.published === 'boolean' ? { published: body.published } : {}),
  });
  return fromDoc(saved);
}

module.exports = {
  list,
  get,
  listAllPublished,
  syncSeed,
  saveFromStudio,
  /** test / script */
  _readSeedSets: readSeedSets,
};
