'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import {
  ArrowUpRight,
  Bell,
  BellRing,
  BookOpen,
  Camera,
  Clock,
  Compass,
  Gem,
  Info,
  Moon,
  Telescope,
  X,
} from 'lucide-react'
import { useAuthStore } from '@/features/auth/public'
import { EVENT_TYPE_CONCEPTS, RelatedRail, urnOf } from '@/features/graph/public'
import type { AstronomyCalendarEvent, AstronomyEventEngagement } from '../types'
import { checkInHintVi } from '../lib/eventUi'
import { resolveEventContent } from '../lib/eventContent'
import { TYPE_COLORS, eventPeakIso, vnLongDate, vnTime } from '../lib/observingUi'
import { useEventReminder } from '../hooks/useEventReminder'
import { EventDetailVisual } from '../visuals/EventVisual'
import { AstronomyCheckInModal } from './AstronomyCheckInModal'
import { TypePill, VisibilityBadge } from './AgendaEventCard'

type Props = {
  event: AstronomyCalendarEvent | null
  open: boolean
  onClose: () => void
}

function KeyFact({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-ds-border/50 bg-ds-elevated/30 p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ds-subtle">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm font-medium leading-snug text-ds-text">{value}</p>
      {sub ? <p className="mt-0.5 text-xs leading-snug text-ds-muted">{sub}</p> : null}
    </div>
  )
}

