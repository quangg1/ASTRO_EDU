/**
 * Trạng thái biểu cảm của robot Cosmo + ánh xạ từ ý định tin nhắn người dùng.
 *
 * Thay cho `@/lib/live2d/agentMotionPlan` (chọn motion Live2D của model "nito").
 * Bảng ánh xạ giữ nguyên các nhóm từ khoá cũ:
 *
 * | Ý định (regex cũ)                     | Motion Live2D cũ         | Robot          |
 * |---------------------------------------|--------------------------|----------------|
 * | cảm ơn / tuyệt / good job…            | FlickUp 01_happy         | `happy`        |
 * | bye / tạm biệt…                       | FlickUp 07_bye           | `happy` (vẫy)  |
 * | không hiểu / sai rồi / chán…          | FlickUp 16_menace        | `confused`     |
 * | câu hỏi (? / tại sao / là gì…)        | FlickRight 04_surprise   | — (→ thinking) |
 * | "!!" (phấn khích)                     | Shake 12_stagger         | `happy` (nhảy) |
 * | chào / hello…                         | FlickUp 01_happy         | `happy`        |
 * | buồn / sad / khóc…                    | Tap 13_cry               | `listening`    |
 * | không khớp (xoay vòng motion)         | ROTATION                 | — (→ thinking) |
 * | AGENT_THINKING_MOTION (09_yawn)       | đang chờ phản hồi        | `thinking`     |
 * | AGENT_REPLY_MOTION (15_joy)           | vừa trả lời xong         | `happy` (ngắn) |
 * | chào mừng (FlickLeft 10_yeah)         | mở khung chat trống      | `happy`        |
 */

export type CosmoRobotState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'confused'

export type CosmoMoodCue = {
  state: CosmoRobotState
  /** Thời gian giữ biểu cảm tạm thời (ms) trước khi về trạng thái theo chat. */
  durationMs: number
}

/** Sự kiện window để nơi khác (vd. quiz khái niệm) gợi biểu cảm cho Cosmo. */
export const COSMO_MOOD_EVENT = 'galaxies:cosmo-mood'

export type CosmoMoodEventDetail = {
  state: CosmoRobotState
  durationMs?: number
}

/** Phát biểu cảm tạm thời cho robot Cosmo (vd. trả lời đúng quiz → `happy`). */
export function cueCosmoMood(state: CosmoRobotState, durationMs?: number) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent<CosmoMoodEventDetail>(COSMO_MOOD_EVENT, { detail: { state, durationMs } }),
  )
}

export const COSMO_WELCOME_CUE: CosmoMoodCue = { state: 'happy', durationMs: 1600 }
export const COSMO_REPLY_DONE_CUE: CosmoMoodCue = { state: 'happy', durationMs: 1100 }

function normalize(text: string): string {
  return text.normalize('NFC').toLowerCase().trim()
}

/**
 * Biểu cảm tạm thời khi người dùng gửi tin. `null` = không có phản ứng riêng
 * (robot chuyển thẳng sang `thinking` theo trạng thái chat).
 */
export function pickCosmoReaction(text: string): CosmoMoodCue | null {
  const t = normalize(text)

  if (/\b(cảm ơn|cám ơn|thank you|thanks|tuyệt|hay quá|good job|nice|yêu)\b/u.test(t)) {
    return { state: 'happy', durationMs: 1500 }
  }
  if (/\b(bye|goodbye|tạm biệt|hẹn gặp|see you)\b/u.test(t)) {
    return { state: 'happy', durationMs: 1500 }
  }
  if (/\b(không hiểu|sai rồi|wrong|tệ|dở|ghét|wtf|chán|giận|angry)\b/u.test(t)) {
    return { state: 'confused', durationMs: 1300 }
  }
  if (/\?|tại sao|vì sao|là gì|how |why |what |giải thích|explain/.test(t)) {
    return null
  }
  if (/!{2,}/.test(t)) {
    return { state: 'happy', durationMs: 1100 }
  }
  if (/\b(chào|hello|hi |xin chào|hey)\b/u.test(t)) {
    return { state: 'happy', durationMs: 1500 }
  }
  if (/\b(buồn|sad|khóc|cry)\b/u.test(t)) {
    return { state: 'listening', durationMs: 1400 }
  }
  return null
}

/** Trạng thái nền suy ra từ tình trạng chat (khi không có biểu cảm tạm thời). */
export function deriveCosmoChatState(input: {
  /** Đã gửi, chưa nhận token nào. */
  waiting: boolean
  /** Đang stream token trả lời. */
  streaming: boolean
  error: string | null | undefined
  /** Người dùng đang soạn tin (ô nhập có nội dung). */
  typing: boolean
}): CosmoRobotState {
  if (input.streaming) return 'speaking'
  if (input.waiting) return 'thinking'
  // Đang soạn tin mới sau lỗi → robot chú ý lắng nghe thay vì vẫn bối rối.
  if (input.typing) return 'listening'
  if (input.error) return 'confused'
  return 'idle'
}
