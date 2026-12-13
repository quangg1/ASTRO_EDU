'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  computeProgressPercent,
  loadLessonCompletion,
  moduleProgressPercent,
  syncLearningPathCompletion,
} from '@/features/learning-path/lib/learningPathProgress'
import { useLearningPath } from '@/features/learning-path/hooks/useLearningPath'
import { useAuthStore } from '@/features/auth/public'
import { ArrowRight, Network } from 'lucide-react'
import { SpaceMissionCard } from '@/components/space-premium'
import { CosmicBackdrop } from '@/design-system'


// ── Main component ──────────────────────────────────────
export default function LearningPathHub() {
  const { modules } = useLearningPath()
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const [pct, setPct] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [progressTick, setProgressTick] = useState(0)

  useEffect(() => {
    setMounted(true)
    const local = loadLessonCompletion(userId)
    setPct(computeProgressPercent(local, modules))
    void syncLearningPathCompletion(userId).then((synced) => {
      setPct(computeProgressPercent(synced, modules))
    })
  }, [progressTick, modules, userId])

  useEffect(() => {
    const bump = () => setProgressTick((t) => t + 1)
    const onVis = () => { if (document.visibilityState === 'visible') bump() }
    window.addEventListener('focus', bump)
    window.addEventListener('storage', bump)
    window.addEventListener('lp-progress-changed', bump)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('focus', bump)
      window.removeEventListener('storage', bump)
      window.removeEventListener('lp-progress-changed', bump)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const modulePcts = useMemo(() => {
    if (!mounted) return {} as Record<string, number>
    const map = loadLessonCompletion(userId)
    const o: Record<string, number> = {}
    for (const m of modules) {
      o[m.id] = moduleProgressPercent(map, m.id, modules)
    }
    return o
  }, [mounted, progressTick, modules, userId, pct])

  const doneModules = mounted ? modules.filter((m) => (modulePcts[m.id] ?? 0) >= 100).length : 0
  const R = 30
  const C = 2 * Math.PI * R

  return (
    <div className="relative isolate min-h-screen overflow-hidden">
      <CosmicBackdrop variant="page" fixed grid />

      <main className="relative z-10 mx-auto max-w-[1300px] px-4 pb-24 pt-8 sm:px-8">
        {/* ── Header ── */}
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end"
        >
          <div className="max-w-2xl">
            <p className="ds-eyebrow mb-4 inline-flex items-center gap-2">
              <span className="h-px w-6 bg-current opacity-60" aria-hidden />
              Lộ trình · {modules.length} module
            </p>
            <h1 className="font-display text-display-xl font-semibold text-ds-text">
              Lộ trình <span className="text-gradient-aurora">học thiên văn</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-ds-muted sm:text-body-lg">
              Mỗi chủ đề có ba tầng <span className="text-ds-text">Cơ bản → Cơ chế → Chuyên sâu</span>. Tiến độ được
              lưu theo từng bài học và nối thẳng sang mô phỏng 3D.
            </p>
          </div>

          {/* Tiến độ tổng */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="ds-glass flex items-center gap-5 rounded-ds-panel p-5 pr-7"
          >
            <div className="relative h-[76px] w-[76px] shrink-0">
              <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="36" cy="36" r={R} fill="none" stroke="rgba(160,180,255,0.1)" strokeWidth="6" />
                <motion.circle
                  cx="36"
                  cy="36"
                  r={R}
                  fill="none"
                  stroke="url(#lp-progress-grad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  initial={{ strokeDashoffset: C }}
                  animate={{ strokeDashoffset: C - (C * (mounted ? pct : 0)) / 100 }}
                  transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                />
                <defs>
                  <linearGradient id="lp-progress-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#7ee7ff" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-semibold tabular-nums text-ds-text">
                {mounted ? pct : '—'}
                <span className="text-[11px] text-ds-muted">%</span>
              </span>
            </div>
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ds-subtle">Tổng tiến độ</p>
              <p className="mt-1 font-heading text-lg font-semibold text-ds-text">
                {doneModules}/{modules.length} module hoàn thành
              </p>
              <p className="mt-0.5 text-xs text-ds-muted">
                {pct > 0 ? 'Tiếp tục nhé — mỗi bài là một ngôi sao mới.' : 'Bắt đầu từ Module 1 bên dưới.'}
              </p>
            </div>
          </motion.div>
        </motion.header>

        {/* Bản đồ tri thức */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="mb-10"
        >
          <Link
            href="/tutorial/knowledge-map"
            className="ds-lift group relative flex items-center gap-4 overflow-hidden rounded-ds-panel border border-violet-400/25 bg-[linear-gradient(120deg,rgba(139,92,246,0.14),rgba(17,24,48,0.85)_45%,rgba(126,231,255,0.08))] p-4 pr-5 sm:p-5"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-300/30 bg-violet-500/15 text-violet-200 shadow-[0_0_24px_-6px_rgba(139,92,246,0.7)]">
              <Network className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-[15px] font-semibold text-ds-text">Bản đồ tri thức</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-ds-muted">
                Toàn bộ khái niệm như một bầu trời sao — các điều kiện tiên quyết nối nhau, bài đã học sẽ sáng lên.
              </span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-violet-200 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </motion.div>

        {/* ── Module tickets ── */}
        <motion.ul
          className="grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {modules.map((m) => {
            const mp = modulePcts[m.id] ?? 0
            return (
              <motion.li
                key={m.id}
                variants={{ hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }}
              >
                <SpaceMissionCard
                  title={m.titleVi}
                  metaPrimary={`${m.nodes.length} chủ đề`}
                  metaSecondary={`Module ${m.order}`}
                  // Mỗi module đều có đủ 3 tầng → nhãn là số bài, không gán một tầng cho cả module.
                  badge={`${m.nodes.reduce((n, node) => n + Object.values(node.depths).reduce((k, arr) => k + (arr?.length ?? 0), 0), 0)} bài`}
                  progressLabel={mp > 0 ? `${mp}% hoàn thành` : 'Bắt đầu'}
                  href={`/tutorial/${m.id}`}
                  moduleId={m.id}
                  emoji={m.emoji}
                  featured={mp > 0 && mp < 100}
                />
              </motion.li>
            )
          })}
        </motion.ul>
      </main>
    </div>
  )
}
