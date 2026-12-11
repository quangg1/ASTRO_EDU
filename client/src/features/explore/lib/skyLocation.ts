/**
 * Nơi quan sát cho La bàn chòm sao: preset / vị trí của tôi / tọa độ tự nhập.
 * URL: `?site=` (preset) + `lat`, `lon`, `bortle`, `tz`. Lưu lựa chọn gần nhất vào localStorage.
 */

import {
  DEFAULT_SKY_OBSERVING_SITE_ID,
  findSkyObservingSiteNear,
  getSkyObservingSite,
  type SkyObservingSite,
} from '../data/skyObservingSites'
import type { SkyLightPollution } from './skyStarStyle'

export type SkyLocationSource = 'preset' | 'geo' | 'custom' | 'default'

export type SkyLocation = {
  siteId: string | null
  /** Tên hiển thị — null khi chỉ có tọa độ. */
  name: string | null
  latDeg: number
  lonDeg: number
  timeZone: string
  /** 1–9 — có thể khác preset nếu người dùng kéo thanh Bortle. */
  bortle: number
  source: SkyLocationSource
}

export const SKY_LOCATION_STORAGE_KEY = 'cosmo.sky.location.v1'

/** Link cũ chỉ có lat/lon (không bortle) trước đây hiển thị như trời tối. */
const DEFAULT_CUSTOM_BORTLE = 3

/* ───────────────────────── Bortle ───────────────────────── */

/** Cấp sao giới hạn mắt thường (NELM) theo thang Bortle — làm tròn cho mô phỏng. */
const BORTLE_MAG_LIMIT: Record<number, number> = {
  1: 7.0,
  2: 6.8,
  3: 6.5,
  4: 6.0,
  5: 5.5,
  6: 5.0,
  7: 4.6,
  8: 4.2,
  9: 3.8,
}

const BORTLE_LABEL_VI: Record<number, string> = {
  1: 'Trời tối hoàn hảo',
  2: 'Trời rất tối',
  3: 'Nông thôn',
  4: 'Ven nông thôn',
  5: 'Ngoại ô',
  6: 'Ngoại ô sáng đèn',
  7: 'Giáp ranh đô thị',
  8: 'Thành phố',
  9: 'Trung tâm đô thị',
}

export function clampBortle(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_CUSTOM_BORTLE
  return Math.max(1, Math.min(9, Math.round(n)))
}

export function bortleToMagLimit(bortle: number): number {
  return BORTLE_MAG_LIMIT[clampBortle(bortle)]
}

export function bortleToLightPollution(bortle: number): SkyLightPollution {
  const b = clampBortle(bortle)
  if (b <= 3) return 'dark'
  if (b <= 6) return 'suburban'
  return 'urban'
}

export function bortleLabelVi(bortle: number): string {
  return BORTLE_LABEL_VI[clampBortle(bortle)]
}

/** 1 = Ngân Hà rõ, 0 = không thấy (đô thị). */
export function milkyWayVisibilityForBortle(bortle: number): number {
  const b = clampBortle(bortle)
  if (b <= 3) return 1
  if (b === 4) return 0.75
  if (b === 5) return 0.45
  if (b === 6) return 0.2
  return 0
}

/** Tailwind-friendly tone cho badge Bortle. */
export function bortleTone(bortle: number): 'dark' | 'mid' | 'bright' {
  const b = clampBortle(bortle)
  if (b <= 3) return 'dark'
  if (b <= 6) return 'mid'
  return 'bright'
}

/** `?bortle=1..9` hoặc `?pollution=dark|suburban|urban` (tương thích cũ). */
export function parseBortleParam(
  params: { get: (k: string) => string | null },
): number | null {
  const raw = params.get('bortle')
  if (raw != null && /^\s*[1-9]\s*$/.test(raw)) return clampBortle(Number(raw))
  const pollution = (params.get('pollution') ?? '').toLowerCase()
  if (pollution === 'dark') return 2
  if (pollution === 'suburban') return 5
  if (pollution === 'urban' || pollution === 'city') return 8
  return null
}

/* ───────────────────────── Time zone ───────────────────────── */

const tzValidCache = new Map<string, boolean>()

