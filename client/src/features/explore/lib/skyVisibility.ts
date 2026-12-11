/**
 * “Khi nào & ở đâu” cho mục tiêu trên La bàn chòm sao:
 * độ cao/hướng hiện tại, giờ mọc – lên cao nhất – lặn, tháng ngắm đẹp nhất, vùng vĩ độ thấy được.
 */

import {
  Body,
  HourAngle,
  MakeTime,
  Observer,
  SearchHourAngle,
  SearchRiseSet,
  SiderealTime,
} from 'astronomy-engine'
import { computeSunSkyState, equatorialToHorizontalAe } from './skyAstronomy'
import type { SkyObserver } from './skyObserver'
import {
  deviceTimeZone,
  isValidTimeZone,
  zonedParts,
  zonedWallTimeToDate,
} from './skyLocation'

const SIDEREAL_RATE = 1.00273790935
/** Độ cao mọc/lặn của sao (khúc xạ khí quyển ~34′). */
const STAR_HORIZON_ALT_DEG = -0.5667
const RAD = Math.PI / 180

export type SkyVisibilityKind = 'rises' | 'circumpolar' | 'never'

export type SkyTargetVisibility = {
  altDeg: number
  azDeg: number
  directionVi: string
  aboveHorizon: boolean
  kind: SkyVisibilityKind
  /** Lần mọc gần nhất của “lượt” đang xét (đang trên trời → mọc trước đó; dưới → lần mọc tới). */
  riseAt: Date | null
  /** Lên cao nhất (qua kinh tuyến). */
  transitAt: Date | null
  setAt: Date | null
  /** Độ cao cực đại có thể đạt ở vĩ độ này. */
  transitAltDeg: number
}

const DIRECTIONS_VI = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc']

/** Phương vị (0° = Bắc, qua Đông) → 8 hướng tiếng Việt. */
export function directionNameVi(azDeg: number): string {
  const a = ((azDeg % 360) + 360) % 360
  return DIRECTIONS_VI[Math.round(a / 45) % 8]
}

function wrapHours(h: number): number {
  let x = h % 24
  if (x < -12) x += 24
  if (x >= 12) x -= 24
  return x
}

function addHours(at: Date, h: number): Date {
  return new Date(at.getTime() + h * 3600_000)
}

export function maxAltitudeDeg(latDeg: number, decDeg: number): number {
  return 90 - Math.abs(latDeg - decDeg)
}

/** Sao cố định (RA/Dec không đổi trong ngày). */
export function computeFixedTargetVisibility(
  raDeg: number,
  decDeg: number,
  obs: SkyObserver,
): SkyTargetVisibility {
  const hor = equatorialToHorizontalAe(raDeg, decDeg, obs)
  const lat = obs.latDeg * RAD
  const dec = decDeg * RAD
  const transitAltDeg = maxAltitudeDeg(obs.latDeg, decDeg)

  const denom = Math.cos(lat) * Math.cos(dec)
  let kind: SkyVisibilityKind = 'rises'
  let h0Hours = 0
  if (Math.abs(denom) < 1e-9) {
    kind = obs.latDeg * decDeg > 0 ? 'circumpolar' : 'never'
  } else {
    const cosH0 = (Math.sin(STAR_HORIZON_ALT_DEG * RAD) - Math.sin(lat) * Math.sin(dec)) / denom
    if (cosH0 <= -1) kind = 'circumpolar'
    else if (cosH0 >= 1) kind = 'never'
    else h0Hours = (Math.acos(cosH0) / RAD) / 15
  }

  const lstHours = SiderealTime(obs.at) + obs.lonDeg / 15
  const haHours = wrapHours(lstHours - raDeg / 15)

  let transitAt: Date | null = null
  let riseAt: Date | null = null
  let setAt: Date | null = null

  if (kind !== 'never') {
    const upNow = kind === 'rises' && Math.abs(haHours) <= h0Hours
    // Đang trên trời hoặc chưa qua kinh tuyến → lượt hiện tại; ngược lại → lượt kế tiếp.
    const sidToTransit = upNow || haHours <= 0 ? -haHours : 24 - haHours
    transitAt = addHours(obs.at, sidToTransit / SIDEREAL_RATE)
    if (kind === 'rises') {
      riseAt = addHours(transitAt, -h0Hours / SIDEREAL_RATE)
      setAt = addHours(transitAt, h0Hours / SIDEREAL_RATE)
    }
  }

  return {
    altDeg: hor.altDeg,
    azDeg: hor.azDeg,
    directionVi: directionNameVi(hor.azDeg),
    aboveHorizon: hor.altDeg > 0,
    kind,
    riseAt,
    transitAt,
    setAt,
    transitAltDeg,
  }
}

