/** Observer location & time — Alt/Az qua astronomy-engine. */

import { equatorialToHorizontalAe, nextSunEvent } from './skyAstronomy'
import type { SkyLightPollution } from './skyStarStyle'
import {
  bortleToLightPollution,
  bortleToMagLimit,
  defaultSkyLocation,
  deviceTimeZone,
  isValidTimeZone,
  parseBortleParam,
  resolveSkyLocationFromParams,
  skyLocationDisplayName,
  zonedParts,
  zonedWallTimeToDate,
  type SkyLocation,
} from './skyLocation'

export type { SkyLightPollution }

export type SkyObserver = {
  latDeg: number
  lonDeg: number
  at: Date
  /** `?pollution=dark|suburban|urban` — giới hạn cấp sao hiển thị. */
  lightPollution: SkyLightPollution
  /** Cấp sao tối đa (≈7 trời tối hoàn hảo, ≈3.8 trung tâm đô thị) — suy từ Bortle. */
  magLimit: number
  /** IANA time zone của nơi quan sát — đồng hồ HUD, preset Sáng/Chiều/Tối. */
  timeZone?: string
  /** Thang Bortle 1–9. */
  bortle?: number
  /** Preset trong `SKY_OBSERVING_SITES` (null = tọa độ tự do). */
  siteId?: string | null
  /** Tên nơi quan sát để hiển thị. */
  placeName?: string
}

/** Thời điểm quan sát mặc định khi không có `?time=` — giờ thực trên máy người dùng. */
export function defaultSkyObserverTime(): Date {
  return new Date()
}

/**
 * Parse `?time=` — query string đổi `+07:00` thành khoảng trắng (`…00 07:00`).
 * Chuẩn hóa trước khi `new Date()` để URL `time=2026-06-02T07:00:00+07:00` hoạt động.
 */
/** Chuỗi `?time=` sau khi URLSearchParams decode — `+07:00` thường thành khoảng trắng. */
export function normalizeObserverTimeParamString(timeRaw: string): string {
  let s = String(timeRaw).trim()
  if (!s) return s
  try {
    s = decodeURIComponent(s)
  } catch {
    /* giữ nguyên */
  }
  s = s.replace(/%2B/gi, '+')
  if (/T\d{2}:\d{2}(:\d{2}(?:\.\d+)?)? \d{2}:\d{2}$/.test(s)) {
    s = s.replace(/ (\d{2}:\d{2})$/, '+$1')
  }
  return s
}

export function parseObserverTimeParam(timeRaw: string | null | undefined): Date | null {
  const raw = String(timeRaw ?? '').trim()
  if (!raw) return null

  const s = normalizeObserverTimeParamString(raw)
  const parsed = new Date(s)
  if (!Number.isNaN(parsed.getTime())) return parsed

  return null
}

/** `?time=` có nghĩa người dùng / sự kiện lịch ghim thời điểm — không tick live. */
export function isObserverTimePinned(
  params: URLSearchParams | { get: (k: string) => string | null },
): boolean {
  return parseObserverTimeParam(params.get('time')) != null
}

/** Ghi `?time=` an toàn — ISO UTC, không dùng `+` offset (tránh query đổi `+` → space). */
export function formatObserverTimeParam(at: Date): string {
  return at.toISOString()
}

/** Preset thời gian quan sát trên La bàn chòm sao. */
export type SkyTimePreset = 'live' | 'morning' | 'afternoon' | 'evening'

/** Giờ dự phòng khi không biết toạ độ / không có mọc–lặn (vùng cực). */
const SKY_TIME_PRESET_HOURS: Record<Exclude<SkyTimePreset, 'live'>, number> = {
  morning: 8,
  afternoon: 14,
  evening: 21,
}

/** Sáng = mặt trời mọc + 90 phút (đã sáng hẳn, Mặt Trời ~15–20°); Tối = muộn hơn lặn + 90 phút. */
const MORNING_AFTER_SUNRISE_MS = 90 * 60 * 1000
const EVENING_AFTER_SUNSET_MS = 90 * 60 * 1000

/**
 * Giờ địa phương cho preset sáng / chiều / tối — theo múi giờ nơi quan sát
 * (mặc định múi giờ thiết bị).
 */
export function skyTimeForPreset(
  preset: Exclude<SkyTimePreset, 'live'>,
  now = new Date(),
  timeZone?: string | null,
  /** Có toạ độ → Sáng/Tối tính theo mặt trời mọc/lặn thật ở nơi ngắm (không gán cứng 6:00). */
  place?: { latDeg: number; lonDeg: number } | null,
): Date {
  const tz = isValidTimeZone(timeZone) ? timeZone : deviceTimeZone()
  const p = zonedParts(now, tz)
  let { year, month, day } = p
  if (preset === 'evening' && p.hour < 5) {
    const prev = new Date(Date.UTC(year, month - 1, day - 1))
    year = prev.getUTCFullYear()
    month = prev.getUTCMonth() + 1
    day = prev.getUTCDate()
  }
  const fallback = zonedWallTimeToDate(year, month, day, SKY_TIME_PRESET_HOURS[preset], 0, tz)
  if (!place || !Number.isFinite(place.latDeg) || !Number.isFinite(place.lonDeg)) return fallback

  const localMidnight = zonedWallTimeToDate(year, month, day, 0, 0, tz)
  if (preset === 'morning') {
    const rise = nextSunEvent(1, localMidnight, place.latDeg, place.lonDeg)
    return rise ? new Date(rise.getTime() + MORNING_AFTER_SUNRISE_MS) : fallback
  }
  if (preset === 'evening') {
    const noon = zonedWallTimeToDate(year, month, day, 12, 0, tz)
    const set = nextSunEvent(-1, noon, place.latDeg, place.lonDeg)
    if (!set) return fallback
    const dark = new Date(set.getTime() + EVENING_AFTER_SUNSET_MS)
    return dark.getTime() > fallback.getTime() ? dark : fallback
  }
  return fallback
}

