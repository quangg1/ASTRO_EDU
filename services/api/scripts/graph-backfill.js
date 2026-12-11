#!/usr/bin/env node
/**
 * Backfill đồ thị tri thức (docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.4):
 *   1. Bài Lộ trình: thay concept giả `astronomy_fundamentals` bằng concept thật + gắn entity 3D (sceneContext)
 *      theo bảng soạn tay data/graph/lpLessonLinks.json.
 *   2. Concept: thêm cạnh prerequisites / related từ data/graph/conceptEdges.json (chỉ thêm, không xoá).
 *
 *   node scripts/graph-backfill.js                 # dry-run: kiểm tra + ghi data/graph/lp-backfill-review.csv
 *   node scripts/graph-backfill.js --apply-json    # ghi vào seed (learningPathDefault.json, concepts.json)
 *   node scripts/graph-backfill.js --apply-db      # ghi vào Mongo (MONGODB_URI) — lộ trình 'main' + collection concepts
 *   node scripts/graph-backfill.js --sync-catalog  # chép lại data/graph/catalogEntities.json từ catalog 3D của client
 *
 * Seed chỉ được nạp khi DB trống, nên DB đang chạy cần --apply-db.
 */
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '../data');
const PLACEHOLDER_CONCEPTS = new Set(['astronomy_fundamentals']);
const DEPTH_CODE = { beginner: 'b', explorer: 'e', researcher: 'r' };
const DEPTHS = Object.keys(DEPTH_CODE);

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(path.join(DATA, file), `${JSON.stringify(value, null, 2)}\n`);
const uniq = (list) => [...new Set(list.filter(Boolean))];

function loadInputs() {
  const conceptsFile = readJson('concepts.json');
  const concepts = conceptsFile.concepts || conceptsFile;
  return {
    conceptsFile,
    concepts,
    lp: readJson('learningPathDefault.json'),
    links: readJson('graph/lpLessonLinks.json'),
    conceptEdges: readJson('graph/conceptEdges.json').edges,
    entities: readJson('graph/catalogEntities.json').entities,
  };
}

/** Kế hoạch cho từng bài: concept + sceneContext mới. Không đụng historyFocus đã có. */
function planLessons(modules, links) {
  const rows = [];
  for (const mod of modules) {
    for (const node of mod.nodes || []) {
      const nodeLinks = links.nodes[node.id] || null;
      for (const depth of DEPTHS) {
        (node.depths?.[depth] || []).forEach((lesson, i) => {
          const key = `${DEPTH_CODE[depth]}${i}`;
          const over = nodeLinks?.lessons?.[key] || {};
          const concepts = over.concepts || nodeLinks?.concepts || [];
          const entities = over.entities || nodeLinks?.entities || [];
          const kept = (lesson.conceptIds || []).filter((c) => !PLACEHOLDER_CONCEPTS.has(c));
          const nextConcepts = uniq([...concepts, ...kept]);
          const prevScene = lesson.sceneContext || null;
          let nextScene = prevScene;
          if (entities.length) {
            nextScene = { primaryEntityId: entities[0], entityIds: entities };
            if (prevScene?.historyFocus) nextScene.historyFocus = prevScene.historyFocus;
          }
          rows.push({
            moduleId: mod.id,
            nodeId: node.id,
            key,
            lesson,
            mapped: Boolean(nodeLinks),
            prevConcepts: lesson.conceptIds || [],
            nextConcepts,
            prevScene,
            nextScene,
          });
        });
      }
    }
  }
  return rows;
}

function findPrerequisiteCycles(edges) {
  const graph = new Map(Object.entries(edges).map(([id, e]) => [id, e.pre || []]));
  const state = new Map();
  const cycles = [];
  const visit = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) {
      cycles.push([...trail.slice(trail.indexOf(id)), id].join(' → '));
      return;
    }
    state.set(id, 1);
    for (const pre of graph.get(id) || []) visit(pre, [...trail, id]);
    state.set(id, 2);
  };
  for (const id of graph.keys()) visit(id, []);
  return cycles;
}

function validate({ rows, concepts, conceptEdges, entities, links }) {
  const conceptIds = new Set(concepts.map((c) => c.id));
  const entityIds = new Set(['sun', ...entities.map((e) => e.id)]);
  const problems = [];
  for (const r of rows) {
    for (const c of r.nextConcepts) if (!conceptIds.has(c)) problems.push(`bài ${r.lesson.id}: concept không tồn tại "${c}"`);
    for (const e of r.nextScene?.entityIds || []) if (!entityIds.has(e)) problems.push(`bài ${r.lesson.id}: entity không tồn tại "${e}"`);
  }
  const nodeIds = new Set(rows.map((r) => r.nodeId));
  for (const nodeId of Object.keys(links.nodes)) if (!nodeIds.has(nodeId)) problems.push(`lpLessonLinks: node không có trong lộ trình "${nodeId}"`);
  for (const [id, e] of Object.entries(conceptEdges)) {
    if (!conceptIds.has(id)) problems.push(`conceptEdges: concept không tồn tại "${id}"`);
    for (const x of [...(e.pre || []), ...(e.rel || [])]) {
      if (!conceptIds.has(x)) problems.push(`conceptEdges[${id}]: concept không tồn tại "${x}"`);
    }
  }
  for (const cycle of findPrerequisiteCycles(conceptEdges)) problems.push(`vòng prerequisite: ${cycle}`);
  return problems;
}