const BODY_BY_TARGET: Record<string, Body> = {
  'planet-sun': Body.Sun,
  'planet-moon': Body.Moon,
  'planet-mercury': Body.Mercury,
  'planet-venus': Body.Venus,
  'planet-mars': Body.Mars,
  'planet-jupiter': Body.Jupiter,
  'planet-saturn': Body.Saturn,
  'planet-uranus': Body.Uranus,
  'planet-neptune': Body.Neptune,
}

export function isSolarSystemSkyTarget(targetId: string): boolean {
  return targetId in BODY_BY_TARGET
}

/** Mặt Trời / Mặt Trăng / hành tinh — mọc/lặn chính xác qua astronomy-engine. */
export function computeBodyVisibility(
  targetId: string,
  raDeg: number,
  decDeg: number,
  obs: SkyObserver,
): SkyTargetVisibility {
  const base = computeFixedTargetVisibility(raDeg, decDeg, obs)
  const body = BODY_BY_TARGET[targetId]
  if (!body) return base
  try {
    const observer = new Observer(obs.latDeg, obs.lonDeg, 0)
    const now = MakeTime(obs.at)
    let riseAt: Date | null = null
    let setAt: Date | null = null
    let transitAt: Date | null = null
    if (base.aboveHorizon) {
      const prevRise = SearchRiseSet(body, observer, +1, now.AddDays(-1.2), 1.2)
      const nextSet = SearchRiseSet(body, observer, -1, now, 1.2)
      riseAt = prevRise?.date ?? null
      setAt = nextSet?.date ?? null
      const ha = HourAngle(body, now, observer)
      const back = ha < 12 ? ha : ha - 24
      transitAt = addHours(obs.at, -back / SIDEREAL_RATE)
    } else {
      const nextRise = SearchRiseSet(body, observer, +1, now, 1.5)
      riseAt = nextRise?.date ?? null
      if (nextRise) {
        const tr = SearchHourAngle(body, observer, 0, nextRise, 1)
        transitAt = tr.time.date
        const nextSet = SearchRiseSet(body, observer, -1, nextRise, 1.2)
        setAt = nextSet?.date ?? null
      }
    }
    const kind: SkyVisibilityKind =
      riseAt || setAt ? 'rises' : base.aboveHorizon ? 'circumpolar' : 'never'
    return { ...base, kind, riseAt, setAt, transitAt }
  } catch {
    return base
  }
}

/**
 * Tháng (1–12) mà mục tiêu đứng cao vào buổi tối (~21h, trời đã tối) tại nơi quan sát.
 * Chỉ dùng cho sao/chòm sao (RA/Dec cố định).
 */
export function bestEveningMonths(raDeg: number, decDeg: number, obs: SkyObserver): number[] {
  const tz = isValidTimeZone(obs.timeZone) ? obs.timeZone : deviceTimeZone()
  const year = zonedParts(obs.at, tz).year
  const peak = maxAltitudeDeg(obs.latDeg, decDeg)
  if (peak <= 0) return []
  // Chòm chỉ lên thấp (vd. Nam Thập Tự nhìn từ Hà Nội) vẫn có “mùa” — hạ ngưỡng theo độ cao cực đại.
  const threshold = peak < 15 ? peak * 0.7 : Math.max(10, Math.min(40, peak * 0.6))
  const out: number[] = []
  for (let m = 1; m <= 12; m++) {
    for (const [hh, mm] of [
      [21, 0],
      [23, 30],
    ] as const) {
      const at = zonedWallTimeToDate(year, m, 15, hh, mm, tz)
      const o = { ...obs, at }
      if (computeSunSkyState(o).altDeg > -8) continue
      if (equatorialToHorizontalAe(raDeg, decDeg, o).altDeg >= threshold) {
        out.push(m)
      }
      break
    }
  }
  return out
}

