'use client'

import { Orbit, Telescope } from 'lucide-react'
import type { ExploreView } from '@/features/explore/public'

type Props = {
  exploreView: ExploreView
  onSelectView: (view: ExploreView) => void
  className?: string
}

const OPTIONS: Array<{ id: ExploreView; label: string; icon: typeof Orbit; activeCls: string }> = [
  {
    id: 'solar',
    label: 'Hệ Mặt Trời',
    icon: Orbit,
    activeCls: 'bg-[rgba(126,231,255,0.16)] text-ds-text shadow-[inset_0_0_0_1px_rgba(126,231,255,0.35),0_0_20px_-6px_rgba(126,231,255,0.6)]',
  },
  {
    id: 'sky',
    label: 'La bàn chòm sao',
    icon: Telescope,
    activeCls: 'bg-[rgba(139,92,246,0.2)] text-ds-text shadow-[inset_0_0_0_1px_rgba(167,139,250,0.4),0_0_20px_-6px_rgba(139,92,246,0.7)]',
  },
]

/** Segmented control kính mờ: chuyển giữa Hệ Mặt Trời 3D và La bàn chòm sao. */
export function ExploreViewToggle({ exploreView, onSelectView, className = '' }: Props) {
  return (
    <div
      className={`inline-flex gap-0.5 rounded-full border border-white/[0.1] bg-[rgba(6,9,20,0.62)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-xl ${className}`}
      role="tablist"
      aria-label="Chế độ khám phá"
    >
      {OPTIONS.map(({ id, label, icon: Icon, activeCls }) => {
        const active = exploreView === id
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectView(id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-[background-color,color,box-shadow] duration-200 ${
              active ? activeCls : 'text-ds-muted hover:bg-white/[0.06] hover:text-ds-text'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {/* Mobile: chỉ hiện nhãn của tab đang chọn để vừa thanh công cụ. */}
            <span className={`whitespace-nowrap ${active ? '' : 'sr-only sm:not-sr-only'}`}>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
