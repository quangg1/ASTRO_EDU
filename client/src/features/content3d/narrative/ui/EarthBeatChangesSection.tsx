'use client'

import Link from 'next/link'
import { clsx } from 'clsx'
import {
  EARTH_CHANGE_ASPECT_META,
  earthDayClockLabel,
  getEarthStageExplainer,
  moonDistanceKmEstimate,
} from '@/features/content3d/earth/public'
import type { NarrativeBeat } from '@/features/content3d/narrative/types'
import { SectionTitle } from '@/features/content3d/narrative/ui/narrativeDetailShared'

/** Tên hiển thị cho các concept id được dùng trong earthStageChanges (khớp concepts.json). */
const CONCEPT_TITLE_VI: Record<string, string> = {
  precambrian: 'Tiền Cambri',
  paleozoic: 'Đại Cổ Sinh',
  tectonic: 'Kiến tạo',
  tidal_forces: 'Lực thủy triều',
  greenhouse_effect: 'Hiệu ứng nhà kính',
  atmosphere: 'Khí quyển',
  asteroid: 'Tiểu hành tinh',
  impact_melt_spherule: 'Cầu thủy tinh va chạm',
  terrestrial_planet: 'Hành tinh đất đá',
}

const TODAY = { o2: 21, co2: 420, day: 24 }

type Delta = { label: string; from: string; to: string; dir: 'up' | 'down' | 'same' }

function fmt(n: number, digits = 1): string {
  return n.toLocaleString('vi-VN', { maximumFractionDigits: digits })
}

function buildDeltas(beat: NarrativeBeat, prev: NarrativeBeat | null): Delta[] {
  if (!prev) return []
  const out: Delta[] = []
  const e = beat.environment
  const p = prev.environment
  const push = (label: string, a: number | undefined, b: number | undefined, unit: string, digits = 1) => {
    if (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b)) return
    const dir = Math.abs(b - a) < 1e-9 ? 'same' : b > a ? 'up' : 'down'
    out.push({ label, from: `${fmt(a, digits)}${unit}`, to: `${fmt(b, digits)}${unit}`, dir })
  }
  push('O₂', p.o2Percent, e.o2Percent, '%')
  push('CO₂', p.co2Ppm, e.co2Ppm, ' ppm', 0)
  push('Một ngày', p.dayLengthHours, e.dayLengthHours, ' giờ')
  const tPrev = (p.surfaceTempMinC + p.surfaceTempMaxC) / 2
  const tNow = (e.surfaceTempMinC + e.surfaceTempMaxC) / 2
  push('Nhiệt độ TB (ước)', tPrev, tNow, ' °C', 0)
  return out
}

/** Thanh log cho CO₂ (100 → 100.000 ppm) — giá trị cổ đại có thể gấp trăm lần hôm nay. */
function co2LogPct(ppm: number): number {
  const lo = Math.log10(100)
  const hi = Math.log10(100_000)
  const v = Math.log10(Math.max(100, Math.min(100_000, ppm)))
  return ((v - lo) / (hi - lo)) * 100
}

function CompareBar({
  label,
  valueLabel,
  pct,
  todayPct,
  color,
  hint,
}: {
  label: string
  valueLabel: string
  pct: number
  todayPct: number
  color: string
  hint?: string
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[11px]">
        <span className="text-ds-muted">{label}</span>
        <span className="font-mono tabular-nums text-slate-100">{valueLabel}</span>
      </div>
      <div className="relative mt-1 h-1.5 rounded-full bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500"
          style={{ width: `${Math.max(1.5, Math.min(100, pct))}%`, backgroundColor: color }}
        />
        <div
          className="absolute -top-1 -bottom-1 w-px bg-white/80"
          style={{ left: `${todayPct}%` }}
          title="Mức hôm nay"
          aria-hidden
        />
      </div>
      {hint ? <p className="mt-0.5 text-[10px] text-ds-subtle">{hint}</p> : null}
    </div>
  )
}

/**
 * “Điều gì đã thay đổi?” — so với mốc trước + giải thích theo khía cạnh + nối khái niệm.
 * Chỉ dùng cho Trái Đất (stage id khớp earthHistoryData).
 */
