import { z } from 'zod'

/**
 * Bài bách khoa (`article:<entityId>`) — docs/plans/solar-encyclopedia-and-knowledge-graph.md §B.2.
 * Infobox và mục "so với Trái Đất" tự sinh từ `facts`, không viết tay.
 */

export const ENCYCLOPEDIA_DEPTHS = ['beginner', 'explorer', 'researcher'] as const
export type EncyclopediaDepth = (typeof ENCYCLOPEDIA_DEPTHS)[number]

export const ENCYCLOPEDIA_DEPTH_VI: Record<EncyclopediaDepth, string> = {
  beginner: 'Cơ bản',
  explorer: 'Khám phá',
  researcher: 'Nghiên cứu',
}

const num = z.number().finite()

/** Số liệu chuẩn (NASA NSSDC Planetary / Sun Fact Sheet, hệ mét). */
export const BodyFactsSchema = z.object({
  kind: z.enum(['star', 'terrestrial', 'gas-giant', 'ice-giant']),
  diameterKm: num,
  /** 10^24 kg */
  massE24Kg: num,
  densityKgM3: num,
  gravityMS2: num,
  escapeKmS: num,
  /** Chu kỳ tự quay so với sao (giờ); âm = quay nghịch. */
  rotationHours: num,
  /** Một ngày Mặt Trời (giờ) — null với Mặt Trời. */
  dayHours: num.nullable(),
  /** Bán trục lớn (triệu km) — null với Mặt Trời. */
  distanceMkm: num.nullable(),
  perihelionMkm: num.nullable(),
  aphelionMkm: num.nullable(),
  orbitalPeriodDays: num.nullable(),
  orbitalVelocityKmS: num.nullable(),
  inclinationDeg: num.nullable(),
  eccentricity: num.nullable(),
  /** Độ nghiêng trục so với mặt phẳng quỹ đạo. */
  obliquityDeg: num,
  meanTempC: num,
  /** null = không có bề mặt rắn. */
  surfacePressureBar: num.nullable(),
  moons: z.object({ count: z.number().int().min(0), atLeast: z.boolean().default(false), asOf: z.number().int() }),
  rings: z.boolean(),
  globalMagneticField: z.boolean(),
  atmosphereVi: z.string(),
})
export type BodyFacts = z.infer<typeof BodyFactsSchema>

export const ArticleSectionSchema = z.object({
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  /** Khái niệm mà đoạn này dạy — hiện thành chip, đồng thời là cạnh đồ thị article → concept. */
  conceptIds: z.array(z.string()).default([]),
})
export type ArticleSection = z.infer<typeof ArticleSectionSchema>

export const ArticleCheckSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(3).max(5),
  answer: z.number().int().min(0),
  explanation: z.string().min(1),
  /** Khái niệm được kiểm tra — câu đúng/sai cập nhật mastery của concept này. */
  conceptId: z.string().min(1),
})
export type ArticleCheck = z.infer<typeof ArticleCheckSchema>

export const ArticleTimelineItemSchema = z.object({
  year: z.number().int(),
  /** Năm kết thúc (khoảng thời gian, vd. sứ mệnh 2004–2017). */
  untilYear: z.number().int().optional(),
  kind: z.enum(['discovery', 'mission', 'observation', 'theory']),
  textVi: z.string().min(1),
  /** Tàu vũ trụ trong catalog 3D (nếu có) → link sang Explore. */
  entityId: z.string().optional(),
})
export type ArticleTimelineItem = z.infer<typeof ArticleTimelineItemSchema>

const depthRecord = <T extends z.ZodTypeAny>(item: T) =>
  z.object({ beginner: z.array(item).min(1), explorer: z.array(item).min(1), researcher: z.array(item).min(1) })

export const EncyclopediaArticleSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  kickerVi: z.string().min(1),
  leadVi: z.string().min(1),
  facts: BodyFactsSchema,
  sections: depthRecord(ArticleSectionSchema),
  checks: depthRecord(ArticleCheckSchema),
  timeline: z.array(ArticleTimelineItemSchema).min(1),
  sources: z.array(z.object({ label: z.string(), url: z.string().url() })).min(1),
  updatedAt: z.string(),
})
export type EncyclopediaArticle = z.infer<typeof EncyclopediaArticleSchema>

export type EncyclopediaArticleSummary = Pick<EncyclopediaArticle, 'id' | 'titleVi' | 'titleEn' | 'kickerVi' | 'leadVi' | 'facts'>

export function parseEncyclopediaArticle(raw: unknown): EncyclopediaArticle {
  const article = EncyclopediaArticleSchema.parse(raw)
  for (const depth of ENCYCLOPEDIA_DEPTHS) {
    for (const check of article.checks[depth]) {
      if (check.answer >= check.options.length) throw new Error(`${article.id}/${check.id}: answer ngoài phạm vi`)
    }
  }
  return article
}

