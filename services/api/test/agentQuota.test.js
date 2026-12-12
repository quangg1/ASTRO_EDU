const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  AgentQuotaMeter,
  QUOTA_COST,
  incrUnits,
  GUEST_DEMO_BUDGET,
} = require('../features/agent/services/agentQuota');

test('meter charges multiple units per turn', async () => {
  const id = `test-${Date.now()}-${Math.random()}`;
  const max = 10;
  const meter = new AgentQuotaMeter({ kind: 'hour', id, max, ttlSec: 3600 });

  await meter.consume(QUOTA_COST.user_message, 'user_message');
  await meter.consume(QUOTA_COST.rag_search, 'rag_search');
  await meter.consume(QUOTA_COST.llm_call, 'llm_call');
  await meter.consume(QUOTA_COST.llm_call, 'llm_call');

  assert.equal(meter.getTurnConsumed(), 5);
  assert.equal(meter.getRemaining(), 5);
});

test('incrUnits rejects when over budget', async () => {
  const id = `over-${Date.now()}`;
  const max = 3;
  await incrUnits('hour', id, 2, max, 3600);
  await assert.rejects(() => incrUnits('hour', id, 2, max, 3600), (e) => e.code === 'AGENT_QUOTA_EXCEEDED');
});

test('guest budget matches constant', () => {
  assert.equal(GUEST_DEMO_BUDGET, 6);
});

test('logged-in learners get 10 questions per day, refund on fallback, teachers exempt', async () => {
  const {
    initAgentQuotaForMessage,
    DAILY_QUESTION_LIMIT,
  } = require('../features/agent/services/agentQuota');
  assert.equal(DAILY_QUESTION_LIMIT, 10);
  const userId = `daily-${Date.now()}-${Math.random()}`;
  let last;
  for (let i = 0; i < 10; i += 1) {
    last = await initAgentQuotaForMessage('lp_free', userId, null);
  }
  assert.equal(last.getDailyQuestionsRemaining(), 0);
  await assert.rejects(
    () => initAgentQuotaForMessage('lp_free', userId, null),
    (e) => e.code === 'AGENT_DAILY_LIMIT' && e.status === 429 && /10 câu hỏi/.test(e.message),
  );
  // Lượt cuối không có câu trả lời thật → hoàn lại, hỏi được thêm một câu.
  await last.refundDailyQuestion();
  const again = await initAgentQuotaForMessage('lp_free', userId, null);
  assert.equal(again.getDailyQuestionsRemaining(), 0);

  const teacher = await initAgentQuotaForMessage('teacher', `t-${userId}`, null);
  assert.equal(teacher.getDailyQuestionsRemaining(), null);
});
