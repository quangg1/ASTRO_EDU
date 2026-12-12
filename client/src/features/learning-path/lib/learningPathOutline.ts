import type { LearningModule } from '@/features/learning-path/data/learningPathCurriculum'

/**
 * Bỏ thân bài (sections / body / recallQuiz) của mọi bài trừ `keepLessonId` — dùng khi server truyền
 * lộ trình xuống trang đọc bài: chỉ bài đang xem cần nội dung đầy đủ (cả lộ trình đầy đủ ~3 MB).
 */
export function outlineModulesExcept(modules: LearningModule[], keepLessonId: string): LearningModule[] {
  return modules.map((m) => ({
    ...m,
    nodes: m.nodes.map((n) => {
      const depths = { ...n.depths }
      for (const k of Object.keys(depths) as Array<keyof typeof depths>) {
        depths[k] = (depths[k] || []).map((lesson) => {
          if (lesson.id === keepLessonId) return lesson
          const { sections: _s, body: _b, recallQuiz: _q, ...rest } = lesson as typeof lesson & {
            sections?: unknown
            body?: unknown
            recallQuiz?: unknown
          }
          return rest as typeof lesson
        })
      }
      return { ...n, depths }
    }),
  }))
}
