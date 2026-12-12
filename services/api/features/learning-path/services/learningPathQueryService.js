/**
 * API đọc công khai của lộ trình học.
 *
 * Onboarding, trợ giảng và Explore đều cần chương trình học và tiến độ, nhưng
 * không feature nào được chạm vào `LearningPath`/`UserProgress` — mọi truy vấn
 * xuyên feature đi qua đây để hình dạng dữ liệu chỉ đổi ở một chỗ.
 */
const {
  learningPathRepository,
  userProgressRepository,
} = require('../repositories/learningPathRepository');
const { collectLpLessons } = require('../lib/collectLpLessons');

const LESSON_INDEX_TTL_MS = 60_000;
let lessonIndexCache = null; // { at, index }

/** Không ném lỗi khi thiếu dữ liệu: bên gọi luôn có đường lui riêng. */
async function getMainCurriculum() {
  const doc = await learningPathRepository.findMain();
  return {
    modules: doc?.modules || [],
    concepts: doc?.concepts || [],
    published: Boolean(doc?.published),
  };
}

async function getMainModules() {
  const { modules } = await getMainCurriculum();
  return modules;
}

/**
 * Chỉ mục bài học để thưởng gem: server tự tra mã bài, module, node và độ sâu
 * thay vì tin dữ liệu client gửi lên. Kèm danh sách bài gắn với từng thực thể 3D
 * (theo `sceneContext`) để mở nội dung Khám phá bằng việc học.
 * @returns {Promise<{ lessons: Map<string, { moduleId: string, nodeId: string, depth: string|null }>, lessonIdsByEntity: Map<string, string[]> }>}
 */
async function getLessonRewardIndex() {
  if (lessonIndexCache && Date.now() - lessonIndexCache.at < LESSON_INDEX_TTL_MS) {
    return lessonIndexCache.index;
  }
  const doc = await learningPathRepository.findMain();
  const lessons = new Map();
  const lessonIdsByEntity = new Map();
  for (const { mod, node, lesson, depth } of collectLpLessons(doc)) {
    const id = String(lesson.id).trim();
    lessons.set(id, { moduleId: String(mod.id || ''), nodeId: String(node.id || ''), depth: depth || null });
    const ctx = lesson.sceneContext || {};
    const entityIds = [ctx.primaryEntityId, ...(Array.isArray(ctx.entityIds) ? ctx.entityIds : [])]
      .map((e) => String(e || '').trim())
      .filter(Boolean);
    for (const entityId of new Set(entityIds)) {
      if (!lessonIdsByEntity.has(entityId)) lessonIdsByEntity.set(entityId, []);
      lessonIdsByEntity.get(entityId).push(id);
    }
  }
  const index = { lessons, lessonIdsByEntity };
  // Lộ trình trống (lỗi DB) thì không giữ cache, lần sau đọc lại.
  if (lessons.size) lessonIndexCache = { at: Date.now(), index };
  return index;
}

/** Tiến độ thô của một người học (bài đã xong, mốc, quiz) hoặc `null`. */
function getLearnerProgress(userId) {
  if (!userId) return Promise.resolve(null);
  return userProgressRepository.findForUser(String(userId));
}

/**
 * Đồng bộ mastery từ learning-state engine — đánh dấu bài hoàn thành + mastered.
 */
async function markLessonCompletedAndMastered(userId, lessonId) {
  if (!userId || !lessonId) return null;
  const uid = String(userId);
  const lid = String(lessonId).trim();
  const doc = await userProgressRepository.findForUser(uid);
  const mastered = new Set((doc?.learningPathMasteredLessonIds || []).map(String));
  const completed = new Set((doc?.learningPathCompletedLessonIds || []).map(String));
  mastered.add(lid);
  completed.add(lid);
  return userProgressRepository.saveForUser(uid, {
    learningPathMasteredLessonIds: [...mastered],
    learningPathCompletedLessonIds: [...completed],
    learningPathLastLessonId: lid,
  });
}

module.exports = {
  getMainCurriculum,
  getMainModules,
  getLessonRewardIndex,
  getLearnerProgress,
  markLessonCompletedAndMastered,
};
