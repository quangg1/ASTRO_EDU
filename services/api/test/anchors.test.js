process.env.JWT_SECRET ||= 'test-secret';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {
  anchorHref,
  anchorUnitId,
  angularDistanceDeg,
  defaultUrnHref,
  getNeighbors,
  parseAnchorUnitId,
  parseBodyAnchorSet,
  parseUrn,
} = require('@galaxies/contracts');
const anchors = require('../features/anchors/services/anchorService');
const { buildGraphFromSources } = require('../features/graph/lib/buildGraphFromSources');

const sets = anchors._readSeedSets();
const all = sets.flatMap((s) => s.anchors);
const conceptsFile = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/concepts.json'), 'utf8'));
const concepts = conceptsFile.concepts || conceptsFile;
const conceptIds = new Set(concepts.map((c) => c.id));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/graph/catalogEntities.json'), 'utf8')).entities;
const entityIds = new Set(['sun', ...catalog.map((e) => e.id)]);
const articleIds = new Set(fs.readdirSync(path.join(__dirname, '../data/encyclopedia')).map((f) => f.replace(/\.json$/, '')));

test('lô đầu: Mặt Trăng, Sao Hỏa, Trái Đất, Titan, Europa', () => {
  assert.deepEqual(
    sets.map((s) => s.bodyId).sort(),
    ['moon-europa', 'moon-luna', 'moon-titan', 'planet-earth', 'planet-mars'],
  );
  assert.ok(all.length >= 20);
});

test('mọi id tham chiếu đều tồn tại (concept, thiên thể, tàu, bài bách khoa)', () => {
  for (const a of all) {
    assert.ok(entityIds.has(a.bodyId), `${a.id}: thiên thể ${a.bodyId}`);
    for (const c of a.conceptIds) assert.ok(conceptIds.has(c), `${a.id}: concept ${c}`);
    for (const q of a.checks) assert.ok(conceptIds.has(q.conceptId), `${a.id}/${q.id}: ${q.conceptId}`);
    for (const m of a.missionEntityIds) assert.ok(entityIds.has(m), `${a.id}: tàu ${m}`);
    if (a.article) assert.ok(articleIds.has(a.article.id), `${a.id}: bài ${a.article.id}`);
  }
});

test('ảnh: chỉ từ thư viện NASA, có nguồn + giấy phép', () => {
  for (const a of all) {
    for (const m of a.media) {
      assert.match(m.url, /^https:\/\/images-assets\.nasa\.gov\//, `${a.id}: ${m.url}`);
      assert.ok(m.credit && m.license && m.sourceUrl, `${a.id}: thiếu nguồn`);
    }
  }
});

test('id câu hỏi không trùng (kể cả với bách khoa)', () => {
  const seen = new Set();
  const encDir = path.join(__dirname, '../data/encyclopedia');
  for (const f of fs.readdirSync(encDir)) {
    const art = JSON.parse(fs.readFileSync(path.join(encDir, f), 'utf8'));
    for (const list of Object.values(art.checks)) for (const q of list) seen.add(q.id);
  }
  for (const a of all) for (const q of a.checks) {
    assert.ok(!seen.has(q.id), `trùng ${q.id}`);
    seen.add(q.id);
  }
});

test('schema chặn bodyId lệch file và id trùng', () => {
  const one = all[0];
  assert.throws(() => parseBodyAnchorSet({ bodyId: 'planet-venus', anchors: [one] }), /bodyId/);
  assert.throws(() => parseBodyAnchorSet({ bodyId: one.bodyId, anchors: [one, one] }), /trùng id/);
});

test('URN + đơn vị học + link deep-link vào Explore', () => {
  assert.equal(parseUrn('anchor:planet-mars/jezero')?.kind, 'anchor');
  assert.equal(parseUrn('anchor:planet-mars'), null);
  assert.equal(defaultUrnHref('anchor:planet-mars/jezero'), '/explore?entity=planet-mars&anchor=jezero');
  assert.equal(anchorHref('moon-luna', 'apollo-11'), '/explore?entity=moon-luna&anchor=apollo-11');
  const unit = anchorUnitId('moon-luna', 'apollo-11');
  assert.deepEqual(parseAnchorUnitId(unit), { bodyId: 'moon-luna', anchorId: 'apollo-11' });
  assert.equal(parseAnchorUnitId('enc:planet-mars:beginner'), null);
});

test('khoảng cách góc: Gale ↔ Jezero ~ 60°, cùng điểm = 0', () => {
  const mars = sets.find((s) => s.bodyId === 'planet-mars').anchors;
  const gale = mars.find((a) => a.id === 'gale');
  const jezero = mars.find((a) => a.id === 'jezero');
  const d = angularDistanceDeg(gale, jezero);
  assert.ok(d > 55 && d < 70, String(d));
  assert.equal(Math.round(angularDistanceDeg(gale, gale) * 1000), 0);
});

test('đồ thị: thiên thể → nhóm "Địa danh", địa danh → tàu + khái niệm + bài', () => {
  const index = buildGraphFromSources({
    anchors: all,
    entities: catalog,
    concepts: concepts.map((c) => ({ ...c, published: true })),
    articles: [{ id: 'planet-mars', titleVi: 'Sao Hỏa' }],
  });
  const mars = getNeighbors(index, 'entity:planet-mars', { expandViaConcepts: false });
  const group = mars.groups.find((g) => g.kind === 'anchor');
  assert.ok(group && group.total >= 6);
  assert.ok(group.items.some((i) => i.href === '/explore?entity=planet-mars&anchor=jezero'));
  const jezero = getNeighbors(index, 'anchor:planet-mars/jezero');
  const linked = jezero.groups.flatMap((g) => g.items.map((i) => i.urn));
  assert.ok(linked.includes('entity:sc-perseverance'));
  assert.ok(linked.includes('concept:atmosphere'));
  assert.ok(linked.includes('article:planet-mars'));
});

test('không có DB: đọc seed, lọc theo thiên thể, id lạ bị chặn', async () => {
  const { items, source } = await anchors.list({ body: 'planet-mars' });
  assert.equal(source, 'seed');
  assert.ok(items.every((i) => i.bodyId === 'planet-mars'));
  assert.ok(!('paragraphs' in items[0]), 'danh sách chỉ có tóm tắt');
  const { anchor } = await anchors.get('moon-luna', 'apollo-11');
  assert.equal(anchor.titleEn, 'Tranquility Base');
  await assert.rejects(() => anchors.get('moon-luna', '../x'), /không hợp lệ/);
  await assert.rejects(() => anchors.get('moon-luna', 'nope'), /Chưa có địa danh/);
});
