#!/usr/bin/env node
/**
 * Dựng snapshot đồ thị tri thức tĩnh (public/data/graph/v1/graph.json) từ seed của API
 * + catalog 3D. Client dùng khi /api/graph không trả lời (offline, dev không có Mongo, API lỗi).
 * API vẫn là nguồn chính: nó có thêm bài khóa học, sự kiện lịch, thảo luận và cạnh Studio.
 *
 *   npm run build:graph-snapshot
 */
import { createRequire } from 'node:module'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '../..')
const require = createRequire(import.meta.url)
const {
  buildKnowledgeGraph,
  encodeCompactSnapshot,
  graphStats,
  matchConceptHints,
  mergeProjections,
  parseBodyAnchorSet,
  parseEncyclopediaArticle,
  projectAnchors,
  projectArticles,
  projectCatalog,
  projectConcepts,
  projectLearningPath,
  toGraphSnapshot,
} = require('@galaxies/contracts')

const readJson = (p) => JSON.parse(readFileSync(join(repo, p), 'utf8'))

const conceptsFile = readJson('services/api/data/concepts.json')
const concepts = conceptsFile.concepts || conceptsFile
const { modules } = readJson('services/api/data/learningPathDefault.json')
const { catalog } = readJson('client/src/data/showcaseCatalogBundle.json')
const { hints } = readJson('services/api/data/showcaseEntityConceptHints.json')

const readDir = (p) =>
  readdirSync(join(repo, p))
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .map((f) => readJson(`${p}/${f}`))

const articles = readDir('services/api/data/encyclopedia').map((a) => parseEncyclopediaArticle(a))
const anchorSets = readDir('services/api/data/anchors').map((s) => parseBodyAnchorSet(s))

const index = buildKnowledgeGraph(
  mergeProjections(
    projectConcepts(concepts),
    projectLearningPath(modules),
    projectCatalog(catalog, { hints: matchConceptHints(hints, concepts) }),
    projectArticles(articles),
    projectAnchors(anchorSets.flatMap((s) => s.anchors)),
  ),
)

// Bản sao điểm neo theo thiên thể — Explore dùng khi /api/anchors không trả lời.
const anchorsDir = join(here, '../public/data/anchors/v1')
mkdirSync(anchorsDir, { recursive: true })
for (const set of anchorSets) {
  writeFileSync(join(anchorsDir, `${set.bodyId}.json`), JSON.stringify({ bodyId: set.bodyId, anchors: set.anchors }))
}
writeFileSync(
  join(anchorsDir, 'index.json'),
  JSON.stringify(Object.fromEntries(anchorSets.map((s) => [s.bodyId, s.anchors.length]))),
)
console.log(`anchors: ${anchorSets.length} thiên thể, ${anchorSets.reduce((n, s) => n + s.anchors.length, 0)} điểm`)
const stats = graphStats(index)
if (stats.danglingCount) {
  console.warn(`! ${stats.danglingCount} cạnh trỏ tới node không tồn tại (bị bỏ):`)
  for (const e of index.dangling.slice(0, 10)) console.warn(`  ${e.from} -${e.type}-> ${e.to}`)
}

const compact = encodeCompactSnapshot(toGraphSnapshot(index))
const json = JSON.stringify(compact)
const out = join(here, '../public/data/graph/v1/graph.json')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, json)
console.log(
  `graph.json: ${stats.nodeCount} node, ${stats.edgeCount} cạnh · ${(json.length / 1024).toFixed(0)} KB (gzip ${(gzipSync(json).length / 1024).toFixed(0)} KB)`,
)
console.log(JSON.stringify(stats.edgesByType))
