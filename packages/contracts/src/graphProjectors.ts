import type { GraphNode, KnowledgeEdge } from './knowledgeGraph'
import { parseUrn, urn } from './urn'

/**
 * Projector: đọc nguồn dữ liệu hiện có (concept, lộ trình, catalog 3D, khóa học, lịch, thảo luận)
 * và sinh node + cạnh. Trường cũ giữ nguyên — đồ thị chỉ là chỉ mục hợp nhất.
 */

export type Projection = { nodes: GraphNode[]; edges: KnowledgeEdge[] }

function edge(
  from: string,
  to: string,
  type: KnowledgeEdge['type'],
  source: KnowledgeEdge['source'],
  weight = 1,
): KnowledgeEdge {
  return { from, to, type, source, weight, reviewed: true }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim()
}

function ids(list: unknown): string[] {
  if (!Array.isArray(list)) return []
  const out: string[] = []
  for (const raw of list) {
    const id = str(raw)
    if (id && !out.includes(id)) out.push(id)
  }
  return out
}

function safeUrn(make: () => string): string | null {
  try {
    return make()
  } catch {
    return null
  }
}

// ── Concept ─────────────────────────────────────────────────────────────────

export type ConceptInput = {
  id: string
  title?: string
  short_description?: string
  aliases?: string[]
  prerequisites?: string[]
  related?: string[]
  published?: boolean
}

export function projectConcepts(concepts: ConceptInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const c of concepts) {
    const id = str(c?.id)
    if (!id || c.published === false) continue
    const self = safeUrn(() => urn.concept(id))
    if (!self) continue
    nodes.push({
      urn: self,
      kind: 'concept',
      title: str(c.title) || id,
      subtitle: str(c.short_description) || undefined,
      aliases: ids(c.aliases),
    })
    for (const pre of ids(c.prerequisites)) {
      const from = safeUrn(() => urn.concept(pre))
      if (from) edges.push(edge(from, self, 'prerequisite', 'curated'))
    }
    for (const rel of ids(c.related)) {
      const to = safeUrn(() => urn.concept(rel))
      if (to) edges.push(edge(self, to, 'relatedTo', 'curated', 0.8))
    }
  }
  return { nodes, edges }
}

// ── Lộ trình học ────────────────────────────────────────────────────────────

const DEPTHS = ['beginner', 'explorer', 'researcher'] as const
const DEPTH_VI: Record<(typeof DEPTHS)[number], string> = {
  beginner: 'Cơ bản',
  explorer: 'Khám phá',
  researcher: 'Nghiên cứu',
}

type LessonLike = {
  id?: string
  titleVi?: string
  title?: string
  conceptIds?: string[]
  conceptAnchors?: Array<{ conceptId?: string }>
  sceneContext?: { primaryEntityId?: string; entityIds?: string[] } | null
}

export type LearningModuleInput = {
  id?: string
  titleVi?: string
  title?: string
  nodes?: Array<{
    id?: string
    titleVi?: string
    title?: string
    depths?: Partial<Record<(typeof DEPTHS)[number], LessonLike[]>>
  }>
}

/** Concept / entity mà một bài học tự khai báo — dùng chung cho bài lộ trình và bài khóa học. */
function lessonLinkEdges(self: string, lesson: LessonLike, sceneSource: KnowledgeEdge['source']): KnowledgeEdge[] {
  const out: KnowledgeEdge[] = []
  for (const cid of ids(lesson.conceptIds)) {
    const to = safeUrn(() => urn.concept(cid))
    if (to) out.push(edge(self, to, 'explains', 'cms', 1))
  }
  for (const a of lesson.conceptAnchors ?? []) {
    const to = safeUrn(() => urn.concept(str(a?.conceptId)))
    if (to) out.push(edge(self, to, 'explains', 'cms', 0.8))
  }
  const sc = lesson.sceneContext || {}
  const primary = str(sc.primaryEntityId)
  for (const eid of ids([primary, ...(sc.entityIds ?? [])])) {
    const to = safeUrn(() => urn.entity(eid))
    if (to) out.push(edge(self, to, 'about', sceneSource, eid === primary ? 1 : 0.75))
  }
  return out
}

