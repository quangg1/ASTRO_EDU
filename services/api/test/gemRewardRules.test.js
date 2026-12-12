/**
 * Luật thưởng gem: server tự tra bài/thiên thể, đo thời gian đọc bằng giờ server,
 * mỗi bài thưởng một lần và có trần ngày. Chạy hoàn toàn trong bộ nhớ (không DB).
 */
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const feat = (p) => path.join(__dirname, '../features', p);

/* ------------------------------------------------------------ stubs */
const lessonIndex = {
  lessons: new Map([
    ['lesson-a', { moduleId: 'm1', nodeId: 'n1', depth: 'beginner' }],
    ['lesson-b', { moduleId: 'm1', nodeId: 'n1', depth: 'researcher' }],
  ]),
  lessonIdsByEntity: new Map([['mars', ['lesson-a']]]),
};
let openedAt = null;
let deliveredQuestions = [];

function stubModule(relPath, exports) {
  const file = require.resolve(feat(relPath));
  require.cache[file] = { id: file, filename: file, loaded: true, exports };
}

stubModule('learning-path/services/learningPathQueryService.js', {
  getLessonRewardIndex: async () => lessonIndex,
  getLearnerProgress: async () => ({ learningPathCompletedLessonIds: ['lesson-a'] }),
});
stubModule('learning-path/services/learningPathEventQueryService.js', {
  findLessonOpenReceivedAt: async () => openedAt,
});
stubModule('learning-path/services/exploreQuizProgressService.js', {
  getRecentQuestionIds: async () => deliveredQuestions,
});
stubModule('content3d/services/showcaseContentService.js', {
  getRewardableEntityIdSet: async () => new Set(['mars', 'constellation-western-orion']),
});
stubModule('rewards/services/gemRuntimeConfigService.js', {
  getCachedSeasonalMultiplier: async () => 1,
  getWeeklyDeepHistoryCap: async () => 100,
  scaleEarn: (n) => n,
});
stubModule('rewards/services/learnerTierService.js', {
  handleLearnerTierProgression: async () => {},
});

/* ------------------------------------------------------------ in-memory ledger */
const GemTransaction = require(feat('rewards/models/GemTransaction'));
const UserReward = require(feat('rewards/models/UserReward'));
const Achievement = require(feat('rewards/models/Achievement'));
const UserAchievement = require(feat('rewards/models/UserAchievement'));

let txs = [];
let wallet = null;

