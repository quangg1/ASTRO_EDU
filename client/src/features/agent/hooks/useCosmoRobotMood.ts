'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  COSMO_MOOD_EVENT,
  COSMO_REPLY_DONE_CUE,
  deriveCosmoChatState,
  pickCosmoReaction,
  type CosmoMoodCue,
  type CosmoMoodEventDetail,
  type CosmoRobotState,
} from '../lib/cosmoRobotMood'

type Args = {
  waiting: boolean
  streaming: boolean
  error: string | null | undefined
  typing: boolean
}

/**
 * Trạng thái robot Cosmo: nền theo chat (thinking/speaking/confused/listening/idle)
 * + biểu cảm tạm thời (happy khi chào/cảm ơn/trả lời xong/đúng quiz…).
 */
export function useCosmoRobotMood({ waiting, streaming, error, typing }: Args) {
  const [cue, setCue] = useState<CosmoMoodCue | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cueMood = useCallback((next: CosmoMoodCue) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setCue(next)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      setCue(null)
    }, next.durationMs)
  }, [])

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const reactToUserMessage = useCallback(
    (text: string) => {
      const reaction = pickCosmoReaction(text)
      if (reaction) cueMood(reaction)
      else if (timerRef.current) {
        // Câu hỏi thường: bỏ biểu cảm cũ để chuyển ngay sang "đang nghĩ".
        clearTimeout(timerRef.current)
        timerRef.current = null
        setCue(null)
      }
    },
    [cueMood],
  )

  // Vừa trả lời xong (không lỗi) → vui một nhịp ngắn.
  const busy = waiting || streaming
  const prevBusyRef = useRef(busy)
  useEffect(() => {
    if (prevBusyRef.current && !busy && !error) cueMood(COSMO_REPLY_DONE_CUE)
    prevBusyRef.current = busy
  }, [busy, error, cueMood])

  useEffect(() => {
    const onMood = (e: Event) => {
      const detail = (e as CustomEvent<CosmoMoodEventDetail>).detail
      if (!detail?.state) return
      cueMood({ state: detail.state, durationMs: detail.durationMs ?? 1600 })
    }
    window.addEventListener(COSMO_MOOD_EVENT, onMood)
    return () => window.removeEventListener(COSMO_MOOD_EVENT, onMood)
  }, [cueMood])

  const base = deriveCosmoChatState({ waiting, streaming, error, typing })
  const state: CosmoRobotState = cue?.state ?? base

  return { state, cueMood, reactToUserMessage }
}
