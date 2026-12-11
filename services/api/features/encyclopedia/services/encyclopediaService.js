const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { parseEncyclopediaArticle } = require('@galaxies/contracts');
const { AppError } = require('../../../shared/errors');
const { encyclopediaArticleRepository: repo } = require('../repositories/encyclopediaArticleRepository');

/**
 * Nguồn sự thật: collection `encyclopediaarticles`.
 * data/encyclopedia/*.json chỉ là seed: nạp vào DB khi khởi động / bằng script, và là bản dự phòng
 * khi DB chưa kết nối (dev không có Mongo, test).
 */
const SEED_DIR = path.join(__dirname, '../../../data/encyclopedia');
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,119}$/;

const hashOf = (value) => crypto.createHash('sha1').update(JSON.stringify(value)).digest('hex');
const dbReady = () => mongoose.connection.readyState === 1;

/** Mặt Trời trước, rồi theo khoảng cách. */
const byDistance = (a, b) => (a.facts?.distanceMkm ?? -1) - (b.facts?.distanceMkm ?? -1);

function readSeedArticles() {
  if (!fs.existsSync(SEED_DIR)) return [];
  return fs
    .readdirSync(SEED_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const raw = JSON.parse(fs.readFileSync(path.join(SEED_DIR, f), 'utf8'));
      const article = parseEncyclopediaArticle(raw);
      return { file: f, article, hash: hashOf(article) };
    })
    .sort((a, b) => byDistance(a.article, b.article));
}

let seedCache = null;
function seedArticles() {
  if (!seedCache) seedCache = readSeedArticles();
  return seedCache;
}

function toDocFields(article) {
  const { updatedAt, ...rest } = article;
  return { ...rest, reviewedAt: updatedAt };
}

function fromDoc(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    titleVi: doc.titleVi,
    titleEn: doc.titleEn,
    kickerVi: doc.kickerVi,
    leadVi: doc.leadVi,
    facts: doc.facts,
    sections: doc.sections,
    checks: doc.checks,
    timeline: doc.timeline || [],
    sources: doc.sources || [],
    updatedAt: doc.reviewedAt,
  };
}

const summaryOf = (a) => ({
  id: a.id,
  titleVi: a.titleVi,
  titleEn: a.titleEn,
  kickerVi: a.kickerVi,
  leadVi: a.leadVi,
  facts: a.facts,
  updatedAt: a.updatedAt ?? a.reviewedAt,
});

/** Đọc DB; DB chưa sẵn sàng hoặc lỗi → `null` để gọi nơi dùng seed. */
async function fromDb(fn) {
  if (!dbReady()) return null;
  try {
    return await fn();
  } catch (err) {
    console.warn('[encyclopedia] đọc DB lỗi, dùng seed:', err?.message || err);
    return null;
  }
}

async function list() {
  const rows = await fromDb(() => repo.listPublishedSummaries());
  if (rows && rows.length) return { items: rows.map(summaryOf).sort(byDistance), source: 'db' };
  return { items: seedArticles().map((s) => summaryOf(s.article)), source: 'seed' };
}

async function get(id) {
  const key = String(id || '').trim();
  if (!ID_RE.test(key)) throw AppError.badRequest('Mã bài không hợp lệ');
  const doc = await fromDb(() => repo.findPublished(key));
  if (doc) return { article: fromDoc(doc), source: 'db' };
  // DB có dữ liệu nhưng bài bị ẩn → không lộ bản seed.
  const hidden = await fromDb(() => repo.findAnyById(key));
  if (!hidden) {
    const seed = seedArticles().find((s) => s.article.id === key);
    if (seed) return { article: seed.article, source: 'seed' };
  }
  throw AppError.notFound('Chưa có bài bách khoa này');
}

/** Cho đồ thị tri thức: bài đã publish (DB, hoặc seed nếu DB trống). */
async function listForGraph() {
  const rows = await fromDb(() => repo.listPublishedForGraph());
  if (rows && rows.length) return rows;
  return seedArticles().map((s) => s.article);
}

/**
 * Đồng bộ seed → DB. Bài chưa có: thêm. Bài origin 'seed' mà file đổi: cập nhật.
 * Bài đã sửa trong Studio (origin 'cms'): giữ nguyên.
 */
async function syncSeed({ dryRun = false } = {}) {
  const existing = new Map((await repo.listSeedState()).map((d) => [d.id, d]));
  const plan = [];
  for (const { article, hash } of seedArticles()) {
    const cur = existing.get(article.id);
    let action = 'unchanged';
    if (!cur) action = 'insert';
    else if (cur.origin === 'cms') action = 'skip-cms';
    else if (cur.seedHash !== hash) action = 'update';
    plan.push({ id: article.id, action });
    if (dryRun || (action !== 'insert' && action !== 'update')) continue;
    await repo.upsertById(
      article.id,
      { ...toDocFields(article), origin: 'seed', seedHash: hash, revision: (cur?.revision || 0) + 1, published: true },
      { incRevision: false },
    );
  }
  return plan;
}

/** Studio: thay toàn bộ nội dung bài (đã kiểm bằng zod). */
async function saveFromStudio(id, body, { userId } = {}) {
  const key = String(id || '').trim();
  let article;
  try {
    article = parseEncyclopediaArticle({ ...body, id: key });
  } catch (err) {
    throw AppError.validation('Bài bách khoa không hợp lệ', err?.issues || err?.message);
  }
  const cur = await repo.findAnyById(key);
  const saved = await repo.upsertById(
    key,
    {
      ...toDocFields(article),
      origin: 'cms',
      updatedBy: userId ? String(userId) : null,
      revision: (cur?.revision || 0) + 1,
      ...(typeof body?.published === 'boolean' ? { published: body.published } : {}),
    },
    { incRevision: false },
  );
  return fromDoc(saved);
}

module.exports = {
  list,
  get,
  listForGraph,
  syncSeed,
  saveFromStudio,
  /** test / script */
  _readSeedArticles: readSeedArticles,
};
