'use client'

import { Sparkles, X } from 'lucide-react'
import { useSkyEventStore } from '@/components/3d/sky/skyEventStore'
import { formatSkyClockVi, type SkyObserver } from '@/features/explore/public'
import { useHideCosmoWhile } from '@/features/agent/cosmoVisibility'

/** Thẻ ngữ cảnh khi đang "xem trên bầu trời" một sự kiện: giờ, hướng nhìn, cách xem. */
export function ExploreSkyEventBanner({ observer }: { observer: SkyObserver }) {
  const event = useSkyEventStore((s) => s.event)
  const setEvent = useSkyEventStore((s) => s.setEvent)
  useHideCosmoWhile(Boolean(event), 'sky-event')
  if (!event) return null
  const meteor = event.radiantRaDeg != null
  const at = event.atIso ? new Date(event.atIso) : null

  return (
    <section
      aria-label="Sự kiện đang xem"
      className="pointer-events-auto fixed inset-x-2 bottom-[calc(14.75rem+env(safe-area-inset-bottom))] z-[23] mx-auto max-w-md rounded-2xl border border-sky-300/25 bg-[#060a14]/85 px-3.5 py-3 text-xs text-slate-200 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-md md:bottom-[6.5rem] md:left-4 md:right-auto md:mx-0 md:w-[22rem]"
    >
      <div className="flex items-start gap-2.5">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300/80">Đang xem sự kiện</p>
          <p className="mt-0.5 text-sm font-semibold text-white">{event.titleVi}</p>
          <p className="mt-1 leading-relaxed text-slate-300">
            {at ? `Bầu trời lúc ${formatSkyClockVi(at, observer)}` : null}
            {event.bestLabelVi ? ` · ${event.bestLabelVi}` : ''}
            {event.directionVi ? ` · ${event.directionVi}` : ''}
          </p>
          {meteor ? (
            <p className="mt-1 line-clamp-2 leading-relaxed text-slate-400 md:line-clamp-none">
              {event.zhr ? `Tới ~${event.zhr} sao băng/giờ ở nơi trời thật tối; trong thành phố thấy ít hơn nhiều. ` : ''}
              Các vệt sáng đều bay ra từ điểm phát xạ — mô phỏng chạy nhanh hơn thực tế.
            </p>
          ) : event.howToWatchVi ? (
            <p className="mt-1 line-clamp-2 leading-relaxed text-slate-400">{event.howToWatchVi}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setEvent(null)}
          className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  )
}
