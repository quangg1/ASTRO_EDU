import { z } from 'zod'
import { defaultUrnHref, parseUrn, UrnSchema, type UrnKind } from './urn'

/**
 * Đồ thị tri thức: một bảng cạnh duy nhất nối bài học, khái niệm, thiên thể, sự kiện, thảo luận.
 * Hàm thuần — API, client (snapshot offline) và script dùng chung một luật.
 */

export const EDGE_TYPES = [
  'about',
  'explains',
  'prerequisite',
  'partOf',
  'orbits',
  'visitedBy',
  'mentions',
  'illustrates',
  'relatedTo',
] as const
export type EdgeType = (typeof EDGE_TYPES)[number]

/**
 * cms: người biên soạn gắn trong Studio · scene: bài học tự khai báo cảnh 3D ·
 * curated: dữ liệu seed đã duyệt trong repo · derived: suy ra từ cấu trúc (catalog, lộ trình) ·
 * ai-suggested: gợi ý máy, chỉ hiện khi reviewed=true.
 */
export const EDGE_SOURCES = ['cms', 'scene', 'curated', 'derived', 'ai-suggested'] as const
export type EdgeSource = (typeof EDGE_SOURCES)[number]

export const KnowledgeEdgeSchema = z.object({
  from: UrnSchema,
  to: UrnSchema,
  type: z.enum(EDGE_TYPES),
  source: z.enum(EDGE_SOURCES),
  weight: z.number().min(0).max(1).default(1),
  reviewed: z.boolean().default(true),
})
export type KnowledgeEdge = z.infer<typeof KnowledgeEdgeSchema>

export type GraphNode = {
  urn: string
  kind: UrnKind
  title: string
  subtitle?: string
  href?: string
  /** Tên khác để tìm kiếm (không trả về client trong neighbors). */
  aliases?: string[]
}

export type GraphSnapshot = { version: 1; builtAt: string; nodes: GraphNode[]; edges: KnowledgeEdge[] }

const SOURCE_FACTOR: Record<EdgeSource, number> = {
  cms: 1,
  scene: 0.95,
  curated: 0.9,
  derived: 0.75,
  'ai-suggested': 0.6,
}

/** Nhãn quan hệ nhìn từ node đang xem: [cạnh đi ra, cạnh đi vào]. */
const RELATION_VI: Record<EdgeType, [string, string]> = {
  about: ['Có trong bài', 'Bài học về chủ đề này'],
  explains: ['Khái niệm trong bài', 'Bài giảng giải'],
  prerequisite: ['Học tiếp', 'Nên biết trước'],
  partOf: ['Thuộc', 'Gồm'],
  orbits: ['Quay quanh', 'Quay quanh nó'],
  visitedBy: ['Tàu đã ghé thăm', 'Đã ghé thăm'],
  mentions: ['Nhắc tới', 'Được thảo luận'],
  illustrates: ['Minh hoạ khái niệm', 'Thấy được ở'],
  relatedTo: ['Liên quan', 'Liên quan'],
}

export const GROUP_ORDER: UrnKind[] = [
  'article',
  'anchor',
  'lesson',
  'concept',
  'entity',
  'small-body',
  'event',
  'post',
  'path',
  'constellation',
  'stage',
]

export const GROUP_LABEL_VI: Record<UrnKind, string> = {
  article: 'Bách khoa',
  anchor: 'Địa danh trên bề mặt',
  lesson: 'Bài học',
  concept: 'Khái niệm',
  entity: 'Thiên thể & tàu vũ trụ',
  'small-body': 'Tiểu hành tinh & sao chổi',
  event: 'Sự kiện bầu trời',
  post: 'Thảo luận',
  path: 'Lộ trình',
  constellation: 'Chòm sao',
  stage: 'Lịch sử Trái Đất',
}

type Adjacent = { edge: KnowledgeEdge; dir: 'out' | 'in' }

export type KnowledgeGraphIndex = {
  nodes: Map<string, GraphNode>
  adjacency: Map<string, Adjacent[]>
  edgeCount: number
  /** Cạnh bị bỏ vì một đầu không có node (dữ liệu trỏ sai). */
  dangling: KnowledgeEdge[]
}