function get(obj, key) {
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function matches(row, query) {
  return Object.entries(query).every(([key, cond]) => {
    const value = get(row, key);
    if (cond && typeof cond === 'object' && !(cond instanceof Date)) {
      if ('$in' in cond && !cond.$in.includes(value)) return false;
      if ('$gte' in cond && !(value >= cond.$gte)) return false;
      if ('$gt' in cond && !(value > cond.$gt)) return false;
      return true;
    }
    return value === cond;
  });
}

GemTransaction.exists = async (q) => (txs.some((t) => matches(t, q)) ? { _id: 'x' } : null);
GemTransaction.countDocuments = async (q) => txs.filter((t) => matches(t, q)).length;
GemTransaction.aggregate = async (pipeline) => {
  const total = txs.filter((t) => matches(t, pipeline[0].$match)).reduce((s, t) => s + t.delta, 0);
  return total ? [{ total }] : [];
};
GemTransaction.create = async (doc) => {
  txs.push({ ...doc, createdAt: new Date() });
  return doc;
};
UserReward.findOne = () => ({ lean: async () => wallet, select: () => ({ lean: async () => wallet }) });
UserReward.findOneAndUpdate = (q, update) => ({
  lean: async () => {
    wallet = wallet || { userId: q.userId, gemBalance: 0, totalGemsEarned: 0, streakDays: 0, lastStreakDay: '' };
    wallet.gemBalance += update.$inc.gemBalance;
    wallet.totalGemsEarned += update.$inc.totalGemsEarned;
    return { ...wallet };
  },
});
UserReward.updateOne = async (q, update) => {
  Object.assign(wallet, update.$set || {});
};
Achievement.find = () => ({ lean: async () => [] });
UserAchievement.find = () => ({ select: () => ({ lean: async () => [] }) });

const {
  processLearningPathRewardEvent,
  processRecallQuizGraded,
} = require(feat('rewards/services/rewardEngine'));
const { DAILY_ACTIVITY_EARN_CAP } = require(feat('rewards/constants/gemEarn'));
const { LEARNER_TIERS } = require(feat('rewards/constants/learnerTiers'));
const { normalizeLearningPathEvent } = require(feat('learning-path/lib/normalizeLearningPathEvent'));

const USER = 'user-1';
const completed = (lessonId, extra = {}) => ({
  eventName: 'lp_lesson_completed_toggled',
  completed: true,
  lessonId,
  sessionId: 's1',
  receivedAt: new Date(),
  ...extra,
});

beforeEach(() => {
  txs = [];
  wallet = null;
  openedAt = new Date(Date.now() - 90_000);
  deliveredQuestions = [];
});

describe('gem reward rules', () => {
  it('ignores lesson ids that are not in the curriculum', async () => {
    assert.equal(await processLearningPathRewardEvent(USER, completed('made-up-lesson', { depth: 'researcher' })), null);
    assert.equal(txs.length, 0);
  });

  it('takes depth from the curriculum, not from the client', async () => {
    const res = await processLearningPathRewardEvent(USER, completed('lesson-a', { depth: 'researcher' }));
    assert.equal(res.gemsEarned, 5 + 8); // đọc đủ giờ + độ sâu Cơ bản
  });

  it('needs at least 60 s between open and complete by server time', async () => {
    openedAt = new Date(Date.now() - 20_000);
    assert.equal(await processLearningPathRewardEvent(USER, completed('lesson-a')), null);
    openedAt = null;
    assert.equal(await processLearningPathRewardEvent(USER, completed('lesson-a')), null);
  });

  it('rewards each lesson only once, even after untick and tick again', async () => {
    assert.ok(await processLearningPathRewardEvent(USER, completed('lesson-a')));
    assert.equal(await processLearningPathRewardEvent(USER, completed('lesson-a')), null);
  });

  it('clamps to the daily activity cap', async () => {
    txs.push({ userId: USER, reason: 'depth_complete', delta: DAILY_ACTIVITY_EARN_CAP - 4, createdAt: new Date() });
    const res = await processLearningPathRewardEvent(USER, completed('lesson-b'));
    assert.equal(res.gemsEarned, 4);
    assert.equal(await processLearningPathRewardEvent(USER, completed('lesson-a')), null);
  });

  it('gives nothing for client-sent mastered events', async () => {
    const ev = { eventName: 'lp_lesson_mastered', lessonId: 'lesson-a', sessionId: 's1', metadata: { firstRecallPass: true } };
    assert.equal(await processLearningPathRewardEvent(USER, ev), null);
  });

  it('rewards server-graded recall quiz: first pass once, retry once per day', async () => {
    const first = await processRecallQuizGraded(USER, { lessonId: 'lesson-a', passed: true, gated: true });
    assert.equal(first.gemsEarned, 8);
    const retry = await processRecallQuizGraded(USER, { lessonId: 'lesson-a', passed: true, gated: true });
    assert.equal(retry.gemsEarned, 3);
    assert.equal(await processRecallQuizGraded(USER, { lessonId: 'lesson-a', passed: true, gated: true }), null);
    assert.equal(await processRecallQuizGraded(USER, { lessonId: 'nope', passed: true, gated: true }), null);
    assert.equal(await processRecallQuizGraded(USER, { lessonId: 'lesson-b', passed: true, gated: false }), null);
  });

  it('only rewards discovery of real Explore entities', async () => {
    const disc = (entityId) => ({ eventName: 'scene_entity_discovered', sessionId: 's1', metadata: { entityId } });
    assert.equal(await processLearningPathRewardEvent(USER, disc('fake-planet-123')), null);
    assert.equal(await processLearningPathRewardEvent(USER, disc('star-hip-32349')), null);
    assert.equal((await processLearningPathRewardEvent(USER, disc('mars'))).gemsEarned, 5);
    assert.equal(await processLearningPathRewardEvent(USER, disc('mars')), null);
  });

  it('rewards an Explore quiz only after the server handed out questions today', async () => {
    const ev = {
      eventName: 'scene_contextual_quiz_passed',
      sessionId: 's1',
      metadata: { entityId: 'mars', correctCount: 3, totalCount: 3 },
    };
    assert.equal(await processLearningPathRewardEvent(USER, ev), null);
    deliveredQuestions = ['q1', 'q2', 'q3'];
    assert.equal((await processLearningPathRewardEvent(USER, ev)).gemsEarned, 3);
  });
});

describe('learner tiers and events', () => {
  it('uses Vietnamese tier names and grows free Explore content by tier', () => {
    assert.deepEqual(
      LEARNER_TIERS.map((t) => t.nameVi),
      ['Người quan sát', 'Hoa tiêu', 'Nhà thiên văn', 'Người tiên phong', 'Nhà du hành'],
    );
    assert.deepEqual(LEARNER_TIERS[2].freeShowcase, ['story']);
    assert.deepEqual(LEARNER_TIERS[3].freeShowcase, ['story', 'orbit']);
    for (const tier of LEARNER_TIERS) {
      for (const perk of tier.perks) {
        if (/khóa trả phí/.test(perk.labelVi)) assert.equal(perk.coursesOnly, true);
      }
    }
  });

  it('stamps server receive time on events regardless of client timestamp', () => {
    const before = Date.now();
    const ev = normalizeLearningPathEvent(
      { eventName: 'lp_lesson_opened', sessionId: 's1', timestamp: '2020-01-01T00:00:00Z' },
      USER,
    );
    assert.ok(ev.receivedAt.getTime() >= before);
    assert.equal(ev.timestamp.getUTCFullYear(), 2020);
  });
});
