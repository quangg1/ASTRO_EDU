const { internalServiceHeaders } = require('../../../shared/internalServiceAuth');
const { directGatewayChat, isDirectGatewayAvailable } = require('./gatewayDirectChat');

/**
 * AGENT_AI_MODE=direct: bỏ qua dịch vụ Python, luôn gọi thẳng Neon AI Gateway.
 * Mặc định (auto): thử dịch vụ Python trước; lỗi / không với tới thì gọi thẳng gateway.
 */
const AGENT_AI_MODE = String(process.env.AGENT_AI_MODE || 'auto').trim().toLowerCase();
/** Sau một lần dịch vụ Python lỗi, đi thẳng gateway trong khoảng này thay vì chờ lại. */
const PYTHON_COOLDOWN_MS = 60_000;
let pythonDownUntil = 0;

function preferDirect() {
  if (!isDirectGatewayAvailable()) return false;
  return AGENT_AI_MODE === 'direct' || Date.now() < pythonDownUntil;
}

function markPythonDown(error) {
  pythonDownUntil = Date.now() + PYTHON_COOLDOWN_MS;
  console.warn('[agent] AI service unavailable, using direct gateway:', error);
}

const AI_SERVICE_URL = (
  process.env.AI_SERVICE_URL || 'http://127.0.0.1:5005'
)
  .trim()
  .replace(/\/$/, '');

function aiServiceHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json',
    ...internalServiceHeaders(),
    ...extra,
  };
}
const RAG_TIMEOUT_MS = 3000;
const CHAT_TIMEOUT_MS = 70000;

/**
 * @param {object} body
 * @returns {Promise<{ message?: { role: string, content: string }, tool_calls?: unknown[], error?: string, rag_ms?: number }>}
 */
async function callPythonChat(body) {
  if (!AI_SERVICE_URL) {
    return { error: 'AI_SERVICE_URL not configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const res = await fetch(`${AI_SERVICE_URL}/chat`, {
      method: 'POST',
      headers: aiServiceHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err =
        typeof data.error === 'string' ? data.error : data.detail || 'AI service error';
      return { error: err };
    }
    const usage = data.usage || null;
    return { ...data, usage };
  } catch (e) {
    const msg = e?.name === 'AbortError' ? 'AI request timeout' : e?.message || 'AI unavailable';
    return { error: msg };
  } finally {
    clearTimeout(timer);
  }
}

function mapContextForAi(
  tier,
  agentContext,
  sessionContext,
  coursePayload,
  contextBudget,
  learnerSnapshot = null,
) {
  const surface = sessionContext?.surface;
  const isCourse =
    tier === 'course_enrolled' ||
    tier === 'course_trial' ||
    (surface === 'course' && coursePayload);

  let contextLabel = 'general';
  if (isCourse) contextLabel = 'course';
  else if (surface === 'learning_path' || agentContext?.currentLesson) {
    contextLabel = 'learning_path';
  }   else if (surface === 'explore') {
    contextLabel = 'explore';
  } else if (surface === 'calendar') {
    contextLabel = 'calendar';
  }

  const agentState = {
    pathname: sessionContext?.pathname ?? '/',
    route_label: sessionContext?.routeLabel ?? null,
    agent_tier: tier,
    lesson_id: sessionContext?.lessonId ?? null,
    lesson_title: sessionContext?.lessonTitle ?? null,
    module_id: sessionContext?.moduleId ?? null,
    node_id: sessionContext?.nodeId ?? null,
    depth: sessionContext?.depth ?? null,
    preferred_depth:
      agentContext?.preferredDepth ??
      learnerSnapshot?.preferredDepth ??
      sessionContext?.preferredDepth ??
      null,
    planet: sessionContext?.planet ?? null,
    stage_time_ma: sessionContext?.stageTimeMa ?? null,
    progress: agentContext?.progress ?? null,
    current_lesson: agentContext?.currentLesson ?? null,
    weak_lessons: agentContext?.weakLessons ?? null,
    misconceptions: agentContext?.misconceptions ?? null,
    coach_trigger: sessionContext?.coachTrigger ?? null,
    recall_quiz_available: Boolean(sessionContext?.recallQuizAvailable),
    active_section: agentContext?.activeSection ?? null,
    narrative_context: agentContext?.narrativeContext ?? null,
    spaced_review_due: agentContext?.spacedReviewDue?.dueLessons?.slice(0, 3) ?? null,
    depth_suggestion: agentContext?.depthSuggestion ?? null,
    entity_id: sessionContext?.entityId ?? null,
    active_cohort: agentContext?.activeCohort ?? null,
    concept_graph: agentContext?.conceptGraphCtx ?? null,
    learner_economy: agentContext?.learnerEconomy ?? null,
    studio_assist: agentContext?.studioAssist ?? null,
    deep_history_confidence: agentContext?.narrativeContext?.confidence ?? null,
    deep_history_disclaimer: agentContext?.narrativeContext?.confidenceDisclaimerVi ?? null,
    earth_fossil_context: agentContext?.earthFossilContext ?? null,
    showcase_context: agentContext?.showcaseContext ?? null,
    explore_scene_context: agentContext?.exploreSceneContext ?? null,
    astronomy_calendar_context: agentContext?.astronomyCalendarContext ?? null,
    calendar_event_id: sessionContext?.calendarEventId ?? null,
    calendar_event_title: sessionContext?.calendarEventTitle ?? null,
    calendar_lesson_href: sessionContext?.calendarLessonHref ?? null,
    tutoring_style: agentContext?.tutoringStyle ?? 'balanced',
    learner_interests: agentContext?.learnerInterests?.length
      ? agentContext.learnerInterests
      : null,
    current_concept_ids: agentContext?.currentLesson?.conceptIds?.length
      ? agentContext.currentLesson.conceptIds
      : null,
    lesson_learning_state: agentContext?.lessonLearningState
      ? {
          mastery: agentContext.lessonLearningState.mastery,
          confidence: agentContext.lessonLearningState.confidence,
          quiz_fail_streak: agentContext.lessonLearningState.quizFailStreak,
          next_best_action: agentContext.lessonLearningState.nextBestAction,
          signals: agentContext.lessonLearningState.signals,
        }
      : null,
    concept_learning_states: (agentContext?.conceptLearningStates || []).map((c) => ({
      concept_id: c.conceptId,
      mastery: c.mastery,
      confidence: c.confidence,
      recommended_difficulty: c.recommendedDifficulty,
      misconceptions: (c.misconceptions || []).map((m) => m.tag),
    })),
    context_budget: contextBudget ?? null,
  };

  let learning_path = null;
  if (contextLabel === 'learning_path' && agentContext?.currentLesson) {
    learning_path = {
      currentLessonId: agentContext.currentLesson.lessonId,
      currentLessonTitle: agentContext.currentLesson.title,
      sectionTitles: agentContext.currentLesson.sectionTitles || [],
      moduleId: agentContext.currentLesson.moduleId,
      nodeId: agentContext.currentLesson.nodeId,
      depth: sessionContext?.depth ?? null,
      preferredDepth: agentContext?.preferredDepth ?? learnerSnapshot?.preferredDepth ?? null,
    };
  }

  let course = isCourse ? coursePayload : null;
  if (isCourse && coursePayload) {
    course = {
      ...coursePayload,
      currentLessonSlug: sessionContext?.lessonSlug || coursePayload.currentLessonSlug,
    };
  }

  return { context: contextLabel, course, learning_path, agent_state: agentState };
}

