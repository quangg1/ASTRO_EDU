export type AgentSurface =
  | 'learning_path'
  | 'explore'
  | 'course'
  | 'dashboard'
  | 'studio'
  | 'calendar'
  | 'general'

export type SessionContext = {
  surface: AgentSurface
  pathname: string
  routeLabel?: string | null
  lessonId?: string | null
  lessonTitle?: string | null
  moduleId?: string | null
  nodeId?: string | null
  depth?: string | null
  courseSlug?: string | null
  narrativeKey?: string | null
  planet?: string | null
  stageTimeMa?: number | null
  entityId?: string | null
  /** Hóa thạch user đang chọn trên globe Deep History (nếu có). */
  focusedFossilId?: string | null
  focusedFossilName?: string | null
  focusedFossilPhylum?: string | null
  /** Beat timeline Deep History đang xem (sync từ dock, không chỉ URL ?stage=). */
  narrativeBeatId?: number | null
  narrativeBeatName?: string | null
  narrativeBeatTimeMa?: number | null
  narrativeBeatAgeLabel?: string | null
  /** Ghim địa điểm narrative trên globe (nếu có). */
  selectedSite?: ExploreNarrativeSiteContext | null
  /** Sinh vật tiêu biểu của giai đoạn Trái Đất. */
  iconicOrganisms?: ExploreIconicOrganismContext[] | null
  /** La bàn / planetarium (view=sky). */
  skyContext?: ExploreSkyContext | null
  /** Chỉ bật coach Socratic sau khi vừa trượt quiz trong phiên này — không suy từ dữ liệu cũ. */
  coachTrigger?: 'quiz_failed' | null
  /** Có quiz ôn cho bài hiện tại (client biết từ LP). */
  recallQuizAvailable?: boolean
  /** Khóa cứng agent trong lúc làm kiểm tra. */
  quizLock?: 'recall' | 'course_exam' | null
  recallQuizActive?: boolean
  activeSectionId?: string | null
  activeSectionTitle?: string | null
  activeSectionExcerpt?: string | null
  /** Lịch thiên văn — sự kiện đang xem / liên kết bài học. */
  calendarEventId?: string | null
  calendarEventTitle?: string | null
  calendarEventType?: string | null
  calendarEventKind?: 'observable' | 'educational' | null
  calendarEventSummary?: string | null
  calendarLessonHref?: string | null
  calendarExploreView?: 'sky' | 'solar' | null
  calendarExploreTarget?: string | null
  calendarUpcomingTitles?: string[] | null
}

export type ExploreNarrativeSiteContext = {
  siteId: string
  nameVi: string
  kind: string
  blurbVi: string
}

export type ExploreIconicOrganismContext = {
  nameVi: string
  name: string
  description: string
  hasModel3d: boolean
}

export type ExploreSkyContext = {
  pinnedTargetId: string
  pinnedTargetLabel: string
  pinnedTargetKind: 'body' | 'constellation' | 'star' | 'deepsky'
  sceneHighlightId: string | null
  sceneHighlightLabel: string | null
  observerLatDeg: number
  observerLonDeg: number
  observerTimeIso: string
  observerLocationLabel: string
  lightPollution: string
  museumBlurbVi: string | null
}

export type SpacedReviewLesson = {
  lessonId: string
  title: string
  moduleId?: string
  nodeId?: string
  dueReason?: string
  daysSinceReview?: number
  /** Có với đơn vị ngoài Lộ trình (vd. bách khoa `enc:…`) — mở thẳng link này. */
  href?: string
  kind?: 'encyclopedia' | 'anchor'
}

export type DepthSuggestion = {
  suggestedDepth: string
  reason: string
  confidence?: string
}

export type WeakLessonSignal = {
  lessonId: string
  signals: string[]
  score: number
  quizFailCount?: number
  dwellSec?: number
  revisitCount?: number
}

export type LearnerTierSummary = {
  id?: string
  nameVi?: string
  emoji?: string
  progressPct?: number
  gemsToNextTier?: number
  nextTierNameVi?: string | null
}

export type NearbyUnlockHint = {
  kind: string
  labelVi: string
  costGem?: number
  gemsNeeded?: number
  entityId?: string
  skuId?: string
}

export type ActiveCohortSummary = {
  cohortTitle?: string
  pendingAssignments?: number
  upcomingDeadlineCount?: number
}