function csvCell(v) {
  const s = Array.isArray(v) ? v.join(' ') : String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeReviewCsv(rows) {
  const header = ['lessonId', 'node', 'title', 'conceptIds_before', 'conceptIds_after', 'entities_before', 'entities_after'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.lesson.id,
        `${r.moduleId}/${r.nodeId}`,
        r.lesson.titleVi,
        r.prevConcepts,
        r.nextConcepts,
        r.prevScene?.entityIds || [],
        r.nextScene?.entityIds || [],
      ]
        .map(csvCell)
        .join(','),
    );
  }
  const out = path.join(DATA, 'graph/lp-backfill-review.csv');
  fs.writeFileSync(out, `\uFEFF${lines.join('\n')}\n`);
  return out;
}

/** Thêm cạnh vào concept (giữ cạnh đã có). Trả về số cạnh mới. */
function mergeConceptEdges(conceptList, conceptEdges) {
  let added = 0;
  for (const c of conceptList) {
    const e = conceptEdges[c.id];
    if (!e) continue;
    const pre = uniq([...(c.prerequisites || []), ...(e.pre || [])]);
    const rel = uniq([...(c.related || []), ...(e.rel || [])]);
    added += pre.length - (c.prerequisites || []).length + rel.length - (c.related || []).length;
    c.prerequisites = pre;
    c.related = rel;
  }
  return added;
}

function applyRows(rows) {
  for (const r of rows) {
    r.lesson.conceptIds = r.nextConcepts;
    if (r.nextScene) r.lesson.sceneContext = r.nextScene;
  }
}

async function applyDb({ links, conceptEdges }) {
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
  const mongoose = require('mongoose');
  const LearningPath = require('../features/learning-path/models/LearningPath');
  const Concept = require('../features/concepts/models/Concept');
  if (!process.env.MONGODB_URI) throw new Error('Thiếu MONGODB_URI');
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const doc = await LearningPath.findOne({ slug: 'main' });
    if (!doc) throw new Error('Không có lộ trình slug=main');
    const modules = doc.toObject().modules || [];
    const rows = planLessons(modules, links);
    applyRows(rows);
    doc.modules = modules;
    doc.markModified('modules');
    await doc.save();
    console.log(`[db] lộ trình: cập nhật ${rows.filter((r) => r.mapped).length}/${rows.length} bài`);

    let added = 0;
    for (const [id, e] of Object.entries(conceptEdges)) {
      const res = await Concept.updateOne(
        { id },
        { $addToSet: { prerequisites: { $each: e.pre || [] }, related: { $each: e.rel || [] } } },
      );
      added += res.modifiedCount || 0;
    }
    console.log(`[db] concept: cập nhật ${added} concept`);
  } finally {
    await mongoose.disconnect();
  }
}

function syncCatalogEntities() {
  const bundlePath = path.join(__dirname, '../../../client/src/data/showcaseCatalogBundle.json');
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  const entities = (bundle.catalog || []).map((c) => ({
    id: c.id,
    name: c.name,
    group: c.group,
    ...(c.linkedPlanetName ? { linkedPlanetName: c.linkedPlanetName } : {}),
  }));
  const file = readJson('graph/catalogEntities.json');
  writeJson('graph/catalogEntities.json', { note: file.note, entities });
  console.log(`[catalog] ${entities.length} entity`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--sync-catalog')) syncCatalogEntities();
  const input = loadInputs();
  const rows = planLessons(input.lp.modules, input.links);
  const problems = validate({ ...input, rows });
  const csv = writeReviewCsv(rows);

  const mapped = rows.filter((r) => r.mapped).length;
  const withScene = rows.filter((r) => r.nextScene).length;
  const conceptLinks = rows.reduce((n, r) => n + r.nextConcepts.length, 0);
  const edgeCount = Object.values(input.conceptEdges).reduce((n, e) => n + (e.pre || []).length + (e.rel || []).length, 0);
  console.log(`bài: ${rows.length} · có ánh xạ: ${mapped} · có cảnh 3D: ${withScene} · liên kết concept: ${conceptLinks}`);
  console.log(`cạnh concept trong bảng: ${edgeCount}`);
  console.log(`file duyệt: ${path.relative(process.cwd(), csv)}`);
  if (problems.length) {
    console.error(`\n${problems.length} lỗi dữ liệu:\n- ${problems.join('\n- ')}`);
    process.exitCode = 1;
    return;
  }

  if (args.has('--apply-json')) {
    applyRows(rows);
    writeJson('learningPathDefault.json', input.lp);
    const added = mergeConceptEdges(input.concepts, input.conceptEdges);
    writeJson('concepts.json', input.conceptsFile);
    console.log(`[json] đã ghi learningPathDefault.json + concepts.json (+${added} cạnh concept)`);
  }
  if (args.has('--apply-db')) await applyDb(input);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { planLessons, validate, findPrerequisiteCycles, mergeConceptEdges };