export function isValidTimeZone(tz: string | null | undefined): tz is string {
  const s = String(tz ?? '').trim()
  if (!s) return false
  const hit = tzValidCache.get(s)
  if (hit != null) return hit
  let ok = false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: s })
    ok = true
  } catch {
    ok = false
  }
  tzValidCache.set(s, ok)
  return ok
}

/** Ước lượng múi giờ từ kinh độ (tọa độ tự nhập) — `Etc/GMT-7` = UTC+7. */
export function estimateTimeZoneFromLon(lonDeg: number): string {
  const h = Math.max(-12, Math.min(14, Math.round(lonDeg / 15)))
  if (h === 0) return 'UTC'
  return h > 0 ? `Etc/GMT-${h}` : `Etc/GMT+${-h}`
}

export function deviceTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    return isValidTimeZone(tz) ? tz : 'UTC'
  } catch {
    return 'UTC'
  }
}

export type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = partsFormatterCache.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    partsFormatterCache.set(tz, f)
  }
  return f
}

/** Giờ địa phương (theo tz) của một thời điểm tuyệt đối. */
export function zonedParts(at: Date, timeZone: string): ZonedParts {
  const tz = isValidTimeZone(timeZone) ? timeZone : 'UTC'
  const out: Record<string, number> = {}
  for (const p of partsFormatter(tz).formatToParts(at)) {
    if (p.type !== 'literal') out[p.type] = Number(p.value)
  }
  return {
    year: out.year,
    month: out.month,
    day: out.day,
    hour: out.hour === 24 ? 0 : out.hour,
    minute: out.minute,
    second: out.second,
  }
}

/** Độ lệch (phút) của tz so với UTC tại thời điểm `at` — VN = +420. */
export function timeZoneOffsetMinutes(at: Date, timeZone: string): number {
  const p = zonedParts(at, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000)
}

/** Giờ tường (wall clock) trong tz → Date tuyệt đối. */
export function zonedWallTimeToDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0)
  let at = new Date(guess - timeZoneOffsetMinutes(new Date(guess), timeZone) * 60000)
  // Lần 2 — đúng cả khi qua mốc đổi giờ mùa hè.
  at = new Date(guess - timeZoneOffsetMinutes(at, timeZone) * 60000)
  return at
}