export function projectLearningPath(modules: LearningModuleInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  const seenLessons = new Set<string>()
  for (const mod of modules ?? []) {
    const moduleId = str(mod?.id)
    const modUrn = moduleId ? safeUrn(() => urn.pathModule(moduleId)) : null
    if (!modUrn) continue
    const moduleTitle = str(mod.titleVi) || str(mod.title) || moduleId
    nodes.push({ urn: modUrn, kind: 'path', title: moduleTitle, subtitle: 'Module lộ trình' })
    for (const node of mod.nodes ?? []) {
      const nodeId = str(node?.id)
      const nodeUrn = nodeId ? safeUrn(() => urn.pathNode(moduleId, nodeId)) : null
      if (!nodeUrn) continue
      const nodeTitle = str(node.titleVi) || str(node.title) || nodeId
      nodes.push({ urn: nodeUrn, kind: 'path', title: nodeTitle, subtitle: moduleTitle })
      edges.push(edge(nodeUrn, modUrn, 'partOf', 'derived'))
      for (const depth of DEPTHS) {
        for (const lesson of node.depths?.[depth] ?? []) {
          const lessonId = str(lesson?.id)
          if (!lessonId || seenLessons.has(lessonId)) continue
          const self = safeUrn(() => urn.lpLesson(lessonId))
          if (!self) continue
          seenLessons.add(lessonId)
          nodes.push({
            urn: self,
            kind: 'lesson',
            title: str(lesson.titleVi) || str(lesson.title) || lessonId,
            subtitle: `${nodeTitle} · ${DEPTH_VI[depth]}`,
            href: `/tutorial/${encodeURIComponent(moduleId)}/${encodeURIComponent(nodeId)}/${encodeURIComponent(lessonId)}`,
            aliases: str(lesson.title) ? [str(lesson.title)] : undefined,
          })
          edges.push(edge(self, nodeUrn, 'partOf', 'derived'))
          edges.push(...lessonLinkEdges(self, lesson, 'scene'))
        }
      }
    }
  }
  return { nodes, edges }
}

// ── Catalog 3D (Hệ Mặt Trời) ────────────────────────────────────────────────

export type CatalogEntityInput = {
  id: string
  name?: string
  nameVi?: string
  group?: string
  linkedPlanetName?: string
  panelConfig?: { conceptTagIds?: string[]; lessonIds?: string[] } | null
}

/** Tên tiếng Việt cho các thiên thể quen thuộc; còn lại giữ tên quốc tế (Titan, Europa…). */
export const ENTITY_NAME_VI: Record<string, string> = {
  sun: 'Mặt Trời',
  'planet-mercury': 'Sao Thủy',
  'planet-venus': 'Sao Kim',
  'planet-earth': 'Trái Đất',
  'planet-mars': 'Sao Hỏa',
  'planet-jupiter': 'Sao Mộc',
  'planet-saturn': 'Sao Thổ',
  'planet-uranus': 'Sao Thiên Vương',
  'planet-neptune': 'Sao Hải Vương',
  'moon-luna': 'Mặt Trăng',
  'dwarf-pluto': 'Sao Diêm Vương',
  'dwarf-ceres': 'Ceres',
  'comet-halley': 'Sao chổi Halley',
  'comet-halebopp': 'Sao chổi Hale–Bopp',
}

const GROUP_SUBTITLE: Record<string, string> = {
  planets_moons: 'Hành tinh / vệ tinh',
  dwarf_asteroids: 'Hành tinh lùn / tiểu hành tinh',
  comets: 'Sao chổi',
  spacecraft: 'Tàu vũ trụ',
}

function entitySubtitle(id: string, group: string): string {
  if (id.startsWith('planet-')) return 'Hành tinh'
  if (id.startsWith('moon-')) return 'Vệ tinh'
  if (id.startsWith('dwarf-')) return 'Hành tinh lùn'
  if (id.startsWith('asteroid-')) return 'Tiểu hành tinh'
  if (id.startsWith('comet-')) return 'Sao chổi'
  if (id.startsWith('sc-')) return 'Tàu vũ trụ'
  return GROUP_SUBTITLE[group] || 'Thiên thể'
}

const TERRESTRIAL = new Set(['planet-mercury', 'planet-venus', 'planet-earth', 'planet-mars'])

/**
 * Khái niệm mà loại thiên thể luôn minh hoạ (cạnh derived, trọng số thấp) — để thiên thể chưa được
 * Studio gắn concept vẫn có đường tới bài học dạy về loại của nó.
 */
