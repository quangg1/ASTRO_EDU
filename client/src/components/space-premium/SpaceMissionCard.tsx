'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Calendar, Layers } from 'lucide-react'
import { ModuleVisualArt, resolveModuleVisual } from './moduleVisuals'

export type SpaceMissionCardProps = {
  title: string
  metaPrimary?: string
  metaSecondary?: string
  badge?: string
  progressLabel?: string
  href: string
  moduleId?: string
  emoji?: string
  featured?: boolean
  /** @deprecated use moduleId */
  accentOrb?: 'sphere' | 'gear' | 'rock'
}

/**
 * Thẻ "nhiệm vụ" cho module lộ trình (landing + /tutorial hub).
 * v3: mặt tối có tint màu module (thay thẻ sáng cũ) để đồng bộ với toàn app.
 */
export function SpaceMissionCard({
  title,
  metaPrimary,
  metaSecondary,
  badge = 'Cơ chế',
  progressLabel,
  href,
  moduleId = 'intro-scale',
  emoji,
  featured,
}: SpaceMissionCardProps) {
  const visual = resolveModuleVisual(moduleId)
  const reduce = useReducedMotion()
  const rgb = visual.accentRgb

  return (
    <motion.div whileHover={reduce ? undefined : { y: -5 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="h-full">
      <Link
        href={href}
        className="group relative flex h-full min-h-[280px] flex-col overflow-hidden rounded-ds-panel border transition-[border-color,box-shadow] duration-300"
        style={{
          background: `linear-gradient(160deg, rgba(${rgb},0.14) 0%, rgba(17,24,48,0.92) 42%, rgba(7,11,24,0.96) 100%)`,
          borderColor: featured ? `rgba(${rgb},0.5)` : 'rgba(170,190,255,0.1)',
          boxShadow: featured
            ? `0 24px 60px -18px rgba(0,0,0,0.7), 0 0 0 1px rgba(${rgb},0.18), 0 0 48px -12px rgba(${rgb},0.45)`
            : '0 24px 60px -18px rgba(0,0,0,0.7)',
        }}
      >
        {/* viền sáng khi hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ boxShadow: `inset 0 0 0 1px rgba(${rgb},0.45), 0 0 60px -20px rgba(${rgb},0.6)` }}
        />
        {/* vệt sáng chéo */}
        <span
          aria-hidden
          className="pointer-events-none absolute -left-1/4 top-0 h-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent opacity-0 transition-all duration-700 group-hover:left-[90%] group-hover:opacity-100"
        />

        <div className="relative flex flex-1 flex-col p-6 sm:p-7">
          <div className="pr-[118px]">
            <p className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.18em]" style={{ color: visual.accent }}>
              {visual.label}
            </p>
            <h3 className="font-heading text-xl font-semibold leading-snug tracking-tight text-ds-text sm:text-[1.375rem]">
              {title}
            </h3>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ds-muted">
              {metaPrimary ? (
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" aria-hidden />
                  {metaPrimary}
                </span>
              ) : null}
              {metaSecondary ? (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  {metaSecondary}
                </span>
              ) : null}
            </div>
            {badge ? (
              <span
                className="mt-4 inline-flex items-center rounded-full border px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  color: `rgb(${rgb})`,
                  background: `rgba(${rgb},0.12)`,
                  borderColor: `rgba(${rgb},0.35)`,
                }}
              >
                {badge}
              </span>
            ) : null}
          </div>
          <ModuleVisualArt moduleId={moduleId} emoji={emoji} />
        </div>

        <div className="relative flex items-center justify-between border-t border-white/[0.06] px-6 py-4 sm:px-7">
          <span className="text-sm font-medium tabular-nums text-ds-muted transition-colors group-hover:text-ds-text">
            {progressLabel ?? 'Bắt đầu'}
          </span>
          <span
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#04060f] transition-transform duration-300 group-hover:scale-110"
            style={{ background: `rgb(${rgb})`, boxShadow: `0 0 24px -4px rgba(${rgb},0.7)` }}
            aria-hidden
          >
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  )
}
