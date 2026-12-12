import { notFound } from 'next/navigation'
import { getLessonById } from '@/data/learningPathCurriculum'
import { getMergedLearningPathData } from '@/features/learning-path/server'
import { LearningLessonView, outlineModulesExcept } from '@/features/learning-path/public'

type Props = { params: { moduleId: string; nodeId: string; lessonId: string } }

export async function generateMetadata({ params }: Props) {
  const id = decodeURIComponent(params.lessonId)
  const { modules } = await getMergedLearningPathData()
  const hit = getLessonById(id, modules)
  if (!hit) return { title: 'Bài học' }
  return {
    title: `${hit.lesson.titleVi} | ${hit.node.titleVi}`,
    description: hit.lesson.title || hit.lesson.titleVi,
  }
}

export default async function TutorialLessonPage({ params }: Props) {
  const id = decodeURIComponent(params.lessonId)
  const { modules, concepts } = await getMergedLearningPathData()
  const hit = getLessonById(id, modules)
  if (!hit) notFound()
  return (
    <LearningLessonView
      // Chỉ bài đang xem giữ nội dung đầy đủ — trang không còn nhúng cả lộ trình ~3 MB.
      modules={outlineModulesExcept(modules, hit.lesson.id)}
      concepts={concepts}
      module={hit.module}
      node={hit.node}
      depth={hit.depth}
      lesson={hit.lesson}
    />
  )
}
