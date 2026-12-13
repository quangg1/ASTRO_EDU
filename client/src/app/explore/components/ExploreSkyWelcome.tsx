'use client'

import { useEffect, useState } from 'react'
import { BookOpen, Compass, MapPin, X } from 'lucide-react'

const STORAGE_KEY = 'cosmo.sky.welcome.v1'

type Props = {
  placeLabel: string
  onPickLocation: () => void
  onOpenCatalog: () => void
}

/** Màn chào lần đầu vào La bàn chòm sao — 3 bước, đóng là không hiện lại. */
export function ExploreSkyWelcome({ placeLabel, onPickLocation, onOpenCatalog }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) setOpen(true)
    } catch {
      /* ignore */
    }
  }, [])

  const dismiss = () => {
    setOpen(false)
    try {
      window.localStorage.setItem(STORAGE_KEY, '1')
      window.dispatchEvent(new Event('cosmo:sky-welcome-dismissed'))
    } catch {
      /* ignore */
    }
  }

  if (!open) return null

  const steps = [
    {
      icon: MapPin,
      title: 'Chọn nơi ngắm',
      body: `Đang ở ${placeLabel}. Thử Đà Lạt, sa mạc Atacama hay Bắc Cực — bầu trời đổi theo.`,
    },
    {
      icon: Compass,
      title: 'Chọn một chòm sao',
      body: 'Chạm vào bầu trời hoặc mở danh mục. Kéo để xoay, cuộn hoặc nút +/− để phóng to.',
    },
    {
      icon: BookOpen,
      title: 'Đọc chuyện & cách tìm',
      body: 'Xem giờ mọc, hướng nhìn và sao sáng nhất — rồi ra ngoài trời tìm thật!',
    },
  ]

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] top-14 z-[38] md:bottom-0 flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sky-welcome-title"
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#070b14]/95 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sky-500/20 blur-3xl"
          aria-hidden
        />
        <button
          type="button"
          onClick={dismiss}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-white"
          aria-label="Đóng giới thiệu"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">La bàn chòm sao</p>
        <h2 id="sky-welcome-title" className="mt-1 text-xl font-semibold text-white">
          Bầu trời đêm nay, ngay trên màn hình
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Mô phỏng đúng vị trí sao, Mặt Trăng và hành tinh theo nơi và giờ bạn chọn.
        </p>
        <ol className="mt-4 space-y-3">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-400/25 bg-sky-500/10 text-sky-200">
                <Icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-medium text-white">
                  {i + 1}. {title}
                </span>
                <span className="block text-xs leading-relaxed text-slate-400">{body}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              dismiss()
              onPickLocation()
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-sm text-slate-100 transition hover:bg-white/10"
          >
            <MapPin className="h-4 w-4" />
            Chọn nơi ngắm
          </button>
          <button
            type="button"
            onClick={() => {
              dismiss()
              onOpenCatalog()
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
          >
            <Compass className="h-4 w-4" />
            Bắt đầu ngắm
          </button>
        </div>
      </div>
    </div>
  )
}