export type CommunityThreadSuggestion = {
  postId: string
  title: string
  forumSlug: string
  href: string
  voteCount?: number
  commentCount?: number
  contextTitle?: string | null
}

export type LearnerSnapshot = {
  completedLessonCount?: number
  masteredLessonCount?: number
  recentLessonIds?: string[]
  weakLessons?: WeakLessonSignal[]
  misconceptions?: Array<{ tag: string; lessonId?: string; conceptId?: string }>
  coachChips?: Array<{ label: string; action: string; lessonId?: string; moduleId?: string; nodeId?: string }>
  spacedReviewDue?: { dueLessons: SpacedReviewLesson[]; totalDue: number }
  preferredDepth?: string | null
  depthSuggestion?: DepthSuggestion | null
  gemBalance?: number
  learnerTier?: LearnerTierSummary | null
  nearbyUnlocks?: NearbyUnlockHint[]
  activeCohort?: ActiveCohortSummary | null
}

export type AgentClientAction =
  | { type: 'open_lesson'; courseSlug: string; lessonSlug: string }
  | {
      type: 'open_learning_path_lesson'
      lessonId: string
      moduleId: string
      nodeId: string
    }
  | { type: 'navigate_to_narrative'; planet: string; stageTimeMa: number; pinId?: string | null; entityId?: string | null }
  | { type: 'go_to_explore'; stageTimeMa: number }
  | {
      type: 'focus_showcase_entity'
      entityId: string
      entityName?: string | null
      planet?: string | null
      syncPlanet?: boolean
      openHistory?: boolean
    }
  | { type: 'suggest_depth_switch'; suggestedDepth: string; reason: string }
  | { type: 'open_courses' }
  | { type: 'open_dashboard' }
  | { type: 'open_my_courses' }
  | { type: 'highlight_concept_in_map'; conceptId: string }
  | {
      type: 'show_related_lessons'
      lessons: Array<{ lessonId: string; title: string; moduleId: string; nodeId: string }>
    }
  | { type: 'start_recall_quiz'; lessonId: string; moduleId: string; nodeId: string }
  | {
      type: 'generate_concept_quiz'
      quizSessionId: string
      conceptId: string
      conceptTitle: string
      lessonId?: string | null
      questions: Array<{
        id: string
        type: string
        question: string
        options: { text: string }[]
      }>
    }
  | { type: 'suggest_community_thread'; threads: CommunityThreadSuggestion[] }
  | {
      type: 'search_learning_content'
      lpLessons: Array<{
        lessonId: string
        title: string
        moduleId: string
        nodeId: string
        href: string
        snippet?: string
      }>
      communityThreads: CommunityThreadSuggestion[]
    }

export type AgentMessageResponse = {
  success: boolean
  session?: {
    sessionId?: string
    tier?: string
    quotaRemaining?: number | null
    /** Đơn vị quota đã trừ trong lượt tin nhắn này */
    quotaTurnUsed?: number | null
    /** Câu hỏi còn lại hôm nay (null: khách hoặc không giới hạn) */
    dailyQuestionsRemaining?: number | null
    guestSessionId?: string
    trialExpired?: boolean
    allowedTools?: string[]
  }
  message?: { role: string; content: string }
  tool_calls?: Array<{ id?: string; name: string; arguments: Record<string, unknown> }>
  tool_results?: Array<{
    id?: string
    name?: string
    ok: boolean
    code?: string
    clientAction?: AgentClientAction
    suggestion?: string
  }>
  fallback?: boolean
  chips?: Array<{ label: string; action: string }>
  /** Nguồn RAG đã đưa cho model — đánh số khớp [n] trong câu trả lời. */
  sources?: AgentRagSource[]
  error?: string
  code?: string
}

export type AgentRagSource = {
  n: number
  type: 'lesson' | 'concept' | 'encyclopedia' | 'event' | 'community' | string
  title: string
  section?: string | null
  href?: string | null
}

export type AgentSessionSummary = {
  sessionId: string
  title: string
  preview: string
  contextLabel: string
  messageCount: number
  createdAt?: string
  updatedAt?: string
}

export type AgentStoredMessage = {
  role: 'user' | 'assistant'
  content: string
  hasImage?: boolean
  createdAt?: string
}

export type AgentSessionDetail = {
  sessionId: string
  title: string
  contextLabel: string
  messageCount: number
  messages: AgentStoredMessage[]
  createdAt?: string
  updatedAt?: string
}