/**
 * Stream tokens from Python `/chat/stream` (true LLM streaming).
 * @param {object} body
 * @param {{ onToken?: (chunk: string) => void }} handlers
 * @returns {Promise<{ message?: { role: string, content: string }, tool_calls?: unknown[], error?: string, rag_ms?: number }>}
 */
async function callPythonChatStream(body, handlers = {}) {
  if (!AI_SERVICE_URL) {
    return { error: 'AI_SERVICE_URL not configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const res = await fetch(`${AI_SERVICE_URL}/chat/stream`, {
      method: 'POST',
      headers: aiServiceHeaders({ Accept: 'text/event-stream' }),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err =
        typeof data.error === 'string' ? data.error : data.detail || 'AI service error';
      return { error: err };
    }

    const reader = res.body?.getReader();
    if (!reader) return { error: 'AI stream body missing' };

    const dec = new TextDecoder();
    let buf = '';
    let donePayload = null;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split('\n\n');
      buf = parts.pop() || '';
      for (const block of parts) {
        const lines = block.split('\n');
        let event = 'message';
        let dataLine = '';
        for (const line of lines) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          if (line.startsWith('data:')) dataLine = line.slice(5).trim();
        }
        if (!dataLine) continue;
        let data;
        try {
          data = JSON.parse(dataLine);
        } catch {
          continue;
        }
        if (event === 'token' && typeof data.content === 'string' && data.content) {
          handlers.onToken?.(data.content);
        } else if (event === 'done') {
          donePayload = data;
        } else if (event === 'error') {
          return {
            error: typeof data.error === 'string' ? data.error : 'AI stream error',
          };
        }
      }
    }

    if (!donePayload?.message) {
      return { error: 'AI stream ended without response' };
    }

    return {
      message: donePayload.message,
      tool_calls: Array.isArray(donePayload.tool_calls) ? donePayload.tool_calls : [],
      rag_ms: donePayload.rag_ms,
      llm_provider: donePayload.llm_provider,
      usage: donePayload.usage || null,
    };
  } catch (e) {
    const msg = e?.name === 'AbortError' ? 'AI request timeout' : e?.message || 'AI unavailable';
    return { error: msg };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {object} body
 * @returns {Promise<{ message?: { role: string, content: string }, tool_calls?: unknown[], error?: string, rag_ms?: number }>}
 */
async function callAiChat(body) {
  if (preferDirect()) return directGatewayChat(body);
  const res = await callPythonChat(body);
  if (res.error && isDirectGatewayAvailable()) {
    markPythonDown(res.error);
    return directGatewayChat(body);
  }
  return res;
}

/**
 * @param {object} body
 * @param {{ onToken?: (chunk: string) => void }} handlers
 */
async function callAiChatStream(body, handlers = {}) {
  if (preferDirect()) return directGatewayChat(body, handlers);
  let emitted = false;
  const res = await callPythonChatStream(body, {
    ...handlers,
    onToken: (chunk) => {
      emitted = true;
      handlers.onToken?.(chunk);
    },
  });
  // Chỉ chuyển đường khi người học chưa thấy chữ nào — tránh câu trả lời bị lặp.
  if (res.error && !emitted && isDirectGatewayAvailable()) {
    markPythonDown(res.error);
    return directGatewayChat(body, handlers);
  }
  return res;
}

module.exports = {
  callAiChat,
  callAiChatStream,
  mapContextForAi,
  RAG_TIMEOUT_MS,
  AI_SERVICE_URL,
};
