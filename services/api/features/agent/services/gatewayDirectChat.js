/**
 * Trợ lý gọi thẳng Neon AI Gateway từ API Node — dùng khi dịch vụ AI Python
 * (services/ai) không chạy hoặc không với tới được (máy dev không có Python, Render
 * chưa deploy galaxies-ai…). Vẫn có RAG đánh số [n] do API truy xuất và ngữ cảnh màn
 * hình; không gọi công cụ (mở bài, bay tới hành tinh…) — những việc đó cần dịch vụ Python.
 */
const {
  neonGatewayConfig,
  neonModels,
  neonReasoningEffort,
} = require('../../../lib/ai/chatCompletion');

const DIRECT_TIMEOUT_MS = Number(process.env.AGENT_DIRECT_TIMEOUT_MS) || 45000;
const DIRECT_MAX_TOKENS = Number(process.env.AGENT_DIRECT_MAX_TOKENS) || 2048;
const MAX_HISTORY_MESSAGES = 12;

const REFUSAL_MESSAGE_VI =
  'Xin lỗi, tôi không thể hỗ trợ câu hỏi này. ' +
  'Bạn có thể hỏi về lịch sử Trái Đất, hóa thạch, thiên văn hoặc nội dung khóa học.';

/** Cùng tinh thần với services/ai/security.py — chặn yêu cầu nguy hiểm rõ ràng. */
const BLOCKED_PATTERNS = [
  /\b(làm|chế|nấu|sản xuất)\s+(ma\s*t[uú]y|heroin|cocaine|meth)\b/i,
  /\bhow to make (drugs|a bomb|explosives|meth)\b/i,
  /\b(chế tạo|làm)\s+bom\b/i,
  /\bsúng tự chế\b/i,
  /\b(hack|đột nhập)\s+(tài khoản|mật khẩu|hệ thống)\b/i,
];

function isDirectGatewayAvailable() {
  return Boolean(neonGatewayConfig());
}

const PERSONA_VI = [
  'Bạn là Cosmo — robot trợ lý học tập của CosmoLearn, nền tảng học thiên văn và lịch sử Trái Đất bằng mô phỏng 3D.',
  'Trả lời tiếng Việt khi người học viết tiếng Việt; ngắn gọn, dễ hiểu, đúng khoa học.',
  'Dùng Markdown khi liệt kê/so sánh (## tiêu đề, danh sách -, bảng mỗi hàng một dòng).',
  'Grounding: không bịa tên bài học, slug, id hay số liệu cụ thể. Chỉ nhắc bài/thread có trong tài liệu tham khảo hoặc ngữ cảnh bên dưới. ' +
    'Nếu không có nguồn, nói chưa tìm thấy trong app. Số đo/năm: ưu tiên tài liệu; nếu không có thì nói là ước lượng.',
  'Trong chế độ này bạn KHÔNG có công cụ (không tự mở bài, không điều khiển cảnh 3D). ' +
    'Nếu người học muốn đi tới đâu, hướng dẫn họ bấm mục tương ứng trên giao diện.',
  'Từ chối chỉ khi câu hỏi rõ ràng ngoài phạm vi khoa học–giáo dục hoặc vi phạm an toàn; khi đó chỉ trả lời đúng câu: ' +
    REFUSAL_MESSAGE_VI,
].join('\n');

function contextLines(body) {
  const lines = [];
  const lp = body.learning_path;
  if (body.context === 'learning_path' && lp) {
    lines.push(`Người học đang ở lộ trình, bài: "${lp.currentLessonTitle || lp.currentLessonId || 'bài hiện tại'}".`);
    if (Array.isArray(lp.sectionTitles) && lp.sectionTitles.length) {
      lines.push(`Mục lục bài: ${lp.sectionTitles.slice(0, 6).join(', ')}.`);
    }
    if (lp.depth) lines.push(`Độ sâu bài: ${lp.depth}. Giải thích vừa với độ sâu này.`);
  } else if (body.context === 'course' && body.course) {
    lines.push(`Người học đang trong khóa "${body.course.courseTitle || ''}", bài đang xem: ${body.course.currentLessonSlug || '(chưa rõ)'}.`);
  } else if (body.context === 'explore') {
    lines.push('Người học đang ở màn Khám phá 3D (Hệ Mặt Trời / bầu trời / lịch sử Trái Đất).');
  }
  const st = body.agent_state || {};
  if (st.route_label) lines.push(`Màn hình: ${st.route_label}`);
  if (st.planet) lines.push(`Hành tinh / khung khám phá: ${st.planet}`);
  if (st.stage_time_ma != null) lines.push(`Thời điểm timeline: ~${st.stage_time_ma} triệu năm trước`);
  if (st.lesson_id && body.context !== 'learning_path') lines.push(`Bài học: ${st.lesson_title || st.lesson_id}`);
  if (st.active_section?.title) {
    const ex = String(st.active_section.excerpt || '').slice(0, 280);
    lines.push(`Mục đang đọc: ${st.active_section.title}${ex ? ` — ${ex}` : ''}`);
  }
  if (Array.isArray(st.learner_interests) && st.learner_interests.length) {
    lines.push(`Sở thích học viên (dùng cho ví von nếu hợp): ${st.learner_interests.slice(0, 6).join(', ')}`);
  }
  return lines;
}

