import {
  buildKnowledgeGraph,
  decodeCompactSnapshot,
  getNeighbors,
  parseUrn,
  searchGraph,
  type CompactGraphSnapshot,
  type KnowledgeGraphIndex,
  type NeighborsOptions,
  type NeighborsResult,
  type SearchHit,
  type UrnKind,
} from '@galaxies/contracts'
import { getApiPathBase } from '@/lib/apiConfig'
import { apiFetch } from '@/lib/apiRequestInit'

/**
 * Đồ thị tri thức phía client: hỏi API trước (đủ nguồn: khóa học, lịch, thảo luận, cạnh Studio);
 * API không trả lời thì dựng từ snapshot tĩnh `/data/graph/v1/graph.json` bằng cùng luật (packages/contracts).
 */

export type GraphResultSource = 'api' | 'snapshot'
export type RelatedResult = NeighborsResult & { from: GraphResultSource }

const SNAPSHOT_URL = '/data/graph/v1/graph.json'
const API_TIMEOUT_MS = 3500
/** API vừa lỗi thì khỏi hỏi lại trong 60 s — tránh mỗi rail chờ timeout. */
const API_COOLDOWN_MS = 60_000

let apiDownUntil = 0
let snapshotIndex: Promise<KnowledgeGraphIndex | null> | null = null
const neighborCache = new Map<string, Promise<RelatedResult | null>>()

function loadSnapshotIndex(): Promise<KnowledgeGraphIndex | null> {
  if (!snapshotIndex) {
    snapshotIndex = fetch(SNAPSHOT_URL)
      .then((res) => (res.ok ? (res.json() as Promise<CompactGraphSnapshot>) : null))
      .then((compact) => (compact ? buildKnowledgeGraph(decodeCompactSnapshot(compact)) : null))
      .catch(() => {
        snapshotIndex = null
        return null
      })
  }
  return snapshotIndex
}

async function fetchApi<T>(path: string): Promise<T | null> {
  if (Date.now() < apiDownUntil) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), API_TIMEOUT_MS)
  try {
    const res = await apiFetch(`${getApiPathBase()}/graph${path}`, { signal: ctrl.signal }, false)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(String(res.status))
    const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T } | null
    if (!body?.success || !body.data) throw new Error('bad body')
    return body.data
  } catch {
    apiDownUntil = Date.now() + API_COOLDOWN_MS
    return null
  } finally {
    clearTimeout(timer)
  }
}

function cacheKey(urn: string, opts: NeighborsOptions) {
  return `${urn}|${opts.kinds?.join(',') ?? ''}|${opts.limitPerGroup ?? ''}`
}

export function fetchRelated(rawUrn: string, opts: NeighborsOptions = {}): Promise<RelatedResult | null> {
  const parsed = parseUrn(rawUrn)
  if (!parsed) return Promise.resolve(null)
  const key = cacheKey(parsed.urn, opts)
  const cached = neighborCache.get(key)
  if (cached) return cached

  const run = (async (): Promise<RelatedResult | null> => {
    const params = new URLSearchParams({ urn: parsed.urn })
    if (opts.kinds?.length) params.set('kinds', opts.kinds.join(','))
    if (opts.limitPerGroup) params.set('limit', String(opts.limitPerGroup))
    const fromApi = await fetchApi<NeighborsResult>(`/neighbors?${params}`)
    if (fromApi?.node) return { ...fromApi, from: 'api' }

    const index = await loadSnapshotIndex()
    if (!index) return null
    const local = getNeighbors(index, parsed.urn, opts)
    return local.node ? { ...local, from: 'snapshot' } : null
  })()
  neighborCache.set(key, run)
  // Lỗi thoáng qua không bị cache mãi.
  run.then((r) => {
    if (!r) setTimeout(() => neighborCache.delete(key), 30_000)
  })
  return run
}

export async function searchKnowledge(q: string, opts: { kinds?: UrnKind[]; limit?: number } = {}): Promise<SearchHit[]> {
  const query = q.trim()
  if (query.length < 2) return []
  const params = new URLSearchParams({ q: query })
  if (opts.kinds?.length) params.set('kinds', opts.kinds.join(','))
  if (opts.limit) params.set('limit', String(opts.limit))
  const fromApi = await fetchApi<SearchHit[]>(`/search?${params}`)
  if (fromApi) return fromApi
  const index = await loadSnapshotIndex()
  return index ? searchGraph(index, query, opts) : []
}
