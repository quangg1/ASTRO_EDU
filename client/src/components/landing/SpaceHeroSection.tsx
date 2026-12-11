'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { ArrowRight, Compass, Orbit, Sparkles } from 'lucide-react'
import { CatalogSearchField } from '@/components/landing/CatalogSearchField'
import { LandingTonightCard } from '@/components/landing/LandingTonightCard'
import { SKY_OBSERVING_SITES } from '@/features/explore/public'

const SolarSystemVisual = dynamic(() => import('./SolarSystemVisual').then((m) => m.SolarSystemVisual), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-[70%] w-[70%] animate-pulse rounded-full bg-white/10" />
    </div>
  ),
})

/** Sao nền tĩnh — tọa độ giả ngẫu nhiên tất định (không lệch SSR/CSR). */
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  return { left: r(1) * 100, top: r(2) * 100, size: r(3) < 0.85 ? 1 : 2, opacity: 0.25 + r(4) * 0.6 }
})

const FACTS = [
  { value: '8', label: 'hành tinh 3D' },
  { value: '88', label: 'chòm sao' },
  { value: String(SKY_OBSERVING_SITES.length), label: 'nơi ngắm sao' },
  { value: '24/7', label: 'gia sư AI' },
]

export function SpaceHeroSection() {
  return (
    <section
      className="space-premium relative z-20 overflow-hidden"
      style={{ background: 'var(--sp-bg)' }}
      aria-labelledby="landing-hero-title"
    >
      <div className="pointer-events-none absolute inset-0 sp-glow-crimson" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_75%_45%,rgba(56,189,248,0.10),transparent_70%)]"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {STARS.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, opacity: s.opacity }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto grid min-h-[min(100dvh,920px)] w-full max-w-[1280px] grid-cols-1 items-center gap-12 px-4 pb-16 pt-24 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-28">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-white/70"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Nền tảng học thiên văn tương tác bằng tiếng Việt
          </motion.p>

          <motion.h1
            id="landing-hero-title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.6 }}
            className="mt-5 text-[clamp(2.4rem,6vw,4.4rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-white"
          >
            Học thiên văn bằng cách{' '}
            <span className="bg-gradient-to-r from-amber-200 via-orange-300 to-sky-300 bg-clip-text text-transparent">
              bay giữa các vì sao
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg"
          >
            Hệ Mặt Trời 3D theo thời gian thực, la bàn chòm sao cho bầu trời đêm nay ở bất kỳ đâu trên Trái
            Đất, lộ trình học có cấu trúc và gia sư AI Cosmo luôn sẵn sàng giải đáp.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
          >
            <Link
              href="/explore"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 shadow-[0_0_40px_rgba(255,255,255,0.15)] transition hover:bg-white/90"
            >
              <Orbit className="h-4 w-4" />
              Khám phá Hệ Mặt Trời 3D
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/explore?view=sky"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/10 px-6 py-3.5 text-sm font-medium text-sky-100 transition hover:border-sky-300/60 hover:bg-sky-400/15"
            >
              <Compass className="h-4 w-4" />
              Ngắm bầu trời đêm nay
            </Link>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.38, duration: 0.5 }}
            className="mt-4 text-sm text-white/45"
          >
            Mới bắt đầu?{' '}
            <Link href="/tutorial" className="font-medium text-amber-200/90 underline-offset-4 hover:underline">
              Đi theo lộ trình 6 module →
            </Link>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.44, duration: 0.5 }}
            className="mt-8 w-full max-w-md"
          >
            <CatalogSearchField variant="hero" placeholder="Tìm khóa học, bài học, chủ đề…" />
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="mt-10 grid max-w-lg grid-cols-4 gap-4 border-t border-white/[0.08] pt-6"
          >
            {FACTS.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="text-2xl font-semibold tabular-nums text-white">{f.value}</dd>
                <dd className="mt-0.5 text-[11px] leading-tight text-white/45">{f.label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.9 }}
          className="relative mx-auto w-full max-w-[520px]"
        >
          <div className="relative aspect-square w-full">
            <div className="sp-glass-orb absolute inset-[6%] overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <SolarSystemVisual />
              </div>
            </div>
            <div
              className="pointer-events-none absolute inset-0 rounded-full border border-white/[0.06]"
              aria-hidden
            />
          </div>
          <div className="relative -mt-16 px-2 sm:absolute sm:-bottom-4 sm:-left-6 sm:mt-0 sm:w-[19rem] sm:px-0 lg:-left-10">
            <LandingTonightCard />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