// ── Đơn vị học (mastery / spaced review) ────────────────────────────────────

const UNIT_PREFIX = 'enc:'

/** Mỗi depth của một bài là một "đơn vị học" — dùng làm lessonId trong learning-state. */
export function encyclopediaUnitId(articleId: string, depth: EncyclopediaDepth): string {
  return `${UNIT_PREFIX}${articleId}:${depth}`
}

export function parseEncyclopediaUnitId(raw: unknown): { articleId: string; depth: EncyclopediaDepth } | null {
  if (typeof raw !== 'string' || !raw.startsWith(UNIT_PREFIX)) return null
  const rest = raw.slice(UNIT_PREFIX.length)
  const cut = rest.lastIndexOf(':')
  if (cut <= 0) return null
  const depth = rest.slice(cut + 1) as EncyclopediaDepth
  if (!ENCYCLOPEDIA_DEPTHS.includes(depth)) return null
  return { articleId: rest.slice(0, cut), depth }
}

export function encyclopediaHref(articleId: string, depth?: EncyclopediaDepth): string {
  const base = `/encyclopedia/${encodeURIComponent(articleId)}`
  return depth && depth !== 'beginner' ? `${base}?depth=${depth}` : base
}

/** Đạt checkpoint: đúng ≥ 2/3 (làm tròn lên). */
export function checkpointPassed(correct: number, total: number): boolean {
  return total > 0 && correct >= Math.ceil((total * 2) / 3)
}

// ── Infobox & so sánh (tự sinh) ─────────────────────────────────────────────

const AU_MKM = 149.598