const SOURCE_RANK: Record<EdgeSource, number> = { cms: 0, scene: 1, curated: 2, derived: 3, 'ai-suggested': 4 }

function edgeKey(e: Pick<KnowledgeEdge, 'from' | 'to' | 'type'>): string {
  if (e.type === 'relatedTo') {
    const [a, b] = e.from < e.to ? [e.from, e.to] : [e.to, e.from]
    return `${a}|${b}|relatedTo`
  }
  return `${e.from}|${e.to}|${e.type}`
}

/** Gộp node (node sau bổ sung trường còn thiếu) và cạnh (giữ nguồn mạnh nhất, trọng số lớn nhất). */
export function buildKnowledgeGraph(
  input: { nodes: GraphNode[]; edges: KnowledgeEdge[] },
  opts: { includeUnreviewed?: boolean } = {},
): KnowledgeGraphIndex {
  const nodes = new Map<string, GraphNode>()
  for (const node of input.nodes) {
    const parsed = parseUrn(node.urn)
    if (!parsed) continue
    const prev = nodes.get(parsed.urn)
    nodes.set(parsed.urn, prev ? { ...node, ...prev, aliases: mergeAliases(prev.aliases, node.aliases) } : { ...node, urn: parsed.urn, kind: parsed.kind })
  }

  const unique = new Map<string, KnowledgeEdge>()
  const dangling: KnowledgeEdge[] = []
  for (const raw of input.edges) {
    if (!raw || raw.from === raw.to) continue
    if (!opts.includeUnreviewed && raw.reviewed === false) continue
    if (!nodes.has(raw.from) || !nodes.has(raw.to)) {
      dangling.push(raw)
      continue
    }
    const key = edgeKey(raw)
    const prev = unique.get(key)
    if (!prev) {
      unique.set(key, { ...raw })
      continue
    }
    if (SOURCE_RANK[raw.source] < SOURCE_RANK[prev.source]) prev.source = raw.source
    prev.weight = Math.max(prev.weight, raw.weight)
  }

  const adjacency = new Map<string, Adjacent[]>()
  const push = (urnKey: string, adj: Adjacent) => {
    const list = adjacency.get(urnKey)
    if (list) list.push(adj)
    else adjacency.set(urnKey, [adj])
  }
  for (const edge of unique.values()) {
    push(edge.from, { edge, dir: 'out' })
    push(edge.to, { edge, dir: 'in' })
  }
  return { nodes, adjacency, edgeCount: unique.size, dangling }
}

function mergeAliases(a?: string[], b?: string[]): string[] | undefined {
  if (!a?.length) return b
  if (!b?.length) return a
  return [...new Set([...a, ...b])]
}

export type NeighborItem = {
  urn: string
  kind: UrnKind
  title: string
  subtitle?: string
  href: string | null
  type: EdgeType
  direction: 'out' | 'in'
  relationVi: string
  source: EdgeSource
  score: number
  /** true khi suy ra qua khái niệm chung (2 bước), không phải cạnh trực tiếp. */
  inferred?: boolean
}

export type NeighborGroup = { kind: UrnKind; labelVi: string; total: number; items: NeighborItem[] }

export type NeighborsResult = {
  node: { urn: string; kind: UrnKind; title: string; subtitle?: string; href: string | null } | null
  groups: NeighborGroup[]
}

export type NeighborsOptions = {
  kinds?: UrnKind[]
  types?: EdgeType[]
  limitPerGroup?: number
  /** Bổ sung bài học dạy cùng khái niệm khi liên kết trực tiếp còn ít. Mặc định bật. */
  expandViaConcepts?: boolean
}

function nodeHref(node: GraphNode): string | null {
  return node.href ?? defaultUrnHref(node.urn)
}

function publicNode(node: GraphNode) {
  return { urn: node.urn, kind: node.kind, title: node.title, subtitle: node.subtitle, href: nodeHref(node) }
}