/** [12,1,2] → "tháng 12 – tháng 2"; nhiều đoạn nối bằng “, ”. */
export function formatMonthRangesVi(months: number[]): string {
  if (!months.length) return ''
  if (months.length === 12) return 'quanh năm'
  const set = new Set(months)
  const prev = (m: number) => (m === 1 ? 12 : m - 1)
  const start = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((m) => set.has(m) && !set.has(prev(m))) ?? 1
  const runs: Array<[number, number]> = []
  let cur: [number, number] | null = null
  for (let i = 0; i < 12; i++) {
    const m = ((start - 1 + i) % 12) + 1
    if (set.has(m)) {
      if (cur) cur[1] = m
      else cur = [m, m]
    } else if (cur) {
      runs.push(cur)
      cur = null
    }
  }
  if (cur) runs.push(cur)
  return runs
    .map(([a, b]) => (a === b ? `tháng ${a}` : `tháng ${a} – tháng ${b}`))
    .join(', ')
}

function latLabelVi(lat: number): string {
  const v = Math.round(Math.abs(lat))
  if (v === 0) return 'xích đạo'
  return `${v}° ${lat > 0 ? 'Bắc' : 'Nam'}`
}

/** Vùng trên Trái Đất thấy được mục tiêu có xích vĩ `decDeg`. */
export function latitudeVisibilityVi(decDeg: number): {
  seenFromVi: string
  neverSetsVi: string | null
} {
  const minLat = decDeg - 90
  const maxLat = decDeg + 90
  let seenFromVi: string
  if (minLat <= -88 && maxLat >= 88) seenFromVi = 'Thấy được từ hầu hết mọi nơi trên Trái Đất.'
  else if (decDeg >= 0)
    seenFromVi = `Thấy được ở mọi nơi phía bắc vĩ tuyến ${latLabelVi(minLat)}.`
  else seenFromVi = `Thấy được ở mọi nơi phía nam vĩ tuyến ${latLabelVi(maxLat)}.`

  let neverSetsVi: string | null = null
  if (Math.abs(decDeg) >= 20) {
    const circLat = 90 - Math.abs(decDeg)
    neverSetsVi =
      decDeg > 0
        ? `Không bao giờ lặn ở phía bắc vĩ tuyến ${latLabelVi(circLat)}.`
        : `Không bao giờ lặn ở phía nam vĩ tuyến ${latLabelVi(-circLat)}.`
  }
  return { seenFromVi, neverSetsVi }
}

/** "HH:mm" theo múi giờ nơi quan sát; thêm “(hôm sau)” / “(hôm qua)” khi khác ngày. */
export function formatSkyClockVi(at: Date | null, obs: SkyObserver): string {
  if (!at) return '—'
  const tz = isValidTimeZone(obs.timeZone) ? obs.timeZone : deviceTimeZone()
  const p = zonedParts(at, tz)
  const ref = zonedParts(obs.at, tz)
  const hhmm = `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`
  const dayDiff = Math.round(
    (Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(ref.year, ref.month - 1, ref.day)) / 86400_000,
  )
  if (dayDiff === 1) return `${hhmm} (mai)`
  if (dayDiff === -1) return `${hhmm} (hôm qua)`
  return hhmm
}

/** Một câu ngắn: “Đang ở hướng Đông Nam, cao 35°” / “Dưới chân trời · mọc lúc 18:40”. */
export function describeVisibilityVi(v: SkyTargetVisibility, obs: SkyObserver): string {
  if (v.kind === 'never') return 'Không bao giờ mọc ở nơi này — hãy thử một địa điểm ở bán cầu khác.'
  if (v.aboveHorizon) {
    const alt = Math.round(v.altDeg)
    const low = alt < 15 ? ' (thấp, gần chân trời)' : alt > 70 ? ' (gần đỉnh đầu)' : ''
    return `Hướng ${v.directionVi}, cao ${alt}°${low}`
  }
  if (v.kind === 'circumpolar') return `Dưới chân trời hướng ${v.directionVi}`
  return `Dưới chân trời · mọc lúc ${formatSkyClockVi(v.riseAt, obs)}`
}