export function defaultEntityConcepts(entityId: string): string[] {
  if (entityId === 'moon-luna') return ['phase', 'lunar_month', 'synchronous_rotation']
  if (TERRESTRIAL.has(entityId)) return ['terrestrial_planet', 'planet']
  if (entityId.startsWith('planet-')) return ['jovian_planet', 'planet']
  if (['moon-io', 'moon-europa', 'moon-ganymede', 'moon-callisto'].includes(entityId)) return ['galilean_moons', 'tidal_heating']
  if (entityId.startsWith('moon-')) return ['synchronous_rotation']
  if (entityId === 'dwarf-ceres') return ['minor_planet', 'main_belt']
  if (entityId.startsWith('dwarf-')) return ['minor_planet', 'kuiper_belt']
  if (entityId.startsWith('asteroid-')) return ['asteroid', 'main_belt']
  if (entityId.startsWith('comet-')) return ['comet', 'coma']
  return []
}

/**
 * @param hints entityId → concept id đã đối chiếu (đã lọc concept có thật). Chỉ dùng khi entity chưa gắn concept trong Studio.
 */
export function projectCatalog(
  entities: CatalogEntityInput[],
  opts: { hints?: Record<string, string[]> } = {},
): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  const sun = urn.entity('sun')
  nodes.push({ urn: sun, kind: 'entity', title: ENTITY_NAME_VI.sun, subtitle: 'Ngôi sao', aliases: ['Sun', 'Sol'] })

  const byName = new Map<string, string>()
  for (const e of entities) {
    const id = str(e?.id)
    if (id && (id.startsWith('planet-') || id.startsWith('dwarf-'))) byName.set(str(e.name).toLowerCase(), id)
  }

  for (const e of entities) {
    const id = str(e?.id)
    const self = id ? safeUrn(() => urn.entity(id)) : null
    if (!self) continue
    const name = str(e.name) || id
    const titleVi = str(e.nameVi) || ENTITY_NAME_VI[id] || name
    nodes.push({
      urn: self,
      kind: 'entity',
      title: titleVi,
      subtitle: entitySubtitle(id, str(e.group)),
      aliases: titleVi !== name ? [name] : undefined,
    })

    const parentId = byName.get(str(e.linkedPlanetName).toLowerCase())
    if (id.startsWith('sc-')) {
      if (parentId) edges.push(edge(urn.entity(parentId), self, 'visitedBy', 'derived', 0.9))
    } else if (id.startsWith('moon-') && parentId) {
      edges.push(edge(self, urn.entity(parentId), 'orbits', 'derived'))
    } else if (/^(planet|dwarf|asteroid|comet)-/.test(id)) {
      edges.push(edge(self, sun, 'orbits', 'derived', 0.6))
    }

    const cmsConcepts = ids(e.panelConfig?.conceptTagIds)
    const conceptIds = cmsConcepts.length ? cmsConcepts : ids(opts.hints?.[id])
    const source = cmsConcepts.length ? 'cms' : 'derived'
    for (const cid of conceptIds) {
      const to = safeUrn(() => urn.concept(cid))
      if (to) edges.push(edge(self, to, 'illustrates', source, source === 'cms' ? 1 : 0.6))
    }
    for (const cid of defaultEntityConcepts(id)) {
      edges.push(edge(self, urn.concept(cid), 'illustrates', 'derived', 0.5))
    }
    for (const lessonId of ids(e.panelConfig?.lessonIds)) {
      const from = safeUrn(() => urn.lpLesson(lessonId))
      if (from) edges.push(edge(from, self, 'about', 'cms', 1))
    }
  }
  return { nodes, edges }
}

/**
 * Từ khóa gợi ý (showcaseEntityConceptHints.json) → concept có thật, khớp nguyên cụm với id / tên / alias.
 * Khớp chặt để không sinh liên kết sai; từ khóa không khớp bị bỏ qua.
 */
