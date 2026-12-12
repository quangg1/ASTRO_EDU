'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRef } from 'react'
import { ArrowRight, ChevronDown, Orbit, Route, Telescope } from 'lucide-react'
import { CatalogSearchField } from '@/components/landing/CatalogSearchField'
import { LandingTonightCard } from '@/components/landing/LandingTonightCard'
import { ButtonLink, CosmicBackdrop } from '@/design-system'
import { SKY_OBSERVING_SITES } from '@/features/explore/public'

const SolarSystemVisual = dynamic(() => import('./SolarSystemVisual').then((m) => m.SolarSystemVisual), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-[18%] w-[18%] animate-pulse rounded-full bg-amber-300/30 blur-md" />
    </div>
  ),
})

const FACTS = [
  { value: '8', label: 'hành tinh 3D thời gian thực' },
  { value: '88', label: 'chòm sao IAU' },
  { value: String(SKY_OBSERVING_SITES.length), label: 'điểm ngắm sao' },
  { value: '6', label: 'module lộ trình học' },
]

const EASE = [0.22, 1, 0.36, 1] as const

export function SpaceHeroSection() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  // Parallax nhẹ: visual trôi chậm hơn chữ khi cuộn.
  const visualY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120])
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 40])
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, reduce ? 1 : 0.2])

  // Luôn có animate (kể cả khi giảm chuyển động) — nếu không, chữ kẹt ở opacity 0 do server vẽ sẵn.
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: reduce ? { duration: 0.25 } : { delay, duration: 0.8, ease: EASE },
  })

  return (
    <section
      ref={ref}
      className="relative isolate z-20 overflow-hidden bg-ds-base"
      aria-labelledby="landing-hero-title"
    >
      <CosmicBackdrop variant="hero" grid />

      <div className="relative z-10 mx-auto grid min-h-[min(100dvh,980px)] w-full max-w-[1320px] grid-cols-1 items-center gap-10 px-5 pb-12 pt-24 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-6 lg:pb-32 lg:pt-28">
        <motion.div style={{ y: copyY, opacity: fade }}>
          <motion.p
            {...rise(0)}
            className="ds-glass inline-flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 text-[12px] font-medium text-ds-muted"
          >
            <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-ds-accent/15 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ds-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-ds-accent shadow-[0_0_8px_var(--color-accent)]" />
              Mới
            </span>
            Nền tảng học thiên văn tương tác bằng tiếng Việt
          </motion.p>

          <motion.h1
            id="landing-hero-title"
            {...rise(0.08)}
            className="mt-7 font-display text-display-2xl font-semibold text-ds-text"
          >
            Học thiên văn bằng cách{' '}
            <span className="text-gradient-aurora">bay giữa các vì sao</span>
          </motion.h1>

          <motion.p {...rise(0.18)} className="mt-6 max-w-xl text-base leading-relaxed text-ds-muted sm:text-lg sm:leading-8">
            Hệ Mặt Trời 3D theo thời gian thực, la bàn chòm sao cho bầu trời đêm nay ở bất kỳ đâu trên Trái Đất,
            lộ trình học có cấu trúc và gia sư AI Cosmo luôn sẵn sàng giải đáp.
          </motion.p>

          <motion.div {...rise(0.28)} className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink href="/explore" variant="solar" size="xl" className="group">
              <Orbit />
              Khám phá Hệ Mặt Trời 3D
              <ArrowRight className="transition-transform duration-ds-base group-hover:translate-x-1" />
            </ButtonLink>
            <ButtonLink href="/tutorial" variant="glass" size="xl">
              <Route />
              Bắt đầu lộ trình học
            </ButtonLink>
          </motion.div>

          <motion.div {...rise(0.36)} className="mt-5">
            <Link
              href="/explore?view=sky"
              className="group inline-flex items-center gap-2 text-sm font-medium text-ds-muted transition-colors hover:text-ds-text"
            >
              <Telescope className="h-4 w-4 text-ds-accent" />
              Hoặc ngắm bầu trời đêm nay ngay trên trình duyệt
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <motion.div {...rise(0.44)} className="mt-9 w-full max-w-md">
            <CatalogSearchField variant="hero" placeholder="Tìm khóa học, bài học, chủ đề…" />
          </motion.div>
        </motion.div>

        {/* Visual: hệ Mặt Trời trong quả cầu kính + vành quỹ đạo HUD */}
        <motion.div
          style={{ y: visualY }}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 1.2, ease: EASE }}
          className="relative mx-auto w-full max-w-[560px]"
        >
          <div className="relative aspect-square w-full">
            {/* quầng sáng mặt trời phía sau */}
            <div
              aria-hidden
              className="absolute inset-[18%] rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,181,71,0.35) 0%, rgba(139,92,246,0.18) 45%, transparent 70%)',
              }}
            />
            {/* vành quỹ đạo trang trí */}
            <div aria-hidden className="ds-orbit ds-orbit--spin inset-[-4%] border-dashed !border-[rgba(126,231,255,0.14)]">
              <span className="ds-orbit-dot" />
            </div>
            <div aria-hidden className="ds-orbit ds-orbit--spin-rev inset-[2%] !border-[rgba(192,132,252,0.12)]">
              <span className="ds-orbit-dot !bg-[#c4b5fd] ![box-shadow:0_0_12px_#a78bfa]" />
            </div>
            <div
              className="absolute inset-[7%] overflow-hidden rounded-full border border-white/[0.1]"
              style={{
                background:
                  'radial-gradient(circle at 35% 28%, rgba(255,255,255,0.08), rgba(255,255,255,0.01) 45%, transparent 70%), rgba(4,6,15,0.35)',
                boxShadow:
                  'inset 0 0 80px rgba(126,231,255,0.06), inset 0 0 0 1px rgba(255,255,255,0.03), 0 0 120px -20px rgba(139,92,246,0.35)',
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <SolarSystemVisual />
              </div>
            </div>
            {/* nhãn HUD */}
            <span
              aria-hidden
              className="absolute right-[2%] top-[12%] hidden rounded-full border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ds-muted backdrop-blur sm:inline-flex"
            >
              <span className="mr-1.5 mt-[3px] h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Quỹ đạo trực tiếp
            </span>
          </div>
          <div className="relative -mt-14 px-2 sm:absolute sm:-bottom-2 sm:-left-4 sm:mt-0 sm:w-[19rem] sm:px-0 lg:-left-12">
            <LandingTonightCard />
          </div>
        </motion.div>
      </div>

      {/* Dải số liệu */}
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 pb-14 sm:px-8 lg:-mt-16">
        <motion.dl
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8, ease: EASE }}
          className="ds-glass grid grid-cols-2 divide-white/[0.06] overflow-hidden rounded-ds-panel sm:grid-cols-4 sm:divide-x"
        >
          {FACTS.map((f) => (
            <div key={f.label} className="flex flex-col gap-1 px-5 py-4 sm:px-6 sm:py-5">
              <dt className="order-2 text-[12px] leading-snug text-ds-muted">{f.label}</dt>
              <dd className="order-1 font-display text-2xl font-semibold tabular-nums text-ds-text sm:text-[1.75rem]">
                {f.value}
              </dd>
            </div>
          ))}
        </motion.dl>
        <a
          href="#features"
          className="mx-auto mt-8 hidden w-max flex-col items-center gap-1 text-[11px] font-medium uppercase tracking-[0.2em] text-ds-subtle transition-colors hover:text-ds-muted md:flex"
        >
          Cuộn để khám phá
          <ChevronDown className="h-4 w-4 animate-bounce motion-reduce:animate-none" />
        </a>
      </div>
    </section>
  )
}
