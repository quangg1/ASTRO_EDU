import { anchorUnitId, type SurfaceAnchor, type SurfaceAnchorSummary } from '@galaxies/contracts'
import { getApiPathBase } from '@/lib/apiConfig'
import { apiFetch } from '@/lib/apiRequestInit'
import { postLearningStateEvents } from '@/features/learning-state/public'

/**
 * Điểm neo bề mặt: hỏi /api/anchors trước (DB, có bản sửa trong Studio); API không trả lời thì đọc bản sao
 * tĩnh `/data/anchors/v1/<bodyId>.json` (dựng bởi `npm run build:graph-snapshot` từ seed của API).
 */

const STATIC_BASE = '/data/anchors/v1'
const API_TIMEOUT_MS = 3500
const API_COOLDOWN_MS = 60_000

let apiDownUntil = 0
const staticCache = new Map<string, Promise<SurfaceAnchor[]>>()
let staticIndex: Promise<Record<string, number>> | null = null

async function fetchApi<T>(path: string): Promise<T | null> {
  if (Date.now() < apiDownUntil) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), API_TIMEOUT_MS)
  try {
    const res = await apiFetch(`${getApiPathBase()}/anchors${path}`, { signal: ctrl.signal }, false)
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

function loadStaticBody(bodyId: string): Promise<SurfaceAnchor[]> {
  let p = staticCache.get(bodyId)
  if (!p) {
    p = fetch(`${STATIC_BASE}/${encodeURIComponent(bodyId)}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ anchors?: SurfaceAnchor[] }>) : { anchors: [] }))
      .then((j) => j.anchors ?? [])
      .catch(() => {
        staticCache.delete(bodyId)
        return []
      })
    staticCache.set(bodyId, p)
  }
  return p
}

/** Thiên thể nào có điểm neo (để ẩn hẳn mục "Địa danh" khi không có). */
export function fetchAnchorIndex(): Promise<Record<string, number>> {
  if (!staticIndex) {
    staticIndex = fetch(`${STATIC_BASE}/index.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, number>>) : {}))
      .catch(() => {
        staticIndex = null
        return {}
      })
  }
  return staticIndex
}

const toSummary = (a: SurfaceAnchor): SurfaceAnchorSummary => ({
  id: a.id,
  bodyId: a.bodyId,
  lat: a.lat,
  lng: a.lng,
  kind: a.kind,
  titleVi: a.titleVi,
  blurbVi: a.blurbVi,
  order: a.order,
  viewDistance: a.viewDistance,
  ...(a.media[0] ? { thumbUrl: a.media[0].thumbUrl || a.media[0].url } : {}),
})

export async function fetchBodyAnchors(bodyId: string): Promise<SurfaceAnchorSummary[]> {
  const fromApi = await fetchApi<{ items: SurfaceAnchorSummary[] }>(`?body=${encodeURIComponent(bodyId)}`)
  if (fromApi) return fromApi.items
  return (await loadStaticBody(bodyId)).map(toSummary).sort((a, b) => a.order - b.order)
}

export async function fetchAnchor(bodyId: string, anchorId: string): Promise<SurfaceAnchor | null> {
  const fromApi = await fetchApi<{ anchor: SurfaceAnchor }>(
    `/${encodeURIComponent(bodyId)}/${encodeURIComponent(anchorId)}`,
  )
  if (fromApi?.anchor) return fromApi.anchor
  return (await loadStaticBody(bodyId)).find((a) => a.id === anchorId) ?? null
}

/**
 * Ghi kết quả câu kiểm tra của một địa danh: đơn vị học `anc:<body>/<id>` (mastery + ôn tập)
 * và từng khái niệm được hỏi. Khách chưa đăng nhập thì bỏ qua (trả false).
 */
export function recordAnchorCheck(
  anchor: Pick<SurfaceAnchor, 'bodyId' | 'id'>,
  results: Array<{ conceptId: string; correct: boolean }>,
  passed: boolean,
): Promise<boolean> {
  const lessonId = anchorUnitId(anchor.bodyId, anchor.id)
  const correct = results.filter((r) => r.correct).length
  const score = results.length ? Math.round((correct / results.length) * 100) : 0
  return postLearningStateEvents([
    {
      type: 'recall_quiz_submitted',
      lessonId,
      entityId: anchor.bodyId,
      surface: 'anchor',
      payload: { passed, score, correctCount: correct, total: results.length },
    },
    ...results.map((r) => ({
      type: 'concept_quiz_submitted',
      lessonId,
      conceptId: r.conceptId,
      surface: 'anchor',
      payload: { passed: r.correct, score: r.correct ? 100 : 0 },
    })),
  ])
}
