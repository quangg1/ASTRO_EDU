/**
 * Mô hình trình bày bài Lộ trình theo kiểu bài viết học thuật:
 * phân vai từng block (mở đầu / mục tiêu / mục đánh số / tóm tắt / tài liệu tham khảo),
 * đánh số mục – hình – công thức, mục lục và vài con số cho phần đầu bài.
 */
import type { LessonSection } from '@/features/courses/public'

export type ArticleRole =
  | 'intro'
  | 'objectives'
  | 'heading'
  | 'subheading'
  | 'summary'
  | 'references'
  | 'figure'
  | 'equation'
  | 'interactive'
  | 'callout'
  | 'other'

export type ArticleBlock = {
  idx: number
  id: string
  role: ArticleRole
  sec: LessonSection
  /** Số mục (1, 2, …) cho `heading`. */
  sectionNo?: number
  /** Số hình (ảnh + biểu đồ dùng chung dãy số). */
  figureNo?: number
  /** Số công thức. */
  equationNo?: number
}

export type ArticleOutlineItem = { idx: number; id: string; title: string; no?: number; role: ArticleRole }

export type ArticleStats = {
  words: number
  minutes: number
  figures: number
  equations: number
  interactives: number
}

const RE_OBJECTIVES = /^bạn sẽ học được/i
const RE_SUMMARY = /^tóm tắt/i
const RE_REFERENCES = /^(nguồn|tài liệu tham khảo)\s*$/i

function titleOf(sec: LessonSection): string {
  return String(sec.title || '').trim()
}

function richRole(sec: LessonSection, isFirstRich: boolean): ArticleRole {
  const t = titleOf(sec)
  if (RE_OBJECTIVES.test(t)) return 'objectives'
  if (RE_SUMMARY.test(t)) return 'summary'
  if (RE_REFERENCES.test(t)) return 'references'
  if (isFirstRich) return 'intro'
  if (!t) return 'other'
  return sec.sectionLevel === 'sub' ? 'subheading' : 'heading'
}

export function buildArticleBlocks(sections: LessonSection[], idPrefix = 'lesson-section'): ArticleBlock[] {
  let sectionNo = 0
  let figureNo = 0
  let equationNo = 0
  let seenRich = false
  return sections.map((sec, idx) => {
    const base = { idx, id: `${idPrefix}-${idx}`, sec }
    switch (sec.type) {
      case 'richtext': {
        const role = richRole(sec, !seenRich)
        seenRich = true
        if (role === 'heading') return { ...base, role, sectionNo: ++sectionNo }
        return { ...base, role }
      }
      case 'image':
      case 'gif':
      case 'chart':
        return { ...base, role: 'figure', figureNo: ++figureNo }
      case 'math':
        return { ...base, role: 'equation', equationNo: ++equationNo }
      case 'slider':
        return { ...base, role: 'interactive' }
      case 'callout':
        return { ...base, role: 'callout' }
      default:
        return { ...base, role: 'other' }
    }
  })
}

/** Mục lục: chỉ các mục chữ (không liệt kê hình, công thức, khung chú ý). */
export function buildArticleOutline(blocks: ArticleBlock[]): ArticleOutlineItem[] {
  const out: ArticleOutlineItem[] = []
  for (const b of blocks) {
    if (b.role === 'intro') out.push({ idx: b.idx, id: b.id, title: 'Mở đầu', role: b.role })
    else if (b.role === 'objectives') out.push({ idx: b.idx, id: b.id, title: 'Mục tiêu bài học', role: b.role })
    else if (b.role === 'heading') out.push({ idx: b.idx, id: b.id, title: titleOf(b.sec), no: b.sectionNo, role: b.role })
    else if (b.role === 'summary') out.push({ idx: b.idx, id: b.id, title: 'Tóm tắt', role: b.role })
    else if (b.role === 'references') out.push({ idx: b.idx, id: b.id, title: 'Tài liệu tham khảo', role: b.role })
  }
  return out
}

function plainText(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
}

export function buildArticleStats(blocks: ArticleBlock[]): ArticleStats {
  let words = 0
  for (const b of blocks) {
    const s = b.sec
    if (b.role === 'references') continue
    const txt = [s.title, s.html, s.content, s.caption, ...(s.bullets || [])].filter(Boolean).join(' ')
    words += plainText(txt).split(/\s+/).filter(Boolean).length
  }
  const figures = blocks.filter((b) => b.role === 'figure').length
  const equations = blocks.filter((b) => b.role === 'equation').length
  const interactives = blocks.filter((b) => b.role === 'interactive').length
  // ~200 từ/phút cho văn bản khoa học tiếng Việt + thời gian xem hình/công thức.
  const minutes = Math.max(1, Math.round(words / 200 + figures * 0.25 + equations * 0.3 + interactives * 0.5))
  return { words, minutes, figures, equations, interactives }
}

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
}

/** Số kiểu Việt Nam: 1.234,5 — số rất lớn/rất nhỏ viết 1,23 × 10⁻⁴. */
export function formatSciVi(value: number, sig = 4): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e7 || abs < 1e-3) {
    const [m, e] = value.toExponential(sig - 1).split('e')
    const mant = Number(m).toLocaleString('vi-VN', { maximumSignificantDigits: sig })
    const exp = String(Number(e)).split('').map((c) => SUPERSCRIPT[c] ?? c).join('')
    return `${mant} × 10${exp}`
  }
  return value.toLocaleString('vi-VN', { maximumSignificantDigits: sig })
}

/**
 * `sliderUnit` trong dữ liệu khi là đơn vị của biến kéo (K, µm, ngày…), khi là của kết quả (%, ppm, kg/m³…).
 * Quy tắc: bắt đầu bằng %/ppm, bằng "lần", hoặc xuất hiện trong tiêu đề → đơn vị kết quả.
 */
export function sliderUnitTarget(unit: string, title: string): 'input' | 'output' {
  const u = unit.trim()
  if (!u) return 'input'
  if (/^(%|ppm)/i.test(u) || /^lần$/i.test(u)) return 'output'
  if (title && title.toLowerCase().includes(u.toLowerCase())) return 'output'
  return 'input'
}
