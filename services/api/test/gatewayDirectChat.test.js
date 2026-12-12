const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  buildDirectSystemPrompt,
  toGatewayMessages,
} = require('../features/agent/services/gatewayDirectChat');

test('direct gateway prompt carries screen context and cited RAG', () => {
  const body = {
    context: 'learning_path',
    learning_path: { currentLessonTitle: 'Mùa trên Trái Đất', depth: 'beginner', sectionTitles: ['Trục nghiêng'] },
    agent_state: { rag_context: '[1] Trục Trái Đất nghiêng 23,4°.', route_label: 'Lộ trình' },
    messages: [],
  };
  const sys = buildDirectSystemPrompt(body);
  assert.match(sys, /Mùa trên Trái Đất/);
  assert.match(sys, /TÀI LIỆU THAM KHẢO/);
  assert.match(sys, /\[1\] Trục Trái Đất/);
  assert.match(sys, /KHÔNG có công cụ/);
});

test('direct gateway keeps only text user/assistant turns', () => {
  const msgs = toGatewayMessages({
    context: 'general',
    messages: [
      { role: 'user', content: 'Sao Hỏa màu gì?' },
      { role: 'assistant', content: '', tool_calls: [{ id: 'x' }] },
      { role: 'tool', content: '{"ok":true}', tool_call_id: 'x' },
      { role: 'assistant', content: 'Màu đỏ do oxit sắt.' },
      { role: 'user', content: [{ type: 'text', text: 'Vì sao?' }] },
    ],
  });
  assert.equal(msgs[0].role, 'system');
  assert.deepEqual(
    msgs.slice(1).map((m) => [m.role, m.content]),
    [
      ['user', 'Sao Hỏa màu gì?'],
      ['assistant', 'Màu đỏ do oxit sắt.'],
      ['user', 'Vì sao?'],
    ],
  );
});