export function EarthBeatChangesSection({
  beat,
  prevBeat,
  accent,
}: {
  beat: NarrativeBeat
  prevBeat: NarrativeBeat | null
  accent: string
}) {
  const explainer = getEarthStageExplainer(beat.id)
  const deltas = buildDeltas(beat, prevBeat)
  const o2 = beat.environment.o2Percent
  const co2 = beat.environment.co2Ppm
  const moonKm = moonDistanceKmEstimate(beat.timeMa)

  return (
    <section aria-label="Điều gì đã thay đổi">
      <SectionTitle accent={accent}>Điều gì đã thay đổi?</SectionTitle>
      {explainer ? (
        <p className="text-[12.5px] font-medium leading-snug text-slate-100">{explainer.headlineVi}</p>
      ) : null}

      {deltas.length > 0 && prevBeat ? (
        <div className="mt-2">
          <p className="mb-1 text-[10px] text-ds-subtle">So với mốc trước · {prevBeat.name}</p>
          <ul className="grid grid-cols-2 gap-1.5">
            {deltas.map((d) => (
              <li
                key={d.label}
                className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[10.5px] leading-tight"
              >
                <span className="block text-ds-subtle">{d.label}</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {d.from} <span aria-hidden>→</span>{' '}
                  <span
                    className={clsx(
                      'font-semibold',
                      d.dir === 'up' && 'text-amber-200',
                      d.dir === 'down' && 'text-sky-200',
                      d.dir === 'same' && 'text-slate-300',
                    )}
                  >
                    {d.to}
                  </span>
                  <span className="sr-only">{d.dir === 'up' ? ' (tăng)' : d.dir === 'down' ? ' (giảm)' : ' (không đổi)'}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {(o2 != null || co2 != null) && (
        <div className="mt-3 space-y-2 rounded-lg border border-white/[0.08] bg-black/20 px-2.5 py-2">
          <p className="text-[10px] uppercase tracking-[0.14em] text-ds-subtle">So với hôm nay (vạch trắng)</p>
          {o2 != null ? (
            <CompareBar
              label="Oxy (O₂)"
              valueLabel={`${fmt(o2)}%`}
              pct={(o2 / 35) * 100}
              todayPct={(TODAY.o2 / 35) * 100}
              color={o2 < 5 ? '#f87171' : o2 < 15 ? '#fbbf24' : '#4ade80'}
              hint={o2 < 1 ? 'Gần như không có oxy để thở.' : undefined}
            />
          ) : null}
          {co2 != null && co2 > 0 ? (
            <CompareBar
              label="CO₂ (thang log)"
              valueLabel={`${fmt(co2, 0)} ppm`}
              pct={co2LogPct(co2)}
              todayPct={co2LogPct(TODAY.co2)}
              color={co2 > 2000 ? '#fb923c' : co2 > 600 ? '#fbbf24' : '#38bdf8'}
              hint={co2 > TODAY.co2 * 1.5 ? `≈ ${fmt(co2 / TODAY.co2, 0)}× hôm nay (ước tính).` : undefined}
            />
          ) : null}
        </div>
      )}

      {explainer?.changes.length ? (
        <ul className="mt-3 space-y-2">
          {explainer.changes.map((c, i) => {
            const meta = EARTH_CHANGE_ASPECT_META[c.aspect]
            return (
              <li key={`${c.aspect}-${i}`} className="flex gap-2 text-[12px] leading-snug text-ds-muted">
                <span className="mt-px shrink-0 text-sm" aria-hidden>
                  {meta.icon}
                </span>
                <span>
                  <span className="font-semibold text-slate-200">{meta.labelVi}: </span>
                  {c.textVi}
                </span>
              </li>
            )
          })}
        </ul>
      ) : null}

      {moonKm != null && beat.timeMa > 0 ? (
        <p className="mt-2 text-[11px] text-ds-subtle">
          🌙 Mặt Trăng cách ~{moonKm.toLocaleString('vi-VN')} km (hôm nay 384.400 km; ước từ nhịp trầm tích thủy triều).
        </p>
      ) : null}

      {explainer?.takeawayVi ? (
        <p
          className="mt-3 rounded-lg border px-2.5 py-2 text-[11.5px] leading-snug text-slate-200"
          style={{ borderColor: `${accent}55`, background: `${accent}14` }}
        >
          <span className="font-semibold">Vì sao quan trọng: </span>
          {explainer.takeawayVi}
        </p>
      ) : null}

      {beat.timeMa > 0 ? (
        <p className="mt-2 text-[10.5px] text-ds-subtle" title="Nén 4,567 tỷ năm vào 24 giờ">
          🕐 Nếu lịch sử Trái Đất là một ngày, mốc này lúc{' '}
          <span className="font-mono text-slate-300">{earthDayClockLabel(beat.timeMa)}</span>
        </p>
      ) : null}

      {explainer?.conceptIds?.length ? (
        <div className="mt-3">
          <p className="mb-1 text-[10px] uppercase tracking-[0.14em] text-ds-subtle">Khái niệm liên quan</p>
          <div className="flex flex-wrap gap-1.5">
            {explainer.conceptIds.map((id) => (
              <Link
                key={id}
                href={`/tutorial/knowledge-map?c=${encodeURIComponent(id)}`}
                className="rounded-md border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-slate-200 hover:border-white/30 hover:bg-white/10"
              >
                {CONCEPT_TITLE_VI[id] ?? id}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