export function getNeighbors(index: KnowledgeGraphIndex, rawUrn: string, opts: NeighborsOptions = {}): NeighborsResult {
  const parsed = parseUrn(rawUrn)
  const center = parsed ? index.nodes.get(parsed.urn) : undefined
  if (!parsed || !center) return { node: null, groups: [] }

  const limit = Math.max(1, Math.min(50, opts.limitPerGroup ?? 8))
  const kindFilter = opts.kinds?.length ? new Set(opts.kinds) : null
  const typeFilter = opts.types?.length ? new Set(opts.types) : null
  const best = new Map<string, NeighborItem>()

  const consider = (item: NeighborItem) => {
    if (kindFilter && !kindFilter.has(item.kind)) return
    const prev = best.get(item.urn)
    if (!prev || item.score > prev.score) best.set(item.urn, item)
  }

  for (const { edge, dir } of index.adjacency.get(center.urn) ?? []) {
    if (typeFilter && !typeFilter.has(edge.type)) continue
    const other = index.nodes.get(dir === 'out' ? edge.to : edge.from)
    if (!other) continue
    consider({
      ...publicNode(other),
      type: edge.type,
      direction: dir,
      relationVi: RELATION_VI[edge.type][dir === 'out' ? 0 : 1],
      source: edge.source,
      score: round3(edge.weight * SOURCE_FACTOR[edge.source]),
    })
  }

  // Thiên thể / sự kiện / thảo luận ít bài học trực tiếp → gợi ý bài dạy cùng khái niệm.
  const expand = opts.expandViaConcepts !== false && center.kind !== 'concept' && center.kind !== 'lesson'
  if (expand && (!kindFilter || kindFilter.has('lesson'))) {
    const directLessons = [...best.values()].filter((i) => i.kind === 'lesson').length
    if (directLessons < limit) {
      const concepts = [...best.values()].filter((i) => i.kind === 'concept' && !i.inferred)
      for (const concept of concepts) {
        const explainers = (index.adjacency.get(concept.urn) ?? []).filter((a) => a.edge.type === 'explains' && a.dir === 'in')
        // Khái niệm càng ít bài dạy càng đặc trưng → gợi ý càng mạnh.
        const specificity = 1 / Math.sqrt(Math.max(1, explainers.length))
        for (const { edge } of explainers) {
          const lesson = index.nodes.get(edge.from)
          if (!lesson || lesson.urn === center.urn || best.has(lesson.urn)) continue
          consider({
            ...publicNode(lesson),
            type: 'explains',
            direction: 'in',
            relationVi: `Cùng khái niệm: ${concept.title}`,
            source: 'derived',
            score: round3(0.45 * concept.score * edge.weight * specificity),
            inferred: true,
          })
        }
      }
    }
  }

  const byKind = new Map<UrnKind, NeighborItem[]>()
  for (const item of best.values()) {
    const list = byKind.get(item.kind)
    if (list) list.push(item)
    else byKind.set(item.kind, [item])
  }
  const groups: NeighborGroup[] = []
  for (const kind of GROUP_ORDER) {
    const items = byKind.get(kind)
    if (!items?.length) continue
    items.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'vi'))
    groups.push({ kind, labelVi: GROUP_LABEL_VI[kind], total: items.length, items: items.slice(0, limit) })
  }
  return { node: publicNode(center), groups }
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000
}

/** Bỏ dấu tiếng Việt + chữ thường, để "sao tho" khớp "Sao Thổ". */
export function foldSearchText(s: string): string {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export type SearchHit = { urn: string; kind: UrnKind; title: string; subtitle?: string; href: string | null; score: number }

function textScore(text: string, q: string): number {
  if (!text) return 0
  if (text === q) return 100
  if (text.startsWith(q)) return 70
  if (text.includes(` ${q}`)) return 50
  if (text.includes(q)) return 25
  return 0
}

export function searchGraph(
  index: KnowledgeGraphIndex,
  query: string,
  opts: { kinds?: UrnKind[]; limit?: number } = {},
): SearchHit[] {
  const q = foldSearchText(query)
  if (q.length < 2) return []
  const kindFilter = opts.kinds?.length ? new Set(opts.kinds) : null
  const hits: SearchHit[] = []
  for (const node of index.nodes.values()) {
    if (kindFilter && !kindFilter.has(node.kind)) continue
    let score = textScore(foldSearchText(node.title), q)
    for (const alias of node.aliases ?? []) score = Math.max(score, textScore(foldSearchText(alias), q) - 5)
    if (!score) continue
    const degree = index.adjacency.get(node.urn)?.length ?? 0
    hits.push({ ...publicNode(node), score: score + Math.min(10, Math.sqrt(degree)) })
  }
  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'vi'))
  return hits.slice(0, Math.max(1, Math.min(100, opts.limit ?? 20)))
}