/** @deprecated Dùng `skyTimeForPreset('evening')`. */
export function tonightSkyObserverTime(now = new Date()): Date {
  return skyTimeForPreset('evening', now)
}

/** Preset đang active từ `?time=` — dùng highlight segment UI. */
export function resolveSkyTimePreset(
  params: URLSearchParams | { get: (k: string) => string | null },
): SkyTimePreset {
  if (!isObserverTimePinned(params)) return 'live'
  const at = parseObserverTimeParam(params.get('time'))
  if (!at) return 'live'

  const tz = resolveSkyLocationFromParams(params)?.timeZone ?? deviceTimeZone()
  const local = zonedParts(at, tz)
  const mins = local.hour * 60 + local.minute
  for (const preset of ['morning', 'afternoon', 'evening'] as const) {
    const target = SKY_TIME_PRESET_HOURS[preset] * 60
    if (Math.abs(mins - target) <= 60) return preset
  }

  const h = local.hour
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 17) return 'afternoon'
  return 'evening'
}

/** Ghép nơi quan sát (preset / tọa độ) + thời điểm thành `SkyObserver`. */
export function skyObserverFromLocation(loc: SkyLocation, at: Date): SkyObserver {
  return {
    latDeg: loc.latDeg,
    lonDeg: loc.lonDeg,
    at,
    lightPollution: bortleToLightPollution(loc.bortle),
    magLimit: bortleToMagLimit(loc.bortle),
    timeZone: loc.timeZone,
    bortle: loc.bortle,
    siteId: loc.siteId,
    placeName: skyLocationDisplayName(loc),
  }
}

/**
 * `?site=` / `?lat=&lon=` / `?bortle=` / `?tz=` / `?time=` → observer.
 * Khi URL không có nơi quan sát: dùng `fallbackLocation` (localStorage) rồi tới TP.HCM.
 */
export function parseSkyObserverFromSearchParams(
  params: URLSearchParams | { get: (k: string) => string | null },
  fallbackLocation?: SkyLocation | null,
): SkyObserver {
  let loc = resolveSkyLocationFromParams(params) ?? fallbackLocation ?? defaultSkyLocation()
  if (!resolveSkyLocationFromParams(params)) {
    const bortle = parseBortleParam(params)
    if (bortle != null) loc = { ...loc, bortle }
  }

  let at = defaultSkyObserverTime()
  const parsedAt = parseObserverTimeParam(params.get('time'))
  if (parsedAt) at = parsedAt

  return skyObserverFromLocation(loc, at)
}

/** Tên nơi quan sát (preset) hoặc tọa độ ngắn. */
export function formatObserverPlaceLabel(obs: SkyObserver): string {
  return obs.placeName?.trim() || formatObserverLocationShort(obs)
}

export function formatObserverLocationShort(obs: SkyObserver): string {
  const lat = obs.latDeg
  const ns = lat >= 0 ? 'N' : 'S'
  const lon = obs.lonDeg
  const ew = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(1)}°${ns} · ${Math.abs(lon).toFixed(1)}°${ew}`
}

export type HorizontalCoords = { altRad: number; azRad: number; altDeg: number; azDeg: number }

/** Equatorial RA/Dec (degrees) → altitude & azimuth (radians, az from north through east). */
export function equatorialToHorizontal(
  raDeg: number,
  decDeg: number,
  obs: SkyObserver,
): HorizontalCoords {
  return equatorialToHorizontalAe(raDeg, decDeg, obs)
}

/** Alt/az (rad) → scene unit vector: Y = zenith, X = east, Z = south (az=0 north → -Z). */
export function horizontalToUnitVector(altRad: number, azRad: number): [number, number, number] {
  const cosAlt = Math.cos(altRad)
  const x = cosAlt * Math.sin(azRad)
  const y = Math.sin(altRad)
  const z = -cosAlt * Math.cos(azRad)
  return [x, y, z]
}

/** Hướng trên celestial sphere — alt âm vẫn hợp lệ (all-sky / Stellarium). */
export function equatorialToSceneVector(
  raDeg: number,
  decDeg: number,
  obs: SkyObserver,
): [number, number, number] {
  const { altRad, azRad } = equatorialToHorizontal(raDeg, decDeg, obs)
  return horizontalToUnitVector(altRad, azRad)
}

export function isAboveHorizon(raDeg: number, decDeg: number, obs: SkyObserver): boolean {
  return equatorialToHorizontal(raDeg, decDeg, obs).altDeg > -0.5
}
