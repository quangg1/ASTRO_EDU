const {
  findLessonOpenReceivedAt,
} = require('../../learning-path/services/learningPathEventQueryService');
const {
  getLearnerProgress,
  getLessonRewardIndex,
} = require('../../learning-path/services/learningPathQueryService');
const { getRecentQuestionIds } = require('../../learning-path/services/exploreQuizProgressService');
const { getRewardableEntityIdSet } = require('../../content3d/services/showcaseContentService');
const { calendarDayKeyVi, startOfCalendarDayVi } = require('../../../shared/calendarDayKey');
const { getLearnerTierByEarned } = require('../constants/learnerTiers');
const UserReward = require('../models/UserReward');
const GemTransaction = require('../models/GemTransaction');
const Achievement = require('../models/Achievement');
const UserAchievement = require('../models/UserAchievement');
const {
  DWELL_SEC_MIN,
  DWELL_MAX_WINDOW_MS,
  DH_BEAT_DWELL_SEC_MIN,
  DH_MAX_BEAT_REWARDS_PER_SESSION,
  DH_EARN_REASONS,
  DAILY_ACTIVITY_EARN_CAP,
  DAILY_CAPPED_REASONS,
  DAILY_COUNT_CAP,
  GEM_EARN,
  depthGemsMap,
} = require('../constants/gemEarn');
const { getCachedSeasonalMultiplier, getWeeklyDeepHistoryCap, scaleEarn } = require('./gemRuntimeConfigService');
const { handleLearnerTierProgression } = require('./learnerTierService');

const DEPTH_GEMS = depthGemsMap();
const DEPTH_LABEL_VI = { beginner: 'Cơ bản', explorer: 'Cơ chế', researcher: 'Chuyên sâu' };

const CAPPED_REASON_SET = new Set(DAILY_CAPPED_REASONS);

