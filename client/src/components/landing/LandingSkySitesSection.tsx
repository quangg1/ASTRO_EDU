'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Globe2, Moon, Sun } from 'lucide-react'
import {
  SKY_OBSERVING_SITES,
  bortleLabelVi,
  bortleTone,
  computeSunSkyState,
  formatObserverTimeParam,
  skyLocationFromSite,
  skyObserverFromLocation,
  skyTimeForPreset,
  type SkyObservingSite,
} from '@/features/explore/public'

const FEATURED_IDS = ['condao', 'dalat', 'atacama', 'maunakea', 'tromso', 'aoraki']

const TONE: Record<ReturnType<typeof bortleTone>, string> = {
  dark: 'text-emerald-200 border-emerald-400/30 bg-emerald-500/10',
  mid: 'text-amber-200 border-amber-400/30 bg-amber-500/10',
  bright: 'text-rose-200 border-rose-400/30 bg-rose-500/10',
}

type LiveInfo = { clock: string; night: boolean; href: string }

function siteHref(site: SkyObservingSite, now: Date | null): string {
  const p = new URLSearchParams({ view: 'sky', site: site.id })
  if (site.suggestedTargetId) p.set('target', site.suggestedTargetId)
  if (now) p.set('time', formatObserverTimeParam(skyTimeForPreset('evening', now, site.timeZone)))
  return `/explore?${p.toString()}`
}

export function LandingSkySitesSection() {
  const sites = FEATURED_IDS.map((id) => SKY_OBSERVING_SITES.find((s) => s.id === id)).filter(
    (s): s is SkyObservingSite => Boolean(s),
  )
  /** Giờ địa phương & ngày/đêm chỉ tính sau mount — tránh lệch SSR. */
  const [live, setLive] = useState<Record<string, LiveInfo>>({})

  useEffect(() => {
    const now = new Date()
    const out: Record<string, LiveInfo> = {}
    for (const s of sites) {
      const obs = skyObserverFromLocation(skyLocationFromSite(s), now)
      out[s.id] = {
        clock: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: s.timeZone }),
        night: computeSunSkyState(obs).altDeg < -6,
        href: siteHref(s, now),
      }
    }
    setLive(out)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section
      id="sky-sites"
      className="relative overflow-hidden border-t border-white/[0.06] py-20 md:py-28"
      style={{ background: 'linear-gradient(180deg, var(--sp-bg, #05070d) 0%, #060b18 100%)' }}
      aria-labelledby="landing-sites-title"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-sky-500/[0.07] blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
              <Globe2 className="h-3.5 w-3.5" />
              La bàn chòm sao
            </p>
            <h2
              id="landing-sites-title"
              className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl md:text-5xl"
            >
              Ngắm sao từ khắp nơi trên Trái Đất
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/55">
              Cùng một bầu trời nhưng mỗi nơi một góc nhìn: Mây Magellan ở bán cầu Nam, cực quang ở vòng Bắc
              Cực, hay chỉ vài ngôi sao lọt qua ánh đèn thành phố. Chọn một nơi và xem bầu trời lúc 21:00 tối
              nay ở đó.
            </p>
          </div>
          <Link
            href="/explore?view=sky"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-white/15 px-5 py-2.5 text-sm text-white/85 transition hover:border-white/35 hover:text-white md:self-auto"
          >
            Tất cả {SKY_OBSERVING_SITES.length} địa điểm
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <motion.ul
          className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
        >
          {sites.map((s) => {
            const info = live[s.id]
            return (
              <motion.li
                key={s.id}
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
                }}
              >
                <Link
                  href={info?.href ?? siteHref(s, null)}
                  className="group flex h-full flex-col rounded-3xl border border-white/[0.08] bg-[#070c18]/80 p-5 transition hover:-translate-y-0.5 hover:border-sky-300/30 hover:bg-[#0a1122]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold leading-snug text-white">{s.nameVi}</h3>
                      <p className="truncate text-xs text-white/45">
                        {s.regionVi}
                        {s.elevationM && s.elevationM >= 1000
                          ? ` · ${s.elevationM.toLocaleString('vi-VN')} m`
                          : ''}
                      </p>
                    </div>
                    <span
                      className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] tabular-nums text-white/60"
                      title={info ? (info.night ? 'Ở đó đang là đêm' : 'Ở đó trời đang sáng') : undefined}
                    >
                      {info ? (
                        info.night ? (
                          <Moon className="h-3 w-3 text-indigo-300" />
                        ) : (
                          <Sun className="h-3 w-3 text-amber-300" />
                        )
                      ) : null}
                      {info?.clock ?? '--:--'}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-white/55">{s.blurbVi}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONE[bortleTone(s.bortle)]}`}
                    >
                      Bortle {s.bortle} · {bortleLabelVi(s.bortle)}
                    </span>
                    {s.tagsVi.slice(0, 2).map((t) => (
                      <span key={t} className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-white/60">
                        {t}
                      </span>
                    ))}
                  </div>
                  <span className="mt-auto flex items-center gap-1 pt-5 text-sm font-semibold text-sky-200/90 group-hover:text-sky-100">
                    Xem bầu trời ở đây
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </motion.li>
            )
          })}
        </motion.ul>
      </div>
    </section>
  )
}
