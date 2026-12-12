'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/features/auth/public'
import { remindAstronomyEvent } from '../api/astronomyCalendarApi'
import type { AstronomyCalendarEvent } from '../types'

/** Nhắc nhở 24h trước đỉnh (API sẵn có). Chỉ sự kiện quan sát được mới có nhắc nhở. */
export function useEventReminder(event: AstronomyCalendarEvent | null) {
  const { user } = useAuthStore()
  const [reminded, setReminded] = useState(Boolean(event?.engagement?.reminded))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    setReminded(Boolean(event?.engagement?.reminded))
    setMessage(null)
  }, [event?.id, event?.engagement?.reminded])

  const peakMs = event ? new Date(event.peakAt || event.startAt).getTime() : NaN
  const canRemind =
    !!event &&
    (event.eventKind || 'observable') === 'observable' &&
    Number.isFinite(peakMs) &&
    peakMs - Date.now() > 24 * 3600000

  const remind = async () => {
    if (!event) return
    if (!user) {
      setMessage('Đăng nhập để nhận nhắc nhở')
      return
    }
    setBusy(true)
    setMessage(null)
    const res = await remindAstronomyEvent(event.id)
    setBusy(false)
    if (res.success) {
      setReminded(true)
      setMessage('Sẽ nhắc bạn 24 giờ trước thời điểm đỉnh')
    } else {
      setMessage(typeof res.error === 'string' ? res.error : 'Không đặt được nhắc nhở')
    }
  }

  return { reminded, busy, message, canRemind, remind }
}
