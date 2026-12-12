'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Moon, Sun } from 'lucide-react'
import { ButtonLink, SectionHeader } from '@/design-system'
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

/** Bầu trời buổi tối ở chính nơi đó, chụp từ La bàn chòm sao (public/landing/site-*.webp). */
const SITE_IMAGE: Record<string, string> = Object.fromEntries(FEATURED_IDS.map((id) => [id, `/landing/site-${id}.webp`]))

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
      className="relative overflow-hidden border-t border-white/[0.05] py-24 md:py-32"
      style={{ background: 'linear-gradient(180deg, var(--color-bg-base) 0%, #060c1c 100%)' }}
      aria-labelledby="landing-sites-title"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-sky-500/[0.08] blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-8">
        <SectionHeader
          id="landing-sites-title"
          eyebrow="La bàn chòm sao"
          title="Ngắm sao từ khắp nơi trên Trái Đất"
          description="Cùng một bầu trời nhưng mỗi nơi một góc nhìn: Mây Magellan ở bán cầu Nam, cực quang ở vòng Bắc Cực, hay chỉ vài ngôi sao lọt qua ánh đèn thành phố. Chọn một nơi và xem bầu trời lúc 21:00 tối nay ở đó."
          actions={
            <ButtonLink href="/explore?view=sky" variant="glass" size="lg">
              Tất cả {SKY_OBSERVING_SITES.length} địa điểm
              <ArrowRight />
            </ButtonLink>
          }
        />

        <motion.ul
          className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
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
                  className="ds-lift group flex h-full flex-col overflow-hidden rounded-ds-panel border border-white/[0.07] bg-[linear-gradient(170deg,rgba(17,24,48,0.85),rgba(8,12,26,0.85))] p-6 hover:border-sky-300/30"
                >
                  {SITE_IMAGE[s.id] ? (
                    <div className="pointer-events-none relative -mx-6 -mt-6 mb-5 aspect-[16/9] overflow-hidden">
                      <Image
                        src={SITE_IMAGE[s.id]}
                        alt={`Bầu trời buổi tối ở ${s.nameVi} trên La bàn chòm sao`}
                        fill
                        unoptimized
                        sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[rgb(12,17,36)] to-transparent" />
                    </div>
                  ) : null}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-semibold leading-snug text-ds-text">{s.nameVi}</h3>
                      <p className="truncate text-xs text-ds-subtle">
                        {s.regionVi}
                        {s.elevationM && s.elevationM >= 1000
                          ? ` · ${s.elevationM.toLocaleString('vi-VN')} m`
                          : ''}
                      </p>
                    </div>
                    <span
                      className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] tabular-nums text-ds-muted"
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
                  <p className="mt-3 text-sm leading-relaxed text-ds-muted">{s.blurbVi}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONE[bortleTone(s.bortle)]}`}
                    >
                      Bortle {s.bortle} · {bortleLabelVi(s.bortle)}
                    </span>
                    {s.tagsVi.slice(0, 2).map((t) => (
                      <span key={t} className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-ds-muted">
                        {t}
                      </span>
                    ))}
                  </div>
                  <span className="mt-auto flex items-center gap-1 pt-5 text-sm font-semibold text-ds-accent group-hover:text-ds-text">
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