export function graphStats(index: KnowledgeGraphIndex) {
  const nodesByKind: Record<string, number> = {}
  for (const node of index.nodes.values()) nodesByKind[node.kind] = (nodesByKind[node.kind] ?? 0) + 1
  const edgesByType: Record<string, number> = {}
  const seen = new Set<KnowledgeEdge>()
  for (const list of index.adjacency.values()) {
    for (const { edge } of list) {
      if (seen.has(edge)) continue
      seen.add(edge)
      edgesByType[edge.type] = (edgesByType[edge.type] ?? 0) + 1
    }
  }
  const isolated = [...index.nodes.keys()].filter((k) => !index.adjacency.has(k))
  return {
    nodeCount: index.nodes.size,
    edgeCount: index.edgeCount,
    nodesByKind,
    edgesByType,
    isolatedCount: isolated.length,
    danglingCount: index.dangling.length,
  }
}

/** Snapshot gọn để client dùng khi API không có (bỏ trường mặc định). */
export function toGraphSnapshot(index: KnowledgeGraphIndex, builtAt = new Date().toISOString()): GraphSnapshot {
  const edges: KnowledgeEdge[] = []
  const seen = new Set<KnowledgeEdge>()
  for (const list of index.adjacency.values()) {
    for (const { edge } of list) {
      if (seen.has(edge)) continue
      seen.add(edge)
      edges.push(edge)
    }
  }
  return { version: 1, builtAt, nodes: [...index.nodes.values()], edges }
}

/**
 * Dạng nén cho file tĩnh (CDN): node là mảng, cạnh trỏ chỉ số node. Nhỏ hơn ~5 lần JSON thường.
 */
export type CompactGraphSnapshot = {
  v: 1
  builtAt: string
  types: readonly string[]
  sources: readonly string[]
  /** [urn, title, subtitle, href, aliases] */
  nodes: Array<[string, string, string | null, string | null, string[] | null]>
  /** [fromIdx, toIdx, typeIdx, sourceIdx, weight×100] */
  edges: Array<[number, number, number, number, number]>
}

export function encodeCompactSnapshot(snapshot: GraphSnapshot): CompactGraphSnapshot {
  const idx = new Map<string, number>()
  const nodes = snapshot.nodes.map((n, i) => {
    idx.set(n.urn, i)
    return [n.urn, n.title, n.subtitle ?? null, n.href ?? null, n.aliases?.length ? n.aliases : null] as CompactGraphSnapshot['nodes'][number]
  })
  const edges: CompactGraphSnapshot['edges'] = []
  for (const e of snapshot.edges) {
    const a = idx.get(e.from)
    const b = idx.get(e.to)
    if (a == null || b == null || e.reviewed === false) continue
    edges.push([a, b, EDGE_TYPES.indexOf(e.type), EDGE_SOURCES.indexOf(e.source), Math.round(e.weight * 100)])
  }
  return { v: 1, builtAt: snapshot.builtAt, types: EDGE_TYPES, sources: EDGE_SOURCES, nodes, edges }
}

export function decodeCompactSnapshot(compact: CompactGraphSnapshot): GraphSnapshot {
  const nodes: GraphNode[] = []
  for (const [u, title, subtitle, href, aliases] of compact.nodes) {
    const parsed = parseUrn(u)
    if (!parsed) continue
    nodes.push({
      urn: parsed.urn,
      kind: parsed.kind,
      title,
      ...(subtitle ? { subtitle } : {}),
      ...(href ? { href } : {}),
      ...(aliases ? { aliases } : {}),
    })
  }
  const edges: KnowledgeEdge[] = []
  for (const [a, b, t, s, w] of compact.edges) {
    const from = compact.nodes[a]?.[0]
    const to = compact.nodes[b]?.[0]
    const type = compact.types[t] as EdgeType
    const source = compact.sources[s] as EdgeSource
    if (!from || !to || !EDGE_TYPES.includes(type) || !EDGE_SOURCES.includes(source)) continue
    edges.push({ from, to, type, source, weight: w / 100, reviewed: true })
  }
  return { version: 1, builtAt: compact.builtAt, nodes, edges }
}
