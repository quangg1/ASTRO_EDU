'use client'

import { useEffect, useState } from 'react'
import {
  LEARNING_CONCEPTS,
  LEARNING_MODULES,
  type LearningConcept,
  type LearningModule,
} from '@/features/learning-path/data/learningPathCurriculum'
import { fetchPublicConcepts } from '@/features/concepts/public'
import { fetchPublicLearningPathData } from '@/features/learning-path/public'

/**
 * Lộ trình cho các màn cần cấu trúc (mục lục, dashboard, Khám phá…) — bản rút gọn.
 * `skip`: trang đã có dữ liệu từ server (trang đọc bài) → không tải lại.
 */
export function useLearningPath(opts: { skip?: boolean; outline?: boolean } = {}) {
  const { skip = false, outline = true } = opts
  const [modules, setModules] = useState<LearningModule[]>(LEARNING_MODULES)
  const [concepts, setConcepts] = useState<LearningConcept[]>(LEARNING_CONCEPTS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (skip) return
    let cancelled = false
    Promise.all([fetchPublicLearningPathData({ outline }), fetchPublicConcepts()]).then(([incomingPath, incomingConcepts]) => {
      if (cancelled) return
      if (incomingPath?.modules?.length) {
        // Source of truth: DB learning path structure (module/node/lesson ids and ordering)
        setModules(incomingPath.modules)
      }
      if (incomingConcepts?.length) {
        setConcepts(incomingConcepts)
      }
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [skip, outline])

  return { modules, concepts, loaded, setModules }
}