function utcDayBounds(d) {
  const x = d instanceof Date ? d : new Date(d);
  const y = x.getUTCFullYear();
  const m = x.getUTCMonth();
  const day = x.getUTCDate();
  const start = new Date(Date.UTC(y, m, day, 0, 0, 0, 0));
  const end = new Date(Date.UTC(y, m, day + 1, 0, 0, 0, 0));
  return { start, end, key: `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

/** Ngày theo giờ Việt Nam — giới hạn theo ngày và chuỗi ngày đều tính theo đây. */
function vnDayBounds(now = new Date()) {
  const start = startOfCalendarDayVi(now);
  return { start, end: new Date(start.getTime() + 86400_000), key: calendarDayKeyVi(now) };
}

/** Gem từ hoạt động học/khám phá đã nhận hôm nay (giờ VN) — để áp trần ngày. */
async function cappedGemsEarnedToday(userId) {
  const agg = await GemTransaction.aggregate([
    {
      $match: {
        userId,
        reason: { $in: [...DAILY_CAPPED_REASONS] },
        createdAt: { $gte: vnDayBounds().start },
        delta: { $gt: 0 },
      },
    },
    { $group: { _id: null, total: { $sum: '$delta' } } },
  ]);
  return Number(agg[0]?.total) || 0;
}

function countReasonToday(userId, reason) {
  return GemTransaction.countDocuments({ userId, reason, createdAt: { $gte: vnDayBounds().start } });
}

async function applyGemEarn(userId, requested, txBase) {
  let amount = Math.round(Number(requested) || 0);
  if (amount <= 0) return null;
  // Trần ngày: chạm trần thì chỉ cộng phần còn lại, hết thì thôi.
  if (CAPPED_REASON_SET.has(txBase?.reason)) {
    const remaining = DAILY_ACTIVITY_EARN_CAP - (await cappedGemsEarnedToday(userId));
    amount = Math.min(amount, remaining);
    if (amount <= 0) return null;
  }
  const prev = await UserReward.findOne({ userId }).lean();
  const prevTotal = prev?.totalGemsEarned ?? 0;
  const updated = await UserReward.findOneAndUpdate(
    { userId },
    {
      $inc: { gemBalance: amount, totalGemsEarned: amount },
      $setOnInsert: {
        userId,
        streakShields: 0,
        lastStreakDay: '',
        streakDays: 0,
        level: 1,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  const nextTotal = updated.totalGemsEarned ?? 0;
  // "Lên cấp" giờ chỉ có một nghĩa: lên hạng người học.
  const levelUp = getLearnerTierByEarned(nextTotal).id !== getLearnerTierByEarned(prevTotal).id;
  void handleLearnerTierProgression(userId, prevTotal, nextTotal).catch((err) => {
    console.error('[rewards] learner tier progression failed:', err?.message || err);
  });
  await GemTransaction.create({
    ...txBase,
    userId,
    delta: amount,
    balanceAfter: updated.gemBalance,
  });
  return { updated, levelUp, amount };
}

async function updateStreak(userId, rewardDoc) {
  const { key } = vnDayBounds();
  const last = String(rewardDoc?.lastStreakDay || '');
  if (last === key) {
    return { streakDays: rewardDoc.streakDays ?? 0, bumped: false };
  }
  const yKey = calendarDayKeyVi(new Date(Date.now() - 86400_000));
  let nextStreak = 1;
  if (last === yKey) nextStreak = (rewardDoc.streakDays ?? 0) + 1;
  await UserReward.updateOne({ userId }, { $set: { lastStreakDay: key, streakDays: nextStreak } });
  return { streakDays: nextStreak, bumped: true };
}

async function countCriteria(userId, type) {
  if (type === 'depth_researcher_count') {
    return GemTransaction.countDocuments({ userId, reason: 'depth_complete', depth: 'researcher' });
  }
  if (type === 'scene_discovery_count') {
    return GemTransaction.countDocuments({ userId, reason: 'scene_entity_discovered' });
  }
  if (type === 'lesson_complete_dwell_count') {
    return GemTransaction.countDocuments({ userId, reason: 'lp_complete_dwell' });
  }
  if (type === 'total_gems') {
    const u = await UserReward.findOne({ userId }).select('totalGemsEarned').lean();
    return u?.totalGemsEarned ?? 0;
  }
  if (type === 'streak_days') {
    const u = await UserReward.findOne({ userId }).select('streakDays').lean();
    return u?.streakDays ?? 0;
  }
  return 0;
}

async function checkAchievements(userId) {
  const existing = await UserAchievement.find({ userId }).select('achievementSlug').lean();
  const have = new Set(existing.map((x) => x.achievementSlug));
  const catalog = await Achievement.find({}).lean();
  const unlocked = [];
  for (const a of catalog) {
    if (have.has(a.slug)) continue;
    const ct = a.criteriaType || '';
    if (!ct) continue;
    const val = await countCriteria(userId, ct);
    if (val >= (a.criteriaThreshold || 0)) {
      await UserAchievement.create({ userId, achievementSlug: a.slug });
      unlocked.push({ slug: a.slug, titleVi: a.titleVi, descriptionVi: a.descriptionVi || '' });
      have.add(a.slug);
    }
  }
  return unlocked;
}

/** Mỗi bài chỉ thưởng mỗi loại một lần — bỏ tick rồi tick lại không sinh thêm gem. */
async function lessonRewarded(userId, lessonId, reason) {
  return Boolean(await GemTransaction.exists({ userId, lessonId, reason }));
}

async function isRewardableEntity(entityId) {
  if (!entityId || entityId.length > 120) return false;
  const known = await getRewardableEntityIdSet();
  return known.has(entityId);
}

async function sceneDiscoveryRewarded(userId, entityId) {
  const c = await GemTransaction.countDocuments({
    userId,
    entityId,
    reason: 'scene_entity_discovered',
  });
  return c > 0;
}

async function contextualQuizPassedRewardedToday(userId, entityId) {
  const since = startOfCalendarDayVi();
  const c = await GemTransaction.countDocuments({
    userId,
    entityId,
    reason: 'scene_contextual_quiz_passed',
    createdAt: { $gte: since },
  });
  return c > 0;
}

async function deepHistoryGemsEarnedThisWeek(userId) {
  const since = new Date(Date.now() - 7 * 86400_000);
  const agg = await GemTransaction.aggregate([
    {
      $match: {
        userId,
        reason: { $in: [...DH_EARN_REASONS] },
        createdAt: { $gte: since },
        delta: { $gt: 0 },
      },
    },
    { $group: { _id: null, total: { $sum: '$delta' } } },
  ]);
  return Number(agg[0]?.total) || 0;
}

async function deepHistoryBeatRewardsInSession(userId, sessionId) {
  if (!sessionId) return DH_MAX_BEAT_REWARDS_PER_SESSION;
  return GemTransaction.countDocuments({
    userId,
    sessionId,
    reason: 'dh_beat_dwell',
  });
}

async function deepHistoryBeatRewarded(userId, entityId, beatId) {
  return GemTransaction.exists({
    userId,
    entityId,
    reason: 'dh_beat_dwell',
    'metadata.beatId': beatId,
  });
}

async function deepHistorySiteRewarded(userId, entityId, siteId) {
  return GemTransaction.exists({
    userId,
    entityId,
    reason: 'dh_site_opened',
    'metadata.siteId': siteId,
  });
}

async function finishSegment(userId, agg, label) {
  if (!agg) return null;
  const urAfter = await UserReward.findOne({ userId }).lean();
  const streakResult = await updateStreak(userId, urAfter);
  const newAchievements = await checkAchievements(userId);
  return {
    gemsEarned: agg.amount,
    newBalance: urAfter?.gemBalance ?? agg.updated.gemBalance,
    levelUp: Boolean(agg.levelUp),
    newAchievements,
    streakResult,
    label,
  };
}

/**
 * Quiz ghi nhớ do server chấm (không phải sự kiện client) — nguồn duy nhất của
 * thưởng recall. Lần đầu đạt: thưởng đầy đủ; ôn lại đạt: tối đa một lần/bài/ngày.
 * @param {string} userId
 * @param {{ lessonId: string, passed: boolean, gated: boolean }} result
 */
async function processRecallQuizGraded(userId, { lessonId, passed, gated }) {
  if (!userId || !lessonId || !passed || !gated) return null;
  const lid = String(lessonId).trim();
  const seasonalMult = await getCachedSeasonalMultiplier();
  const { lessons } = await getLessonRewardIndex();
  const meta = lessons.get(lid);
  if (!meta) return null;

  let reason = 'recall_quiz_first';
  if (await lessonRewarded(userId, lid, 'recall_quiz_first')) {
    reason = 'recall_quiz_retry';
    const retriedToday = await GemTransaction.exists({
      userId,
      lessonId: lid,
      reason,
      createdAt: { $gte: vnDayBounds().start },
    });
    if (retriedToday) return null;
  }
  const agg = await applyGemEarn(userId, scaleEarn(GEM_EARN[reason], seasonalMult), {
    reason,
    lessonId: lid,
    nodeId: meta.nodeId || null,
    depth: meta.depth,
    metadata: { seasonalMultiplier: seasonalMult },
  });
  return finishSegment(
    userId,
    agg,
    reason === 'recall_quiz_first' ? 'Quiz ghi nhớ — lần đầu đạt' : 'Quiz ghi nhớ — ôn lại đạt',
  );
}

/**
 * @returns {Promise<null|{ gemsEarned: number, newBalance: number, levelUp: boolean, newAchievements: any[], streakResult: any, label: string }>}
 */
async function processLearningPathRewardEvent(userId, ev) {
  if (!userId || !ev) return null;

  const seasonalMult = await getCachedSeasonalMultiplier();

  if (ev.eventName === 'lp_lesson_completed_toggled' && ev.completed === true && ev.lessonId) {
    const lessonId = String(ev.lessonId).trim();
    const sessionId = String(ev.sessionId || '');
    // Mã bài và độ sâu lấy từ giáo trình trên server, không lấy từ client.
    const { lessons } = await getLessonRewardIndex();
    const meta = lessons.get(lessonId);
    if (!meta) return null;
    const depth = meta.depth && DEPTH_GEMS[meta.depth] != null ? meta.depth : null;

    // Thời gian đọc đo bằng giờ server nhận hai sự kiện (client gửi theo lô ~12 s).
    const receivedAt = ev.receivedAt instanceof Date ? ev.receivedAt : new Date();
    const openedAt = await findLessonOpenReceivedAt(userId, lessonId, sessionId, receivedAt);
    const dwellMs = openedAt ? receivedAt.getTime() - new Date(openedAt).getTime() : 0;
    if (dwellMs < DWELL_SEC_MIN * 1000 || dwellMs > DWELL_MAX_WINDOW_MS) return null;
    const dwellSec = Math.round(dwellMs / 1000);

    const segments = [];
    const txBase = { lessonId, nodeId: meta.nodeId || null, depth, sessionId: sessionId || null };

    if (!(await lessonRewarded(userId, lessonId, 'lp_complete_dwell'))) {
      const agg = await applyGemEarn(userId, scaleEarn(GEM_EARN.lp_complete_dwell, seasonalMult), {
        ...txBase,
        reason: 'lp_complete_dwell',
        metadata: { dwellSec, seasonalMultiplier: seasonalMult },
      });
      if (agg) segments.push({ agg, label: 'Hoàn thành bài' });
    }
    if (depth && !(await lessonRewarded(userId, lessonId, 'depth_complete'))) {
      const agg = await applyGemEarn(userId, scaleEarn(DEPTH_GEMS[depth], seasonalMult), {
        ...txBase,
        reason: 'depth_complete',
        metadata: { seasonalMultiplier: seasonalMult },
      });
      if (agg) segments.push({ agg, label: `Độ sâu ${DEPTH_LABEL_VI[depth] || depth}` });
    }
    if (!segments.length) return null;

    const last = segments[segments.length - 1].agg;
    const result = await finishSegment(userId, last, segments.map((x) => x.label).join(' · '));
    return {
      ...result,
      gemsEarned: segments.reduce((sum, x) => sum + x.agg.amount, 0),
      levelUp: segments.some((x) => x.agg.levelUp),
    };
  }

  // Thưởng quiz ghi nhớ đi qua processRecallQuizGraded (server chấm), không qua sự kiện client.
  if (ev.eventName === 'lp_lesson_mastered') return null;

  if (ev.eventName === 'scene_entity_discovered') {
    const meta = ev.metadata && typeof ev.metadata === 'object' ? ev.metadata : {};
    const entityId = String(meta.entityId || '').trim();
    if (!(await isRewardableEntity(entityId))) return null;

    const up = await getLearnerProgress(userId);
    const completed = up?.learningPathCompletedLessonIds || [];
    if (!Array.isArray(completed) || completed.length < 1) return null;

    const rewarded = await sceneDiscoveryRewarded(userId, entityId);
    if (rewarded) return null;
    if ((await countReasonToday(userId, 'scene_entity_discovered')) >= DAILY_COUNT_CAP.scene_entity_discovered) {
      return null;
    }

    const amt = scaleEarn(GEM_EARN.scene_entity_discovered, seasonalMult);
    const agg = await applyGemEarn(userId, amt, {
      reason: 'scene_entity_discovered',
      entityId,
      sessionId: ev.sessionId || null,
      metadata: { rarity: meta.rarity || null, seasonalMultiplier: seasonalMult },
    });
    return finishSegment(userId, agg, 'Khám phá 3D');
  }

  if (ev.eventName === 'scene_contextual_quiz_passed') {
    const meta = ev.metadata && typeof ev.metadata === 'object' ? ev.metadata : {};
    const entityId = String(meta.entityId || '').trim();
    const correctCount = Number(meta.correctCount ?? 0);
    const totalCount = Number(meta.totalCount ?? 0);
    if (totalCount < 1 || correctCount < totalCount) return null;
    if (!(await isRewardableEntity(entityId))) return null;
    // Chỉ thưởng khi hôm nay server thực sự đã phát bộ câu hỏi cho thiên thể này.
    const delivered = await getRecentQuestionIds(userId, entityId);
    if (!delivered.length) return null;
    if (
      (await countReasonToday(userId, 'scene_contextual_quiz_passed')) >=
      DAILY_COUNT_CAP.scene_contextual_quiz_passed
    ) {
      return null;
    }

    const up = await getLearnerProgress(userId);
    const completed = up?.learningPathCompletedLessonIds || [];
    if (!Array.isArray(completed) || completed.length < 1) return null;

    if (await contextualQuizPassedRewardedToday(userId, entityId)) return null;

    const amt = scaleEarn(GEM_EARN.scene_contextual_quiz_passed, seasonalMult);
    const agg = await applyGemEarn(userId, amt, {
      reason: 'scene_contextual_quiz_passed',
      entityId,
      sessionId: ev.sessionId || null,
      metadata: { correctCount, totalCount, seasonalMultiplier: seasonalMult },
    });
    return finishSegment(userId, agg, 'Quiz ngữ cảnh Explore');
  }

  if (ev.eventName === 'deep_history_beat_dwell') {
    const meta = ev.metadata && typeof ev.metadata === 'object' ? ev.metadata : {};
    const entityId = String(meta.entityId || '').trim();
    const beatId = Number(meta.beatId);
    const dwellSec = Number(meta.dwellSec ?? ev.durationSec ?? 0);
    const sessionId = String(ev.sessionId || '');
    if (!entityId || entityId.length > 120 || !Number.isInteger(beatId) || beatId < 0 || beatId > 500) return null;
    if (dwellSec < DH_BEAT_DWELL_SEC_MIN) return null;

    const beatSessionCount = await deepHistoryBeatRewardsInSession(userId, sessionId);
    if (beatSessionCount >= DH_MAX_BEAT_REWARDS_PER_SESSION) return null;
    if (await deepHistoryBeatRewarded(userId, entityId, beatId)) return null;

    const weeklyCap = await getWeeklyDeepHistoryCap();
    const earnedWeek = await deepHistoryGemsEarnedThisWeek(userId);
    const amt = scaleEarn(GEM_EARN.dh_beat_dwell, seasonalMult);
    if (amt <= 0 || earnedWeek + amt > weeklyCap) return null;

    const agg = await applyGemEarn(userId, amt, {
      reason: 'dh_beat_dwell',
      entityId,
      sessionId: sessionId || null,
      metadata: { beatId, dwellSec, seasonalMultiplier: seasonalMult },
    });
    return finishSegment(userId, agg, 'Deep History — xem giai đoạn');
  }

  if (ev.eventName === 'deep_history_site_opened') {
    const meta = ev.metadata && typeof ev.metadata === 'object' ? ev.metadata : {};
    const entityId = String(meta.entityId || '').trim();
    const siteId = String(meta.siteId || '').trim();
    const sessionId = String(ev.sessionId || '');
    if (!entityId || !siteId || entityId.length > 120 || siteId.length > 120) return null;
    if (await deepHistorySiteRewarded(userId, entityId, siteId)) return null;

    const weeklyCap = await getWeeklyDeepHistoryCap();
    const earnedWeek = await deepHistoryGemsEarnedThisWeek(userId);
    const amt = scaleEarn(GEM_EARN.dh_site_opened, seasonalMult);
    if (amt <= 0 || earnedWeek + amt > weeklyCap) return null;

    const agg = await applyGemEarn(userId, amt, {
      reason: 'dh_site_opened',
      entityId,
      sessionId: sessionId || null,
      metadata: { siteId, seasonalMultiplier: seasonalMult },
    });
    return finishSegment(userId, agg, 'Deep History — mở điểm');
  }

  return null;
}

/**
 * Gộp nhiều segment từ một batch (toast tổng + cờ level/achievement).
 */
function mergeRewardSegments(segments) {
  const gemsEarned = segments.reduce((s, x) => s + (x.gemsEarned || 0), 0);
  const levelUp = segments.some((x) => x.levelUp);
  const newAchievements = [];
  const seen = new Set();
  for (const x of segments) {
    for (const a of x.newAchievements || []) {
      if (!seen.has(a.slug)) {
        seen.add(a.slug);
        newAchievements.push(a);
      }
    }
  }
  const lastBalance = segments.length ? segments[segments.length - 1].newBalance : null;
  const labels = segments.map((x) => x.label).filter(Boolean);
  return {
    gemsEarned,
    newBalance: lastBalance,
    levelUp,
    newAchievements,
    streakResult: segments[segments.length - 1]?.streakResult ?? null,
    labels,
    segments,
  };
}

module.exports = {
  utcDayBounds,
  vnDayBounds,
  applyGemEarn,
  processLearningPathRewardEvent,
  processRecallQuizGraded,
  mergeRewardSegments,
};
