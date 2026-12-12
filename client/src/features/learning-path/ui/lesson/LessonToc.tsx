'use client'

import { useEffect, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Check, ListTree, X } from 'lucide-react'
import type { ArticleOutlineItem } from './lessonArticleModel'

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

type ListProps = {
  items: ArticleOutlineItem[]
  activeId: string | null
  onPick?: () => void
}

function TocList({ items, activeId, onPick }: ListProps) {
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === activeId))
  return (
    <ol className="border-l border-white/10">
      {items.map((item, i) => {
        const active = item.id === activeId
        const passed = i < activeIndex
        return (
          <li key={item.id}>
            <button
              data-toc-id={item.id}
              type="button"
              onClick={() => {
                scrollToId(item.id)
                onPick?.()
              }}
              className={`-ml-px flex w-full items-start gap-2 border-l-2 py-1.5 pl-3 pr-1 text-left text-[13px] leading-snug transition-colors ${
                active
                  ? 'border-sky-300 text-slate-50'
                  : passed
                    ? 'border-transparent text-slate-500 hover:text-slate-300'
                    : 'border-transparent text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              <span className="mt-[2px] w-3 shrink-0 font-mono text-[11px] tabular-nums">
                {passed ? (
                  <Check className="h-3 w-3 text-emerald-300/80" aria-hidden />
                ) : item.no ? (
                  <span className={active ? 'text-sky-300' : 'text-slate-500'}>{item.no}</span>
                ) : null}
              </span>
              <span className="line-clamp-2">{item.title}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

type Props = {
  items: ArticleOutlineItem[]
  activeId: string | null
  progress: number
  minutes: number
  listRef?: Ref<HTMLDivElement>
}

/** Mục lục bám theo khi cuộn (màn rộng). */
export function LessonTocRail({ items, activeId, progress, minutes, listRef }: Props) {
  return (
    <div ref={listRef} className="sticky top-[7.75rem] max-h-[calc(100vh-9rem)] overflow-y-auto pb-6 pr-2">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-500">Trong bài này</p>
      <div className="mt-3">
        <TocList items={items} activeId={activeId} />
      </div>
      <div className="mt-6 pl-3.5">
        <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full rounded-full bg-sky-300/80 transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-500">
          {progress}% · còn ~{Math.max(1, Math.round((minutes * (100 - progress)) / 100))} phút
        </p>
      </div>
    </div>
  )
}

/** Nút mục lục nổi + ngăn kéo (màn hẹp). */
export function LessonTocMobile({ items, activeId, progress }: Omit<Props, 'listRef' | 'minutes'>) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    // Ẩn Cosmo (Live2D) khi ngăn mục lục mở — dùng cờ có sẵn trong globals.css.
    document.body.dataset.hideCosmoNarrow = '1'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      delete document.body.dataset.hideCosmoNarrow
    }
  }, [open])
  if (!items.length) return null
  const current = items.find((i) => i.id === activeId)

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 z-[60] inline-flex max-w-[60vw] items-center gap-2 rounded-full border border-white/15 bg-[#0b1222]/90 py-2 pl-3 pr-4 text-[12.5px] text-slate-200 shadow-lg backdrop-blur md:bottom-6"
        aria-label="Mở mục lục"
      >
        <span className="relative h-5 w-5 shrink-0">
          <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90">
            <circle cx="10" cy="10" r="8" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
            <circle
              cx="10"
              cy="10"
              r="8"
              fill="none"
              stroke="#9cc3ff"
              strokeWidth="2.5"
              strokeDasharray={`${(progress / 100) * 50.3} 50.3`}
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="truncate">{current?.title ?? 'Mục lục'}</span>
        <ListTree className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      </button>

      {open && typeof document !== 'undefined'
        ? createPortal(
        <>
          <button type="button" aria-label="Đóng mục lục" className="fixed inset-0 z-[180] bg-black/55" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Mục lục bài học"
            className="fixed inset-x-0 bottom-0 z-[190] max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-[#0b1222] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-500">Trong bài này · {progress}%</p>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-400 hover:bg-white/5" aria-label="Đóng">
                <X className="h-4 w-4" />
              </button>
            </div>
            <TocList items={items} activeId={activeId} onPick={() => setOpen(false)} />
          </div>
        </>,
            document.body,
          )
        : null}
    </div>
  )
}
