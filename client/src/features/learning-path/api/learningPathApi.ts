import { getApiPathBase } from '@/lib/apiConfig'
import { apiFetch } from '@/lib/apiRequestInit'
import type { LearningConcept, LearningModule, LessonItem, QuizQuestion } from '@/features/learning-path/data/learningPathCurriculum'

const API = `${getApiPathBase()}/learning-path`

/** Đảm bảo mỗi node có topicWeights[] (API/Mongo đôi khi không trả field) */
function normalizeEditorModules(modules: LearningModule[]): LearningModule[] {
  return modules.map((m) => ({
    ...m,
    nodes: (m.nodes || []).map((n) => ({
      ...n,
      topicWeights: Array.isArray(n.topicWeights)
        ? n.topicWeights.map((tw) => ({
            topicId: String((tw as { topicId?: string }).topicId || ''),
            weight: Math.max(0, Math.min(1, Number((tw as { weight?: number }).weight) || 0)),
          }))
        : [],
    })),
  }))
}

/**
 * Mặc định bản rút gọn (`?outline=1`): cấu trúc mô-đun / bài + conceptIds, không có thân bài
 * (bản đầy đủ ~3 MB chỉ trang đọc bài cần).
 */
export async function fetchPublicLearningPath(opts: { outline?: boolean } = {}): Promise<LearningModule[] | null> {
  try {
    const res = await fetch(opts.outline === false ? API : `${API}?outline=1`, { cache: 'no-store' })
    const data = await res.json()
    if (data.success && Array.isArray(data.data?.modules)) return data.data.modules as LearningModule[]
    return null
  } catch {
    return null
  }
}

export async function fetchPublicLearningPathData(opts: { outline?: boolean } = {}): Promise<{
  modules: LearningModule[]
  concepts: LearningConcept[]
} | null> {
  try {
    const res = await fetch(opts.outline === false ? API : `${API}?outline=1`, { cache: 'no-store' })
    const data = await res.json()
    if (data.success && Array.isArray(data.data?.modules)) {
      return {
        modules: data.data.modules as LearningModule[],
        concepts: Array.isArray(data.data?.concepts) ? (data.data.concepts as LearningConcept[]) : [],
      }
    }
    return null
  } catch {
    return null
  }
}

export async function fetchEditorLearningPath(): Promise<{
  modules: LearningModule[]
  concepts: LearningConcept[]
  published: boolean
} | null> {
  try {
    const res = await apiFetch(`${API}/editor`)
    const data = await res.json()
    if (data.success && Array.isArray(data.data?.modules)) {
      return {
        modules: normalizeEditorModules(data.data.modules as LearningModule[]),
        concepts: Array.isArray(data.data?.concepts) ? (data.data.concepts as LearningConcept[]) : [],
        published: !!data.data.published,
      }
    }
    return null
  } catch {
    return null
  }
}

export async function saveEditorLearningPath(
  modules: LearningModule[],
  published?: boolean,
): Promise<{
  ok: boolean
  modules?: LearningModule[]
  concepts?: LearningConcept[]
  published?: boolean
  invalidConceptIds?: string[]
  error?: string
}> {
  try {
    const res = await apiFetch(`${API}/editor`, {
      method: 'PUT',
      body: JSON.stringify({ modules, published }),
    })
    const data = await res.json()
    if (data.success && Array.isArray(data.data?.modules)) {
      return {
        ok: true,
        modules: normalizeEditorModules(data.data.modules as LearningModule[]),
        concepts: Array.isArray(data.data?.concepts) ? (data.data.concepts as LearningConcept[]) : [],
        published: !!data.data?.published,
        invalidConceptIds: Array.isArray(data.data?.invalidConceptIds) ? data.data.invalidConceptIds : [],
      }
    }
    if (data.success) return { ok: true }
    return { ok: false, error: data.error || 'Save failed' }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

export type RecallQuizDeliveryQuestion = {
  id: string
  type: string
  question: string
  options: { text: string }[]
}

export type RecallQuizSubmitResult = {
  passed: boolean
  score: number
  correctCount: number
  total: number
  perQuestion: Array<{
    questionId: string
    correct: boolean
    correctIndex: number
    explanation: string | null
  }>
  lessonId: string
  /** Gem server cộng khi chấm đạt (cùng dạng với phần thưởng của sự kiện lộ trình). */
  rewards?: { gemsEarned?: number; newBalance?: number | null; labels?: string[] } | null
}

export async function fetchRecallQuizDelivery(
  lessonId: string,
): Promise<{
  ok: boolean
  data?: {
    lessonId: string
    lessonTitle: string
    questions: RecallQuizDeliveryQuestion[]
  }
  error?: string
  code?: string
}> {
  try {
    const res = await apiFetch(`${API}/lessons/${encodeURIComponent(lessonId)}/recall-quiz`)
    const data = await res.json()
    if (data.success && data.data?.questions) {
      return { ok: true, data: data.data }
    }
    return {
      ok: false,
      error: data.error || 'Không tải được bài kiểm tra',
      code: data.code,
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

export async function submitRecallQuizAnswers(
  lessonId: string,
  answers: Record<string, number>,
): Promise<{ ok: boolean; data?: RecallQuizSubmitResult; error?: string; code?: string }> {
  try {
    const res = await apiFetch(`${API}/lessons/${encodeURIComponent(lessonId)}/recall-quiz/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    })
    const data = await res.json()
    if (data.success && data.data) {
      const result = data.data as RecallQuizSubmitResult
      // Gem quiz ghi nhớ do server cộng lúc chấm — báo cho toast và ví như phần thưởng lộ trình.
      if (result.rewards?.gemsEarned && result.rewards.gemsEarned > 0 && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('learning-path-rewards', { detail: result.rewards }))
        window.dispatchEvent(new CustomEvent('gem-wallet-changed'))
      }
      return { ok: true, data: result }
    }
    return {
      ok: false,
      error: data.error || 'Nộp bài thất bại',
      code: data.code,
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}

export async function generateRecallQuizForLesson(
  lesson: LessonItem,
): Promise<{ ok: boolean; recallQuiz?: QuizQuestion[]; error?: string }> {
  try {
    const res = await apiFetch(`${API}/editor/generate-quiz`, {
      method: 'POST',
      body: JSON.stringify({ lesson }),
    })
    const data = await res.json()
    if (data.success && Array.isArray(data.data?.recallQuiz)) {
      return { ok: true, recallQuiz: data.data.recallQuiz as QuizQuestion[] }
    }
    return { ok: false, error: data.error || 'Generate quiz failed' }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' }
  }
}
