import { equatorialToHorizontal } from './skyObserver'
import type { SkyObserver } from './skyObserver'
import { nextSunEvent } from './skyAstronomy'
import { directionNameVi } from './skyVisibility'
import { isDeepSkyShowpiece, type DeepSkyEquipment } from './deepSky'
import type { SkyExploreTarget } from './exploreTargets'

/** Khung "đêm nay" để chọn vật thể: từ lúc trời tối (hoặc bây giờ nếu đã tối) tới bình minh. */
export type TonightWindow = { start: Date; end: Date; isNightNow: boolean }

export function tonightWindow(observer: SkyObserver, sunAltNowDeg: number): TonightWindow {
  const now = observer.at
  const isNightNow = sunAltNowDeg < -6
  // Trời còn sáng → bắt đầu ~1 giờ sau hoàng hôn (đủ tối để thấy sao).
  const sunset = isNightNow ? null : nextSunEvent(-1, now, observer.latDeg, observer.lonDeg)
  const start = isNightNow ? now : new Date((sunset ?? new Date(now.getTime() + 6 * 3600_000)).getTime() + 3600_000)
  const sunrise = nextSunEvent(1, start, observer.latDeg, observer.lonDeg)
  const end = sunrise ?? new Date(start.getTime() + 8 * 3600_000)
  return { start, end, isNightNow }
}

/** Thiết bị cần dùng, tính cả ô nhiễm ánh sáng nơi quan sát (Bortle). */
export function deepSkyEquipmentFor(mag: number, bortle = 4): DeepSkyEquipment {
  const eyeLimit = bortle >= 8 ? 2 : bortle >= 6 ? 3.5 : bortle >= 4 ? 4.6 : 5.5
  const binoLimit = bortle >= 8 ? 6 : bortle >= 6 ? 7.5 : 8.5
  if (mag <= eyeLimit) return 'eye'
  if (mag <= binoLimit) return 'binoculars'
  return 'telescope'
}

export type TonightDeepSkyPick = {
  target: SkyExploreTarget
  bestAt: Date
  altDeg: number
  dirVi: string
  equipment: DeepSkyEquipment
}

/**
 * Thiên hà / tinh vân / cụm sao đáng xem nhất đêm nay: lên cao ≥ 30° trong khung tối,
 * ưu tiên vật sáng và vật dễ thấy với thiết bị phổ thông. Chỉ xét buổi tối tới 0 giờ (giờ người ta thật sự ra ngắm).
 */
export function pickTonightDeepSky(
  targets: SkyExploreTarget[],
  observer: SkyObserver,
  win: TonightWindow,
  limit = 6,
): TonightDeepSkyPick[] {
  const evEnd = Math.min(win.end.getTime(), win.start.getTime() + 5 * 3600_000)
  const steps: Date[] = []
  for (let t = win.start.getTime(); t <= evEnd; t += 30 * 60_000) steps.push(new Date(t))
  if (!steps.length) steps.push(win.start)

  const picks: Array<TonightDeepSkyPick & { score: number }> = []
  for (const t of targets) {
    if (!isDeepSkyShowpiece(t) || t.mag == null) continue
    let best: { at: Date; alt: number; az: number } | null = null
    for (const at of steps) {
      const h = equatorialToHorizontal(t.raDeg, t.decDeg, { ...observer, at })
      if (!best || h.altDeg > best.alt) best = { at, alt: h.altDeg, az: h.azDeg }
    }
    if (!best || best.alt < 30) continue
    const equipment = deepSkyEquipmentFor(t.mag, observer.bortle)
    const score = -t.mag + best.alt / 30 + (equipment === 'eye' ? 3 : equipment === 'binoculars' ? 1.5 : 0)
    picks.push({ target: t, bestAt: best.at, altDeg: best.alt, dirVi: directionNameVi(best.az), equipment, score })
  }
  return picks
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score: _score, ...p }) => p)
}

export type TonightRating = { score: number; labelVi: string; tone: 'good' | 'ok' | 'poor'; reasonsVi: string[] }

/** Đêm nay ngắm sao có đáng không — mây, trăng sáng, ô nhiễm ánh sáng. */
export function rateTonight(input: {
  cloudCoverPct?: number | null
  moonIllumPct?: number | null
  bortle?: number
}): TonightRating {
  let score = 100
  const reasons: string[] = []
  const cloud = input.cloudCoverPct
  if (cloud != null) {
    if (cloud >= 80) {
      score -= 60
      reasons.push(`Mây phủ ${Math.round(cloud)}% — khó thấy sao`)
    } else if (cloud >= 40) {
      score -= 30
      reasons.push(`Mây ${Math.round(cloud)}% — chờ khoảng trời quang`)
    } else reasons.push(cloud <= 15 ? 'Trời quang' : `Ít mây (${Math.round(cloud)}%)`)
  }
  const moon = input.moonIllumPct
  if (moon != null) {
    if (moon >= 75) {
      score -= 20
      reasons.push(`Trăng sáng ${Math.round(moon)}% — thiên hà, tinh vân bị mờ`)
    } else if (moon <= 25) reasons.push('Trăng mờ — hợp xem thiên hà, tinh vân')
  }
  const bortle = input.bortle ?? 4
  if (bortle >= 7) {
    score -= 15
    reasons.push('Đèn thành phố sáng — ưu tiên hành tinh, Mặt Trăng, cụm sao sáng')
  } else if (bortle <= 3) reasons.push('Nơi ngắm rất tối')
  score = Math.max(0, Math.min(100, score))
  const tone = score >= 70 ? 'good' : score >= 45 ? 'ok' : 'poor'
  const labelVi = tone === 'good' ? 'Đêm đẹp để ngắm' : tone === 'ok' ? 'Ngắm được' : 'Khó ngắm'
  return { score, labelVi, tone, reasonsVi: reasons }
}
