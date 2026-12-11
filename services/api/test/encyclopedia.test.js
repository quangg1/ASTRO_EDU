process.env.JWT_SECRET ||= 'test-secret';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {
  ENCYCLOPEDIA_DEPTHS,
  buildInfobox,
  buildCompareRows,
  checkpointPassed,
  encyclopediaHref,
  encyclopediaUnitId,
  getNeighbors,
  parseEncyclopediaUnitId,
} = require('@galaxies/contracts');
const encyclopedia = require('../features/encyclopedia/services/encyclopediaService');
const { buildGraphFromSources } = require('../features/graph/lib/buildGraphFromSources');

const seeds = encyclopedia._readSeedArticles().map((s) => s.article);
const byId = new Map(seeds.map((a) => [a.id, a]));
const conceptsFile = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/concepts.json'), 'utf8'));
const conceptIds = new Set((conceptsFile.concepts || conceptsFile).map((c) => c.id));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/graph/catalogEntities.json'), 'utf8')).entities;
const entityIds = new Set(['sun', ...catalog.map((e) => e.id)]);

test('đủ 9 bài (Mặt Trời + 8 hành tinh), xếp theo khoảng cách', () => {
  assert.deepEqual(
    seeds.map((a) => a.id),
    ['sun', 'planet-mercury', 'planet-venus', 'planet-earth', 'planet-mars', 'planet-jupiter', 'planet-saturn', 'planet-uranus', 'planet-neptune'],
  );
});

test('mọi concept, entity, tàu vũ trụ trong bài đều tồn tại', () => {
  for (const a of seeds) {
    assert.ok(entityIds.has(a.id), `${a.id}: entity`);
    for (const d of ENCYCLOPEDIA_DEPTHS) {
      for (const s of a.sections[d]) for (const c of s.conceptIds) assert.ok(conceptIds.has(c), `${a.id} mục: ${c}`);
      for (const q of a.checks[d]) assert.ok(conceptIds.has(q.conceptId), `${a.id}/${q.id}: ${q.conceptId}`);
    }
    for (const t of a.timeline) if (t.entityId) assert.ok(entityIds.has(t.entityId), `${a.id} mốc ${t.year}: ${t.entityId}`);
  }
});

test('id câu hỏi không trùng trong toàn bộ bách khoa', () => {
  const seen = new Set();
  for (const a of seeds) for (const d of ENCYCLOPEDIA_DEPTHS) for (const q of a.checks[d]) {
    assert.ok(!seen.has(q.id), `trùng ${q.id}`);
    seen.add(q.id);
  }
});

test('đơn vị học enc:<id>:<depth> đi hai chiều + link', () => {
  const unit = encyclopediaUnitId('planet-saturn', 'explorer');
  assert.equal(unit, 'enc:planet-saturn:explorer');
  assert.deepEqual(parseEncyclopediaUnitId(unit), { articleId: 'planet-saturn', depth: 'explorer' });
  assert.equal(parseEncyclopediaUnitId('intro-scale__x__beginner__0'), null);
  assert.equal(parseEncyclopediaUnitId('enc:planet-saturn:expert'), null);
  assert.equal(encyclopediaHref('planet-saturn', 'beginner'), '/encyclopedia/planet-saturn');
  assert.equal(encyclopediaHref('planet-saturn', 'researcher'), '/encyclopedia/planet-saturn?depth=researcher');
});

test('đạt checkpoint khi đúng ≥ 2/3', () => {
  assert.equal(checkpointPassed(2, 3), true);
  assert.equal(checkpointPassed(1, 3), false);
  assert.equal(checkpointPassed(0, 0), false);
});

test('infobox: so với Trái Đất + quay nghịch + không bề mặt rắn', () => {
  const earth = byId.get('planet-earth').facts;
  const venus = buildInfobox(byId.get('planet-venus').facts, earth);
  assert.match(venus.find((r) => r.key === 'rotation').value, /quay nghịch/);
  assert.match(venus.find((r) => r.key === 'pressure').compareVi, /×92 Trái Đất/);
  const jupiter = buildInfobox(byId.get('planet-jupiter').facts, earth);
  assert.equal(jupiter.find((r) => r.key === 'pressure').value, 'Không có bề mặt rắn');
  assert.match(jupiter.find((r) => r.key === 'moons').value, /^≥ 95/);
  const self = buildInfobox(earth, earth, true);
  assert.ok(self.every((r) => !r.compareVi || r.key === 'distance'));
  const sun = buildInfobox(byId.get('sun').facts, earth);
  assert.ok(!sun.some((r) => r.key === 'moons' || r.key === 'year'));
});

test('bảng so sánh tô đậm giá trị lớn nhất, bỏ trống ô không áp dụng', () => {
  const rows = buildCompareRows(['sun', 'planet-earth', 'planet-saturn'].map((id) => byId.get(id).facts));
  const diameter = rows.find((r) => r.key === 'diameter');
  assert.equal(diameter.maxIndex, 0);
  const moons = rows.find((r) => r.key === 'moons');
  assert.equal(moons.values[0], '—');
  assert.equal(moons.maxIndex, 2);
});

test('đồ thị: bài → thiên thể (about) và → khái niệm (explains)', () => {
  const index = buildGraphFromSources({
    articles: seeds,
    entities: catalog,
    concepts: (conceptsFile.concepts || conceptsFile).map((c) => ({ ...c, published: true })),
  });
  const article = getNeighbors(index, 'article:planet-mars');
  assert.equal(article.node.title, 'Sao Hỏa');
  const linked = article.groups.flatMap((g) => g.items.map((i) => i.urn));
  assert.ok(linked.includes('entity:planet-mars'));
  assert.ok(linked.includes('concept:roche_limit'));
  const fromEntity = getNeighbors(index, 'entity:planet-mars', { expandViaConcepts: false });
  const articleGroup = fromEntity.groups.find((g) => g.kind === 'article');
  assert.equal(articleGroup?.items[0].href, '/encyclopedia/planet-mars');
});

test('không có DB: list/get đọc từ seed, id lạ bị chặn', async () => {
  const { items, source } = await encyclopedia.list();
  assert.equal(source, 'seed');
  assert.equal(items.length, 9);
  assert.ok(!('sections' in items[0]), 'danh sách chỉ có tóm tắt');
  const { article } = await encyclopedia.get('planet-neptune');
  assert.equal(article.titleVi, 'Sao Hải Vương');
  await assert.rejects(() => encyclopedia.get('../etc'), /Mã bài không hợp lệ/);
  await assert.rejects(() => encyclopedia.get('planet-pluto'), /Chưa có bài/);
});