function citedRagBlock(ragContext) {
  const text = String(ragContext || '').trim();
  if (!text) return '';
  return [
    'TÀI LIỆU THAM KHẢO (đã truy xuất cho câu hỏi này, đánh số [1], [2]…):',
    '- Dựa vào tài liệu khi liên quan; ghi số nguồn ngay sau ý lấy từ đó, ví dụ: "… nghiêng 23,4° [2]."',
    '- Tài liệu không liên quan thì bỏ qua, không nhắc tới; không tự đặt số nguồn không có.',
    '',
    text,
  ].join('\n');
}

function buildDirectSystemPrompt(body) {
  const ctx = contextLines(body);
  return [
    PERSONA_VI,
    ctx.length ? `\n[Ngữ cảnh màn hình]\n${ctx.join('\n')}` : '',
    citedRagBlock(body.agent_state?.rag_context),
  ]
    .filter(Boolean)
    .join('\n\n');
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.type === 'text' ? part.text : ''))
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

/** Chỉ giữ lượt người dùng/trợ lý dạng chữ — chế độ này không có tool. */
function toGatewayMessages(body) {
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant'))
    .map((m) => ({ role: m.role, content: textOf(m.content).trim() }))
    .filter((m) => m.content)
    .slice(-MAX_HISTORY_MESSAGES);
  return [{ role: 'system', content: buildDirectSystemPrompt(body) }, ...history];
}

function lastUserText(body) {
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  for (let i = msgs.length - 1; i >= 0; i -= 1) {
    if (msgs[i]?.role === 'user') return textOf(msgs[i].content);
  }
  return '';
}

async function streamCompletion(url, token, payload, onToken) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DIRECT_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ ...payload, stream: true, stream_options: { include_usage: true } }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`http_${res.status}`);
    const reader = res.body?.getReader();
    if (!reader) throw new Error('no_stream_body');
    const dec = new TextDecoder();
    let buf = '';
    let content = '';
    let usage = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        let json;
        try {
          json = JSON.parse(data);
        } catch {
          continue;
        }
        if (json.usage) usage = json.usage;
        const delta = json.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta) {
          content += delta;
          onToken?.(delta);
        }
      }
    }
    if (!content.trim()) throw new Error('empty_content');
    return { content, usage };
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('timeout');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cùng dạng kết quả với callAiChat/callAiChatStream của dịch vụ Python.
 * @param {object} body — body gửi dịch vụ AI (messages, context, agent_state…)
 * @param {{ onToken?: (chunk: string) => void }} [handlers]
 */
async function directGatewayChat(body, handlers = {}) {
  const cfg = neonGatewayConfig();
  if (!cfg) return { error: 'AI gateway not configured' };

  if (BLOCKED_PATTERNS.some((re) => re.test(lastUserText(body)))) {
    handlers.onToken?.(REFUSAL_MESSAGE_VI);
    return { message: { role: 'assistant', content: REFUSAL_MESSAGE_VI }, tool_calls: [], llm_provider: 'policy' };
  }

  const effort = neonReasoningEffort();
  const messages = toGatewayMessages(body);
  const errors = [];
  for (const model of neonModels()) {
    let emitted = false;
    try {
      const { content, usage } = await streamCompletion(
        `${cfg.host}/v1/chat/completions`,
        cfg.token,
        {
          model,
          temperature: body.context === 'general' ? 0.7 : 0.6,
          max_tokens: DIRECT_MAX_TOKENS,
          ...(effort ? { reasoning_effort: effort } : {}),
          messages,
        },
        (delta) => {
          emitted = true;
          handlers.onToken?.(delta);
        },
      );
      return {
        message: { role: 'assistant', content },
        tool_calls: [],
        llm_provider: `neon-direct:${model}`,
        usage,
      };
    } catch (e) {
      errors.push(`${model}:${e.message}`);
      // Đã phát một phần chữ cho người dùng thì không đổi model giữa chừng.
      if (emitted) return { error: `direct gateway stream broke: ${errors.join(' | ')}` };
    }
  }
  return { error: `direct gateway failed: ${errors.join(' | ')}` };
}

module.exports = {
  directGatewayChat,
  isDirectGatewayAvailable,
  buildDirectSystemPrompt,
  toGatewayMessages,
};