export function matchConceptHints(
  hintsByEntity: Record<string, string[]>,
  concepts: ConceptInput[],
): Record<string, string[]> {
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .toLowerCase()
      .replace(/[_\-]+/g, ' ')
      .trim()
  const lookup = new Map<string, string>()
  for (const c of concepts) {
    const id = str(c?.id)
    if (!id || c.published === false) continue
    for (const key of [id, str(c.title), ...ids(c.aliases)]) {
      const k = fold(key)
      if (k && !lookup.has(k)) lookup.set(k, id)
    }
  }
  const out: Record<string, string[]> = {}
  for (const [entityId, hints] of Object.entries(hintsByEntity ?? {})) {
    const matched = ids((hints ?? []).map((h) => lookup.get(fold(str(h)))).filter(Boolean))
    if (matched.length) out[entityId] = matched
  }
  return out
}

// ── Bài khóa học ────────────────────────────────────────────────────────────

export type CourseLessonInput = {
  courseSlug: string
  courseTitle?: string
  lessonSlug: string
  title?: string
  conceptIds?: string[]
  sceneContext?: { primaryEntityId?: string; entityIds?: string[] } | null
}

export function projectCourseLessons(rows: CourseLessonInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const row of rows ?? []) {
    const self = safeUrn(() => urn.courseLesson(str(row?.courseSlug), str(row?.lessonSlug)))
    if (!self) continue
    nodes.push({
      urn: self,
      kind: 'lesson',
      title: str(row.title) || str(row.lessonSlug),
      subtitle: str(row.courseTitle) ? `Khóa học · ${str(row.courseTitle)}` : 'Khóa học',
    })
    edges.push(...lessonLinkEdges(self, row, 'scene'))
  }
  return { nodes, edges }
}

// ── Lịch thiên văn ──────────────────────────────────────────────────────────

/** Loại sự kiện → khái niệm giải thích nó (id trong concepts.json). */
export const EVENT_TYPE_CONCEPTS: Record<string, string[]> = {
  moon_phase: ['phase', 'lunation', 'new_moon', 'lunar_month'],
  meteor_shower: ['meteor_shower', 'radiant', 'meteor', 'comet'],
  lunar_eclipse: ['lunar_eclipse', 'umbra', 'penumbra', 'eclipse'],
  solar_eclipse: ['solar_eclipse', 'umbra', 'penumbra', 'eclipse', 'corona'],
  planet_highlight: ['opposition', 'conjunction', 'elongation'],
}

export type CalendarEventInput = {
  eventId: string
  titleVi?: string
  type?: string
  exploreView?: string | null
  exploreTarget?: string | null
  peakAt?: string | Date | null
  startAt?: string | Date | null
}

