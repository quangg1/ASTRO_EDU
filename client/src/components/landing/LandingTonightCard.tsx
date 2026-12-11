'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, MoonStar } from 'lucide-react'
import {
  CONSTELLATION_NAME_VI,
  computeSkyEphemerisBodies,
  defaultSkyLocation,
  directionNameVi,
  equatorialToHorizontal,
  formatObserverTimeParam,
  loadStoredSkyLocation,
  skyLocationDisplayName,
  skyLocationToParams,
  skyObserverFromLocation,
  skyTimeForPreset,
} from '@/features/explore/public'

const BODY_NAME_VI: Record<string, string> = {
  'planet-moon': 'Mặt Trăng',
  'planet-venus': 'Sao Kim',
  'planet-jupiter': 'Sao Mộc',
  'planet-mars': 'Sao Hỏa',
  'planet-saturn': 'Sao Thổ',
  'planet-mercury': 'Sao Thủy',
}

/** Tâm gần đúng (RA/Dec, độ) của vài chòm dễ nhận — đủ để gợi ý “chòm nổi bật tối nay”. */
const BRIGHT_CONSTELLATIONS: Array<{ slug: string; raDeg: number; decDeg: number }> = [
  { slug: 'orion', raDeg: 84, decDeg: 3 },
  { slug: 'scorpius', raDeg: 253, decDeg: -30 },
  { slug: 'cygnus', raDeg: 305, decDeg: 42 },
  { slug: 'leo', raDeg: 160, decDeg: 15 },
  { slug: 'ursa-major', raDeg: 170, decDeg: 55 },
  { slug: 'crux', raDeg: 187, decDeg: -60 },
  { slug: 'cassiopeia', raDeg: 15, decDeg: 61 },
  { slug: 'pegasus', raDeg: 345, decDeg: 20 },
  { slug: 'taurus', raDeg: 65, decDeg: 16 },
  { slug: 'sagittarius', raDeg: 285, decDeg: -28 },
  { slug: 'gemini', raDeg: 110, decDeg: 23 },
  { slug: 'lyra', raDeg: 283, decDeg: 36 },
  { slug: 'canis-major', raDeg: 105, decDeg: -22 },
  { slug: 'bootes', raDeg: 218, decDeg: 30 },
]

type Tonight = {
  place: string
  bodies: Array<{ id: string; name: string; dir: string; alt: number }>
  constellation: { slug: string; name: string; dir: string; alt: number } | null
  href: string
}

function computeTonight(): Tonight {
  const loc = loadStoredSkyLocation() ?? defaultSkyLocation()
  const at = skyTimeForPreset('evening', new Date(), loc.timeZone)
  const obs = skyObserverFromLocation(loc, at)

  const bodies = computeSkyEphemerisBodies(at)
    .filter((b) => b.id in BODY_NAME_VI)
    .map((b) => {
      const h = equatorialToHorizontal(b.raDeg, b.decDeg, obs)
      return { id: b.id, name: BODY_NAME_VI[b.id], dir: directionNameVi(h.azDeg), alt: h.altDeg }
    })
    .filter((b) => b.alt > 8)
    .sort((a, b) => b.alt - a.alt)
    .slice(0, 3)

  const best = BRIGHT_CONSTELLATIONS.map((c) => {
    const h = equatorialToHorizontal(c.raDeg, c.decDeg, obs)
    return { ...c, alt: h.altDeg, dir: directionNameVi(h.azDeg) }
  }).sort((a, b) => b.alt - a.alt)[0]

  const constellation =
    best && best.alt > 15
      ? { slug: best.slug, name: CONSTELLATION_NAME_VI[best.slug] ?? best.slug, dir: best.dir, alt: best.alt }
      : null

  const params = new URLSearchParams({ view: 'sky', ...skyLocationToParams(loc) })
  if (constellation) params.set('target', `constellation-western-${constellation.slug}`)
  params.set('time', formatObserverTimeParam(at))

  return { place: skyLocationDisplayName(loc), bodies, constellation, href: `/explore?${params.toString()}` }
}

/** “Tối nay (21:00) ở … có gì?” — tính ngay trên máy, không cần API. */
export function LandingTonightCard() {
  const [tonight, setTonight] = useState<Tonight | null>(null)

  useEffect(() => {
    try {
      setTonight(computeTonight())
    } catch {
      setTonight(null)
    }
  }, [])

  return (
    <div className="ds-glass-strong ds-hairline rounded-2xl p-4 sm:p-5">
      <p className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-ds-accent">
        <MoonStar className="h-3.5 w-3.5" />
        21:00 tối nay {tonight ? `· ${tonight.place}` : ''}
      </p>
      {tonight ? (
        <>
          <ul className="mt-2.5 space-y-1.5">
            {tonight.constellation ? (
              <li className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-ds-text">Chòm {tonight.constellation.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-ds-subtle">
                  hướng {tonight.constellation.dir} · {Math.round(tonight.constellation.alt)}°
                </span>
              </li>
            ) : null}
            {tonight.bodies.map((b) => (
              <li key={b.id} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-ds-text/90">{b.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-ds-subtle">
                  hướng {b.dir} · {Math.round(b.alt)}°
                </span>
              </li>
            ))}
            {!tonight.constellation && !tonight.bodies.length ? (
              <li className="text-xs text-white/50">Mở la bàn để xem bầu trời tối nay.</li>
            ) : null}
          </ul>
          <Link
            href={tonight.href}
            className="group mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ds-accent hover:text-ds-text"
          >
            Mở la bàn chòm sao
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </>
      ) : (
        <div className="mt-3 space-y-2" aria-hidden>
          <div className="ds-skeleton h-3 w-3/4" />
          <div className="ds-skeleton h-3 w-1/2" />
          <div className="ds-skeleton h-3 w-2/3" />
        </div>
      )}
    </div>
  )
}
