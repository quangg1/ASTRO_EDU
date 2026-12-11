import { z } from 'zod'

/**
 * Một định danh chung cho mọi thứ học được / khám phá được (docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.1).
 *
 *   entity:planet-saturn            concept:orbital_resonance
 *   lesson:lp:<lessonId>            lesson:course:<courseSlug>/<lessonSlug>
 *   path:<moduleId>                 path:<moduleId>/<nodeId>
 *   event:<eventId>                 post:<postId>
 *   small-body:<number|name>        constellation:<id>       stage:<id>
 *   article:<entityId>              (bài bách khoa của một thiên thể)
 *   anchor:<bodyId>/<anchorId>      (điểm neo trên bề mặt, vd. anchor:planet-mars/jezero)
 */
export const URN_KINDS = [
  'entity',
  'article',
  'anchor',
  'concept',
  'lesson',
  'path',
  'event',
  'post',
  'small-body',
  'constellation',
  'stage',
] as const

export type UrnKind = (typeof URN_KINDS)[number]

const KIND_SET = new Set<string>(URN_KINDS)
/** Phần id: không khoảng trắng, không ký tự điều khiển; `/` và `:` được phép (lesson:course:a/b). */
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.:\/()+-]{0,199}$/

export type ParsedUrn = { kind: UrnKind; id: string; urn: string }

export function isUrnKind(value: unknown): value is UrnKind {
  return typeof value === 'string' && KIND_SET.has(value)
}

export function parseUrn(raw: unknown): ParsedUrn | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  const cut = value.indexOf(':')
  if (cut <= 0) return null
  const kind = value.slice(0, cut)
  const id = value.slice(cut + 1)
  if (!isUrnKind(kind) || !ID_PATTERN.test(id)) return null
  if (kind === 'lesson' && !/^(lp:|course:[^/]+\/).+/.test(id)) return null
  if (kind === 'anchor' && !/^[^/]+\/[^/]+$/.test(id)) return null
  return { kind, id, urn: `${kind}:${id}` }
}

export function formatUrn(kind: UrnKind, id: string): string {
  const urn = `${kind}:${String(id).trim()}`
  if (!parseUrn(urn)) throw new Error(`URN không hợp lệ: ${urn}`)
  return urn
}

export const UrnSchema = z.string().refine((v) => parseUrn(v) !== null, { message: 'URN không hợp lệ' })

/** Các dạng hay dùng — tránh tự ghép chuỗi ở nhiều nơi. */
export const urn = {
  entity: (id: string) => formatUrn('entity', id),
  article: (id: string) => formatUrn('article', id),
  anchor: (bodyId: string, anchorId: string) => formatUrn('anchor', `${bodyId}/${anchorId}`),
  concept: (id: string) => formatUrn('concept', id),
  lpLesson: (lessonId: string) => formatUrn('lesson', `lp:${lessonId}`),
  courseLesson: (courseSlug: string, lessonSlug: string) => formatUrn('lesson', `course:${courseSlug}/${lessonSlug}`),
  pathModule: (moduleId: string) => formatUrn('path', moduleId),
  pathNode: (moduleId: string, nodeId: string) => formatUrn('path', `${moduleId}/${nodeId}`),
  event: (eventId: string) => formatUrn('event', eventId),
  post: (postId: string) => formatUrn('post', postId),
  smallBody: (key: string | number) => formatUrn('small-body', String(key)),
}

/**
 * Đường dẫn mặc định khi node không mang sẵn `href` (bài LP cần module/node nên luôn mang sẵn).
 */
export function defaultUrnHref(raw: string): string | null {
  const parsed = parseUrn(raw)
  if (!parsed) return null
  const { kind, id } = parsed
  const enc = encodeURIComponent
  switch (kind) {
    case 'entity':
      return id === 'sun' ? '/explore' : `/explore?entity=${enc(id)}`
    case 'article':
      return `/encyclopedia/${enc(id)}`
    case 'anchor': {
      const [bodyId, anchorId] = id.split('/')
      return `/explore?entity=${enc(bodyId)}&anchor=${enc(anchorId)}`
    }
    case 'concept':
      return `/tutorial/knowledge-map?c=${enc(id)}`
    case 'lesson': {
      if (id.startsWith('course:')) {
        const [slug, lessonSlug] = id.slice('course:'.length).split('/')
        return `/courses/${enc(slug)}/learn/${enc(lessonSlug)}`
      }
      return null
    }
    case 'path': {
      const [moduleId, nodeId] = id.split('/')
      return nodeId ? `/tutorial/${enc(moduleId)}/${enc(nodeId)}` : `/tutorial/${enc(moduleId)}`
    }
    case 'event':
      return `/calendar?event=${enc(id)}`
    case 'post':
      return `/community/post/${enc(id)}`
    case 'small-body':
      return `/explore?sb=${enc(id)}`
    case 'constellation':
      return `/explore?view=sky&target=${enc(id)}`
    case 'stage':
      return `/explore?stage=${enc(id)}`
    default:
      return null
  }
}