function dateLabelVi(v: unknown): string {
  if (!v) return ''
  const d = new Date(v as string)
  if (Number.isNaN(d.getTime())) return ''
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`
}

export function projectCalendarEvents(events: CalendarEventInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const ev of events ?? []) {
    const self = safeUrn(() => urn.event(str(ev?.eventId)))
    if (!self) continue
    const when = dateLabelVi(ev.peakAt || ev.startAt)
    nodes.push({ urn: self, kind: 'event', title: str(ev.titleVi) || str(ev.eventId), subtitle: when ? `Sự kiện · ${when}` : 'Sự kiện' })
    const target = str(ev.exploreTarget)
    // exploreTarget là entity hệ Mặt Trời ở view solar; ở view sky là mục tiêu bầu trời (cũng có thể là entity).
    if (target) {
      const to = safeUrn(() => urn.entity(target))
      if (to) edges.push(edge(self, to, 'about', 'derived', 0.9))
    }
    for (const cid of EVENT_TYPE_CONCEPTS[str(ev.type)] ?? []) {
      edges.push(edge(self, urn.concept(cid), 'illustrates', 'derived', 0.8))
    }
  }
  return { nodes, edges }
}

// ── Điểm neo bề mặt ─────────────────────────────────────────────────────────

export type AnchorInput = {
  id: string
  bodyId: string
  titleVi?: string
  blurbVi?: string
  conceptIds?: string[]
  checks?: Array<{ conceptId?: string }>
  missionEntityIds?: string[]
  article?: { id?: string }
}

/** Điểm neo: partOf → thiên thể, explains → concept, visitedBy → tàu, relatedTo → bài bách khoa. */
export function projectAnchors(anchors: AnchorInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const a of anchors ?? []) {
    const bodyId = str(a?.bodyId)
    const self = safeUrn(() => urn.anchor(bodyId, str(a?.id)))
    if (!self) continue
    nodes.push({ urn: self, kind: 'anchor', title: str(a.titleVi) || str(a.id), subtitle: str(a.blurbVi) || 'Địa danh' })
    edges.push(edge(self, urn.entity(bodyId), 'partOf', 'curated', 1))
    const taught = new Set([...ids(a.conceptIds), ...(a.checks ?? []).map((c) => str(c?.conceptId)).filter(Boolean)])
    for (const cid of taught) {
      const to = safeUrn(() => urn.concept(cid))
      if (to) edges.push(edge(self, to, 'explains', 'curated', 0.9))
    }
    for (const mission of ids(a.missionEntityIds)) {
      const to = safeUrn(() => urn.entity(mission))
      if (to) edges.push(edge(self, to, 'visitedBy', 'curated', 1))
    }
    const articleId = str(a.article?.id)
    if (articleId) {
      const to = safeUrn(() => urn.article(articleId))
      if (to) edges.push(edge(self, to, 'relatedTo', 'curated', 0.8))
    }
  }
  return { nodes, edges }
}

// ── Bách khoa ───────────────────────────────────────────────────────────────

export type ArticleInput = {
  id: string
  titleVi?: string
  kickerVi?: string
  sections?: Partial<Record<'beginner' | 'explorer' | 'researcher', Array<{ conceptIds?: string[] }>>>
  checks?: Partial<Record<'beginner' | 'explorer' | 'researcher', Array<{ conceptId?: string }>>>
}

/** Bài bách khoa: about → thiên thể cùng id, explains → concept được dạy/kiểm tra trong bài. */
export function projectArticles(articles: ArticleInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const a of articles ?? []) {
    const id = str(a?.id)
    const self = safeUrn(() => urn.article(id))
    if (!self) continue
    nodes.push({ urn: self, kind: 'article', title: str(a.titleVi) || id, subtitle: str(a.kickerVi) || 'Bách khoa' })
    edges.push(edge(self, urn.entity(id), 'about', 'curated', 1))
    const taught = new Map<string, number>()
    for (const list of Object.values(a.sections ?? {})) {
      for (const s of list ?? []) for (const c of ids(s?.conceptIds)) taught.set(c, Math.max(taught.get(c) ?? 0, 0.9))
    }
    for (const list of Object.values(a.checks ?? {})) {
      for (const q of list ?? []) {
        const c = str(q?.conceptId)
        if (c) taught.set(c, 1)
      }
    }
    for (const [cid, w] of taught) {
      const to = safeUrn(() => urn.concept(cid))
      if (to) edges.push(edge(self, to, 'explains', 'curated', w))
    }
  }
  return { nodes, edges }
}

// ── Thảo luận ───────────────────────────────────────────────────────────────

export type PostInput = { id: string; title?: string; learningLessonId?: string | null; forumName?: string }

export function projectPosts(posts: PostInput[]): Projection {
  const nodes: GraphNode[] = []
  const edges: KnowledgeEdge[] = []
  for (const p of posts ?? []) {
    const self = safeUrn(() => urn.post(str(p?.id)))
    if (!self) continue
    nodes.push({ urn: self, kind: 'post', title: str(p.title) || 'Bài thảo luận', subtitle: str(p.forumName) || 'Cộng đồng' })
    const lessonId = str(p.learningLessonId)
    if (lessonId) {
      const to = safeUrn(() => urn.lpLesson(lessonId))
      if (to) edges.push(edge(self, to, 'mentions', 'cms'))
    }
  }
  return { nodes, edges }
}

// ── Cạnh lưu tay (KnowledgeEdge trong DB) ───────────────────────────────────

export function projectStoredEdges(rows: Array<Partial<KnowledgeEdge>>): Projection {
  const edges: KnowledgeEdge[] = []
  for (const r of rows ?? []) {
    const from = parseUrn(r?.from)
    const to = parseUrn(r?.to)
    if (!from || !to || !r.type || !r.source) continue
    edges.push({
      from: from.urn,
      to: to.urn,
      type: r.type,
      source: r.source,
      weight: typeof r.weight === 'number' ? Math.max(0, Math.min(1, r.weight)) : 1,
      reviewed: r.reviewed !== false,
    })
  }
  return { nodes: [], edges }
}

export function mergeProjections(...parts: Projection[]): Projection {
  return { nodes: parts.flatMap((p) => p.nodes), edges: parts.flatMap((p) => p.edges) }
}