/** Chi tiết sự kiện: minh hoạ đầy đủ + khi nào / ở đâu / cách xem từ Việt Nam + hành động. */
export function AstronomyEventDetailSheet({ event, open, onClose }: Props) {
  const { user } = useAuthStore()
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [engagement, setEngagement] = useState<AstronomyEventEngagement | undefined>(event?.engagement)
  const reminder = useEventReminder(event)
  const closeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    setEngagement(event?.engagement)
    setMsg(null)
  }, [event?.id, event?.engagement])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (typeof document === 'undefined' || !event) return null

  const obs = event.observing
  const content = resolveEventContent(event)
  const accent = TYPE_COLORS[event.type]
  const peakIso = eventPeakIso(event)
  const isObservable = (event.eventKind || 'observable') === 'observable'
  const checkInHint = checkInHintVi(event)
  const description = content.descriptionVi && content.descriptionVi !== obs?.howToWatchVi ? content.descriptionVi : event.summaryVi
  // Mẹo do biên tập viên viết (nếu khác phần "Cách xem" tính tự động).
  const editorialTips =
    content.observationTipsVi && content.observationTipsVi !== obs?.howToWatchVi ? content.observationTipsVi : null

  const handleCheckInOpen = () => {
    if (!user) {
      setMsg('Đăng nhập để nhận gem và lưu thành tích')
      return
    }
    setCheckInOpen(true)
  }

  return (
    <>
      {open
        ? createPortal(
            <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
              <button type="button" aria-label="Đóng" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="astronomy-event-detail-title"
                className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-ds-border animate-slide-up-fade sm:rounded-3xl"
                style={{
                  background:
                    'linear-gradient(180deg, color-mix(in srgb, var(--color-bg-elevated) 96%, black) 0%, var(--color-bg-elevated) 100%)',
                  boxShadow: `0 -8px 40px rgba(0,0,0,0.45), 0 0 48px -12px color-mix(in srgb, ${accent} 35%, transparent)`,
                }}
              >
                <div className="h-1 w-full shrink-0" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} aria-hidden />
                <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" aria-hidden />

                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng chi tiết"
                  className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-xl text-ds-muted transition hover:bg-ds-surface hover:text-ds-text"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="overflow-y-auto overscroll-contain p-4 pb-6 sm:p-6">
                  <div className="pr-10">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TypePill event={event} />
                      <VisibilityBadge event={event} size="md" />
                    </div>
                    <h2 id="astronomy-event-detail-title" className="mt-2 text-2xl font-bold leading-tight text-ds-text">
                      {event.titleVi}
                    </h2>
                    <p className="mt-1 text-sm text-ds-muted">
                      {vnLongDate(peakIso)} · đỉnh {vnTime(peakIso)} giờ Việt Nam
                    </p>
                    {obs?.visibility.detailVi ? <p className="mt-1 text-xs text-ds-subtle">{obs.visibility.detailVi}</p> : null}
                  </div>

                  <div className="mt-4">
                    <EventDetailVisual event={event} />
                  </div>

                  {obs ? (
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <KeyFact
                        icon={<Clock className="h-3 w-3" aria-hidden />}
                        label="Xem tốt nhất"
                        value={obs.best?.labelVi || 'Không có khung xem phù hợp'}
                        sub={obs.observer?.labelVi ? `Tính cho ${obs.observer.labelVi}` : undefined}
                      />
                      <KeyFact
                        icon={<Compass className="h-3 w-3" aria-hidden />}
                        label="Hướng nhìn"
                        value={obs.direction?.labelVi || '—'}
                      />
                      <KeyFact
                        icon={<Moon className="h-3 w-3" aria-hidden />}
                        label="Mặt Trăng"
                        value={obs.moon ? `${obs.moon.illuminationPct}% · ${obs.moon.phaseNameVi}` : '—'}
                        sub={obs.moon?.interferenceVi || undefined}
                      />
                    </div>
                  ) : null}

                  {obs?.howToWatchVi ? (
                    <section className="mt-5">
                      <h3 className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ds-accent">
                        <Telescope className="h-3.5 w-3.5" aria-hidden />
                        Cách xem từ Việt Nam
                      </h3>
                      <p className="text-sm leading-relaxed text-ds-text/90">{obs.howToWatchVi}</p>
                    </section>
                  ) : null}

                  {description ? (
                    <section className="mt-5">
                      <h3 className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ds-accent">
                        <Info className="h-3.5 w-3.5" aria-hidden />
                        Giới thiệu
                      </h3>
                      <p className="text-sm leading-relaxed text-ds-muted">{description}</p>
                      {editorialTips ? <p className="mt-2 text-sm leading-relaxed text-ds-muted">{editorialTips}</p> : null}
                    </section>
                  ) : null}

                  {obs?.facts?.length ? (
                    <section className="mt-5">
                      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ds-accent">Số liệu</h3>
                      <dl className="divide-y divide-ds-border/40 rounded-xl border border-ds-border/50 bg-ds-elevated/20">
                        {obs.facts.map((f) => (
                          <div key={f.labelVi} className="flex items-start justify-between gap-4 px-3 py-2 text-sm">
                            <dt className="text-ds-muted">{f.labelVi}</dt>
                            <dd className="text-right text-ds-text">{f.valueVi}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-2 text-[11px] text-ds-subtle">
                        Tính bằng thư viện astronomy-engine theo vị trí đã chọn; mưa sao băng theo danh mục IMO (thời điểm cực đại có thể lệch vài giờ so với dự báo).
                      </p>
                    </section>
                  ) : null}

                  <RelatedRail
                    urn={urnOf('event', event.id)}
                    fallbackUrn={urnOf('concept', EVENT_TYPE_CONCEPTS[event.type]?.[0])}
                    title="Hiểu sâu hơn"
                    variant="panel"
                    kinds={['lesson', 'concept', 'entity']}
                    className="mt-5"
                  />

                  <div className="mt-6 flex flex-wrap gap-2">
                    {event.exploreHref ? (
                      <Link
                        href={event.exploreHref}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-ds-accent/40 bg-ds-accent/10 px-4 text-sm font-semibold text-ds-accent transition hover:bg-ds-accent/20"
                      >
                        {event.skyHref ? 'Xem trên bầu trời' : event.ctaLabelVi || 'Mở La bàn'}
                        <ArrowUpRight className="h-4 w-4" aria-hidden />
                      </Link>
                    ) : null}
                    {event.lessonHref ? (
                      <Link
                        href={event.lessonHref}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-ds-border bg-ds-elevated px-4 text-sm text-ds-muted transition hover:text-ds-text"
                      >
                        <BookOpen className="h-4 w-4" aria-hidden />
                        Bài học
                      </Link>
                    ) : null}
                    {reminder.canRemind ? (
                      <button
                        type="button"
                        disabled={reminder.busy || reminder.reminded}
                        onClick={() => void reminder.remind()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-400/25 bg-violet-500/10 px-4 text-sm font-medium text-violet-100 transition hover:bg-violet-500/15 disabled:opacity-60"
                      >
                        {reminder.reminded ? <BellRing className="h-4 w-4" aria-hidden /> : <Bell className="h-4 w-4" aria-hidden />}
                        {reminder.reminded ? 'Đã đặt nhắc' : reminder.busy ? 'Đang đặt…' : 'Nhắc tôi trước 24 giờ'}
                      </button>
                    ) : null}
                    {isObservable && (event.isLive || engagement?.observationPhotoUrl) ? (
                      <button
                        type="button"
                        onClick={handleCheckInOpen}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-ds-amber/30 bg-ds-amber/10 px-4 text-sm font-medium text-amber-100 transition hover:bg-ds-amber/15"
                      >
                        {engagement?.observationPhotoUrl ? <Camera className="h-4 w-4" aria-hidden /> : <Gem className="h-4 w-4" aria-hidden />}
                        {engagement?.observationPhotoUrl
                          ? 'Xem thành tích'
                          : engagement?.gemAwarded
                            ? `+${engagement.gemAmount} gem`
                            : engagement?.checkedIn
                              ? 'Đã check-in'
                              : 'Check-in & ảnh'}
                      </button>
                    ) : null}
                  </div>
                  {reminder.message || msg ? (
                    <p className="mt-2 text-xs text-ds-subtle" role="status">
                      {reminder.message || msg}
                    </p>
                  ) : null}
                  {checkInHint && isObservable ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ds-subtle">
                      <Gem className="h-3.5 w-3.5 shrink-0 text-ds-gem/80" aria-hidden />
                      {checkInHint}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      <AstronomyCheckInModal
        event={{ ...event, engagement }}
        open={checkInOpen}
        observerName={user?.displayName || user?.email || 'Nhà quan sát'}
        onClose={() => setCheckInOpen(false)}
        onEngagementUpdate={(next) => {
          setEngagement(next)
          setMsg(next.gemAmount ? `+${next.gemAmount} gem — thành tích đã lưu!` : 'Thành tích đã lưu!')
        }}
      />
    </>
  )
}