export function formatUtcOffsetLabel(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '−'
  const abs = Math.abs(minutes)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`
}

/* ───────────────────────── Location ───────────────────────── */

export function skyLocationFromSite(
  site: SkyObservingSite,
  overrides: Partial<Pick<SkyLocation, 'bortle' | 'source'>> = {},
): SkyLocation {
  return {
    siteId: site.id,
    name: site.nameVi,
    latDeg: site.latDeg,
    lonDeg: site.lonDeg,
    timeZone: site.timeZone,
    bortle: clampBortle(overrides.bortle ?? site.bortle),
    source: overrides.source ?? 'preset',
  }
}

export function defaultSkyLocation(): SkyLocation {
  const site = getSkyObservingSite(DEFAULT_SKY_OBSERVING_SITE_ID)!
  return skyLocationFromSite(site, { source: 'default' })
}

export function customSkyLocation(input: {
  latDeg: number
  lonDeg: number
  bortle?: number
  timeZone?: string | null
  name?: string | null
  source?: Extract<SkyLocationSource, 'geo' | 'custom'>
}): SkyLocation {
  const latDeg = Math.max(-90, Math.min(90, input.latDeg))
  let lonDeg = input.lonDeg
  if (lonDeg > 180 || lonDeg < -180) lonDeg = ((((lonDeg + 180) % 360) + 360) % 360) - 180
  return {
    siteId: null,
    name: input.name?.trim() || null,
    latDeg,
    lonDeg,
    timeZone: isValidTimeZone(input.timeZone) ? input.timeZone : estimateTimeZoneFromLon(lonDeg),
    bortle: clampBortle(input.bortle ?? DEFAULT_CUSTOM_BORTLE),
    source: input.source ?? 'custom',
  }
}

type ParamsLike = { get: (k: string) => string | null }

function parseLatLon(params: ParamsLike): { lat: number; lon: number } | null {
  const latRaw = params.get('lat')
  const lonRaw = params.get('lon')
  if (latRaw == null || lonRaw == null || latRaw === '' || lonRaw === '') return null
  const lat = Number(latRaw)
  const lon = Number(lonRaw)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  return { lat: Math.max(-90, Math.min(90, lat)), lon }
}

/** URL có thông tin nơi quan sát (`site` hợp lệ hoặc `lat`+`lon`)? */
export function hasSkyLocationParams(params: ParamsLike): boolean {
  return Boolean(getSkyObservingSite(params.get('site')) || parseLatLon(params))
}

/**
 * Nơi quan sát từ URL — null nếu URL không có `site`/`lat`/`lon`.
 * `lat`/`lon` khớp preset (±0.05°) được nhận là preset (giữ tên + múi giờ).
 */
export function resolveSkyLocationFromParams(params: ParamsLike): SkyLocation | null {
  const bortleParam = parseBortleParam(params)
  const site = getSkyObservingSite(params.get('site'))
  const ll = parseLatLon(params)

  if (site && (!ll || (Math.abs(ll.lat - site.latDeg) < 0.05 && Math.abs(ll.lon - site.lonDeg) < 0.05))) {
    return skyLocationFromSite(site, { bortle: bortleParam ?? site.bortle })
  }
  if (!ll) return null

  const near = site ? null : findSkyObservingSiteNear(ll.lat, ll.lon)
  if (near) return skyLocationFromSite(near, { bortle: bortleParam ?? near.bortle })

  return customSkyLocation({
    latDeg: ll.lat,
    lonDeg: ll.lon,
    bortle: bortleParam ?? DEFAULT_CUSTOM_BORTLE,
    timeZone: params.get('tz'),
  })
}

/** Múi giờ của nơi quan sát trong URL, mặc định múi giờ thiết bị. */
export function resolveObserverTimeZoneFromParams(params: ParamsLike): string {
  return resolveSkyLocationFromParams(params)?.timeZone ?? deviceTimeZone()
}

/** Tham số URL đại diện cho nơi quan sát. */
export function skyLocationToParams(loc: SkyLocation): Record<string, string> {
  const out: Record<string, string> = {
    lat: String(Number(loc.latDeg.toFixed(4))),
    lon: String(Number(loc.lonDeg.toFixed(4))),
    bortle: String(clampBortle(loc.bortle)),
  }
  if (loc.siteId) out.site = loc.siteId
  else out.tz = loc.timeZone
  return out
}

/** Các key URL thuộc nơi quan sát — xoá trước khi ghi nơi mới. */
export const SKY_LOCATION_PARAM_KEYS = ['site', 'lat', 'lon', 'bortle', 'pollution', 'tz'] as const

export function sameSkyLocationCoords(a: SkyLocation, b: SkyLocation): boolean {
  return Math.abs(a.latDeg - b.latDeg) < 0.0005 && Math.abs(a.lonDeg - b.lonDeg) < 0.0005
}

export function loadStoredSkyLocation(): SkyLocation | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SKY_LOCATION_STORAGE_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<SkyLocation>
    if (!Number.isFinite(v.latDeg) || !Number.isFinite(v.lonDeg)) return null
    const site = getSkyObservingSite(v.siteId ?? null)
    if (site) return skyLocationFromSite(site, { bortle: v.bortle ?? site.bortle })
    return customSkyLocation({
      latDeg: Number(v.latDeg),
      lonDeg: Number(v.lonDeg),
      bortle: v.bortle,
      timeZone: v.timeZone,
      name: v.name,
      source: v.source === 'geo' ? 'geo' : 'custom',
    })
  } catch {
    return null
  }
}

export function saveSkyLocation(loc: SkyLocation): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SKY_LOCATION_STORAGE_KEY, JSON.stringify(loc))
  } catch {
    /* private mode / quota — bỏ qua */
  }
}

export function formatLatLonVi(latDeg: number, lonDeg: number): string {
  const ns = latDeg >= 0 ? 'B' : 'N'
  const ew = lonDeg >= 0 ? 'Đ' : 'T'
  return `${Math.abs(latDeg).toFixed(1)}°${ns} · ${Math.abs(lonDeg).toFixed(1)}°${ew}`
}

export function skyLocationDisplayName(loc: SkyLocation): string {
  if (loc.name) return loc.name
  if (loc.source === 'geo') return 'Vị trí của tôi'
  return formatLatLonVi(loc.latDeg, loc.lonDeg)
}