function fmt(n: number, digits = 0): string {
  return n.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

function sig(n: number): string {
  const a = Math.abs(n)
  if (a >= 100) return fmt(n, 0)
  if (a >= 10) return fmt(n, 1)
  if (a >= 1) return fmt(n, 2)
  return fmt(n, 3)
}

function times(value: number, earth: number): string | null {
  if (!earth || !Number.isFinite(value)) return null
  const r = value / earth
  if (Math.abs(r - 1) < 0.005) return 'bằng Trái Đất'
  return `×${sig(r)} Trái Đất`
}

function durationVi(hours: number): string {
  const h = Math.abs(hours)
  if (h < 48) return `${sig(h)} giờ`
  const days = h / 24
  if (days < 1000) return `${sig(days)} ngày Trái Đất`
  return `${sig(days / 365.25)} năm Trái Đất`
}

export type InfoboxRow = { key: string; labelVi: string; value: string; compareVi?: string | null }

/** Bảng dữ kiện + "so với Trái Đất" từ số liệu thô. `earth` = facts của Trái Đất. */
export function buildInfobox(f: BodyFacts, earth: BodyFacts, isEarth = false): InfoboxRow[] {
  const cmp = (v: number, e: number) => (isEarth ? null : times(v, e))
  const rows: InfoboxRow[] = [
    { key: 'diameter', labelVi: 'Đường kính', value: `${fmt(f.diameterKm)} km`, compareVi: cmp(f.diameterKm, earth.diameterKm) },
    { key: 'mass', labelVi: 'Khối lượng', value: `${sig(f.massE24Kg)} × 10²⁴ kg`, compareVi: cmp(f.massE24Kg, earth.massE24Kg) },
    { key: 'density', labelVi: 'Mật độ', value: `${fmt(f.densityKgM3)} kg/m³`, compareVi: cmp(f.densityKgM3, earth.densityKgM3) },
    { key: 'gravity', labelVi: 'Trọng lực bề mặt', value: `${sig(f.gravityMS2)} m/s²`, compareVi: cmp(f.gravityMS2, earth.gravityMS2) },
    { key: 'escape', labelVi: 'Vận tốc thoát', value: `${sig(f.escapeKmS)} km/s`, compareVi: cmp(f.escapeKmS, earth.escapeKmS) },
    {
      key: 'rotation',
      labelVi: 'Tự quay một vòng',
      value: `${durationVi(f.rotationHours)}${f.rotationHours < 0 ? ' (quay nghịch)' : ''}`,
      compareVi: cmp(Math.abs(f.rotationHours), Math.abs(earth.rotationHours)),
    },
  ]
  if (f.dayHours != null) {
    rows.push({ key: 'day', labelVi: 'Một ngày (Mặt Trời mọc lại)', value: durationVi(f.dayHours), compareVi: cmp(f.dayHours, earth.dayHours ?? 24) })
  }
  if (f.orbitalPeriodDays != null) {
    rows.push({
      key: 'year',
      labelVi: 'Một năm (quanh Mặt Trời)',
      value: f.orbitalPeriodDays < 1000 ? `${sig(f.orbitalPeriodDays)} ngày` : `${sig(f.orbitalPeriodDays / 365.25)} năm`,
      compareVi: cmp(f.orbitalPeriodDays, earth.orbitalPeriodDays ?? 365.25),
    })
  }
  if (f.distanceMkm != null) {
    rows.push({
      key: 'distance',
      labelVi: 'Cách Mặt Trời (trung bình)',
      value: `${fmt(f.distanceMkm, 1)} triệu km`,
      compareVi: isEarth ? '1 AU (định nghĩa)' : `${sig(f.distanceMkm / AU_MKM)} AU`,
    })
  }
  rows.push(
    { key: 'obliquity', labelVi: 'Độ nghiêng trục', value: `${sig(f.obliquityDeg)}°`, compareVi: isEarth ? null : `Trái Đất ${sig(earth.obliquityDeg)}°` },
    { key: 'temp', labelVi: f.kind === 'star' ? 'Nhiệt độ bề mặt (quang cầu)' : 'Nhiệt độ trung bình', value: `${fmt(f.meanTempC)} °C`, compareVi: isEarth ? null : `Trái Đất ${fmt(earth.meanTempC)} °C` },
    {
      key: 'pressure',
      labelVi: 'Áp suất bề mặt',
      value: f.surfacePressureBar == null ? 'Không có bề mặt rắn' : f.surfacePressureBar < 1e-6 ? 'Gần như chân không' : `${sig(f.surfacePressureBar)} bar`,
      compareVi: f.surfacePressureBar && !isEarth && f.surfacePressureBar > 1e-6 ? times(f.surfacePressureBar, earth.surfacePressureBar ?? 1) : null,
    },
  )
  if (f.kind !== 'star') {
    rows.push(
      { key: 'moons', labelVi: 'Vệ tinh đã biết', value: `${f.moons.atLeast ? '≥ ' : ''}${fmt(f.moons.count)} (${f.moons.asOf})` },
      { key: 'rings', labelVi: 'Vành đai', value: f.rings ? 'Có' : 'Không' },
    )
  }
  rows.push(
    { key: 'magnetic', labelVi: 'Từ trường toàn cầu', value: f.globalMagneticField ? 'Có' : 'Không' },
    { key: 'atmosphere', labelVi: f.kind === 'star' ? 'Thành phần' : 'Khí quyển', value: f.atmosphereVi },
  )
  return rows
}

/** Một hàng của bảng so sánh: giá trị từng vật thể + vật lớn nhất (để tô đậm). */
export type CompareRow = { key: string; labelVi: string; values: string[]; maxIndex: number | null }

export function buildCompareRows(facts: BodyFacts[]): CompareRow[] {
  const row = (key: string, labelVi: string, pick: (f: BodyFacts) => number | null, show: (v: number) => string): CompareRow => {
    const raw = facts.map(pick)
    let maxIndex: number | null = null
    raw.forEach((v, i) => {
      if (v != null && (maxIndex == null || v > (raw[maxIndex] as number))) maxIndex = i
    })
    return { key, labelVi, values: raw.map((v) => (v == null ? '—' : show(v))), maxIndex }
  }
  return [
    row('diameter', 'Đường kính', (f) => f.diameterKm, (v) => `${fmt(v)} km`),
    row('mass', 'Khối lượng (× Trái Đất)', (f) => f.massE24Kg / 5.97, (v) => sig(v)),
    row('density', 'Mật độ', (f) => f.densityKgM3, (v) => `${fmt(v)} kg/m³`),
    row('gravity', 'Trọng lực', (f) => f.gravityMS2, (v) => `${sig(v)} m/s²`),
    row('day', 'Một ngày', (f) => f.dayHours, (v) => durationVi(v)),
    row('year', 'Một năm', (f) => f.orbitalPeriodDays, (v) => (v < 1000 ? `${sig(v)} ngày` : `${sig(v / 365.25)} năm`)),
    row('distance', 'Cách Mặt Trời', (f) => (f.distanceMkm == null ? null : f.distanceMkm / AU_MKM), (v) => `${sig(v)} AU`),
    row('temp', 'Nhiệt độ TB', (f) => f.meanTempC, (v) => `${fmt(v)} °C`),
    row('obliquity', 'Nghiêng trục', (f) => f.obliquityDeg, (v) => `${sig(v)}°`),
    row('moons', 'Vệ tinh', (f) => (f.kind === 'star' ? null : f.moons.count), (v) => fmt(v)),
  ]
}
