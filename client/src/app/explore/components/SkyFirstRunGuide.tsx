'use client'

import { useEffect, useState } from 'react'
import { Hand, MousePointerClick, Telescope, X } from 'lucide-react'
import { useHideCosmoWhile } from '@/features/agent/cosmoVisibility'

const STORAGE_KEY = 'cosmo-sky-guide-v1-done'
const SKY_WELCOME_KEY = 'cosmo.sky.welcome.v1'
export const SKY_WELCOME_DISMISSED_EVENT = 'cosmo:sky-welcome-dismissed'

const STEPS = [
  {
    icon: Hand,
    title: 'Kéo để nhìn quanh',
    body: 'Kéo màn hình để xoay khắp bầu trời, cuộn chuột hoặc chụm hai ngón để phóng to. Kéo xuống dưới chân trời để nhìn xuyên mặt đất.',
  },
  {
    icon: MousePointerClick,
    title: 'Chạm để chọn',
    body: 'Chạm vào một ngôi sao, hành tinh hoặc tên chòm sao để xem nó là gì và đang ở đâu. Nút ⌖ bên phải đưa bạn về lại đối tượng đang chọn.',
  },
  {
    icon: Telescope,
    title: 'Bỏ chọn & xem tất cả',
    body: 'Bấm × trên khung "Đang xem", phím Esc, hoặc chạm lại lần nữa để nhìn tự do. Muốn thấy mọi chòm sao thì bật nút đường nối trên thanh công cụ.',
  },
] as const

/** Hướng dẫn 3 bước cho người lần đầu mở La bàn chòm sao (nhớ đã xem bằng localStorage). */
export function SkyFirstRunGuide() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)

  // Người mới hoàn toàn thấy hộp chào mừng trước (ExploreSkyWelcome) — hướng dẫn chỉ mở sau khi hộp đó đóng,
  // không chồng hai hộp thoại lên nhau.
  useEffect(() => {
    const tryOpen = () => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return
        if (!localStorage.getItem(SKY_WELCOME_KEY)) return
        setOpen(true)
      } catch {
        /* bỏ qua */
      }
    }
    tryOpen()
    window.addEventListener(SKY_WELCOME_DISMISSED_EVENT, tryOpen)
    return () => window.removeEventListener(SKY_WELCOME_DISMISSED_EVENT, tryOpen)
  }, [])

  const close = () => {
    setOpen(false)
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()))
    } catch {
      /* bỏ qua */
    }
  }

  useHideCosmoWhile(open, 'sky-guide')

  if (!open) return null
  const current = STEPS[step]
  const Icon = current.icon
  const last = step === STEPS.length - 1

  return (
    <div className="pointer-events-none fixed inset-0 z-[40] flex items-end justify-center p-4 pb-28 sm:items-center sm:pb-4">
      <div
        role="dialog"
        aria-labelledby="sky-guide-title"
        className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/10 bg-slate-950/90 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/25">
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300/85">
              La bàn chòm sao · {step + 1}/{STEPS.length}
            </p>
            <h2 id="sky-guide-title" className="mt-0.5 text-base font-semibold text-white">
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-1 text-white/45 transition hover:bg-white/10 hover:text-white"
            aria-label="Đóng hướng dẫn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{current.body}</p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-sky-300' : 'w-1.5 bg-white/20'}`} />
            ))}
          </div>
          <button type="button" onClick={close} className="ml-auto px-2 py-1.5 text-xs text-white/50 hover:text-white/80">
            Bỏ qua
          </button>
          <button
            type="button"
            onClick={() => (last ? close() : setStep((s) => s + 1))}
            className="rounded-lg bg-sky-400 px-3.5 py-1.5 text-sm font-semibold text-slate-950 transition hover:brightness-110"
          >
            {last ? 'Bắt đầu ngắm' : 'Tiếp'}
          </button>
        </div>
      </div>
    </div>
  )
}
