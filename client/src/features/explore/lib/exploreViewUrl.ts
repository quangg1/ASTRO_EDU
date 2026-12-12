import { CONSTELLATION_NAME_VI } from '../data/constellationGuideVi'
import type { ExploreView } from './exploreTargets'
import {
  DEFAULT_WESTERN_SKY_TARGET_ID,
  resolveWesternConstellationTargetId,
} from './westernSkyCulture'

/**
 * `?view=solar&entity=overview` — Toàn cảnh Hệ Mặt Trời: không focus thiên thể nào, camera nhìn xiên
 * từ trên xuống thấy quỹ đạo cả 8 hành tinh. Dùng lại tham số `entity` (không thêm khoá mới) để mọi luồng
 * chuẩn hoá URL hiện có (xoá tham số solar khi sang sky, giữ `entity` khi reload, link chia sẻ) tự hoạt động.
 */
export const EXPLORE_SOLAR_OVERVIEW_ENTITY_ID = 'overview'

export function isSolarOverviewEntityId(id: string | null | undefined): boolean {
  return String(id || '').trim().toLowerCase() === EXPLORE_SOLAR_OVERVIEW_ENTITY_ID
}

/** Tham số chỉ dùng cho view solar — xóa khi vào sky. */
export const EXPLORE_SOLAR_ONLY_PARAMS = [
  'entity',
  'history',
  'beat',
  'pin',
  'stage',
  'mode',
  'group',
  'dist',
  'az',
  'el',
] as const

/** Tham số chỉ dùng cho view sky — xóa khi vào solar. */
export const EXPLORE_SKY_ONLY_PARAMS = ['target', 'lat', 'lon', 'time', 'site', 'tz'] as const

/** Bầu trời không chọn gì (nhìn tự do) — giữ được trên URL: `?view=sky&target=none`. */
export const SKY_FREE_LOOK_TARGET_ID = 'none'

export function normalizeSkyTargetId(raw: string | null | undefined): string {
  const t = String(raw || '').trim()
  if (t === SKY_FREE_LOOK_TARGET_ID) return SKY_FREE_LOOK_TARGET_ID
  if (!t) return DEFAULT_WESTERN_SKY_TARGET_ID
  // Toàn cảnh Hệ Mặt Trời không có mục tiêu tương ứng trên bầu trời.
  if (isSolarOverviewEntityId(t)) return DEFAULT_WESTERN_SKY_TARGET_ID
  if (t === 'earth') return 'planet-earth'
  // Mã thiên thể bên Khám phá 3D (moon-luna) ≠ mã bầu trời (planet-moon) — trước đây thẻ kẹt "Đang tải…".
  if (t === 'moon-luna' || t === 'moon' || t === 'luna' || t === 'moon-moon') return 'planet-moon'
  if (t === 'sun' || t === 'star-sun') return 'planet-sun'
  if (t.startsWith('constellation-')) {
    return resolveWesternConstellationTargetId(t) ?? DEFAULT_WESTERN_SKY_TARGET_ID
  }
  if (t.startsWith('planet-') || t.startsWith('star-hip-') || t.startsWith('dso-')) {
    return t
  }
  const planet = `planet-${t}`
  if (['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(t)) {
    return planet
  }
  // Lịch thiên văn dùng tên chòm trần ("gemini", "ursa-minor", "bootes" — điểm phát xạ mưa sao băng).
  const slug = t.toLowerCase().replace(/[\s_]+/g, '-')
  if (CONSTELLATION_NAME_VI[slug]) {
    return resolveWesternConstellationTargetId(`constellation-western-${slug}`) ?? `constellation-western-${slug}`
  }
  return t
}

export function buildExploreHref(input: {
  view?: ExploreView
  targetId?: string | null
  entityId?: string | null
  history?: boolean
  stage?: string | number | null
  extra?: Record<string, string | undefined>
}): string {
  const params = new URLSearchParams()
  const view = input.view ?? 'solar'

  if (view === 'sky') {
    params.set('view', 'sky')
    const target = normalizeSkyTargetId(input.targetId || input.entityId)
    params.set('target', target)
  } else {
    params.set('view', 'solar')
    const rawEntity = String(input.entityId || input.targetId || '').trim()
    const entity = isSolarOverviewEntityId(rawEntity) ? EXPLORE_SOLAR_OVERVIEW_ENTITY_ID : rawEntity
    if (entity) params.set('entity', entity)
    if (input.history) params.set('history', '1')
    if (input.stage != null && input.stage !== '') params.set('stage', String(input.stage))
  }

  for (const [k, v] of Object.entries(input.extra || {})) {
    if (v == null || v === '') continue
    if (EXPLORE_SOLAR_ONLY_PARAMS.includes(k as (typeof EXPLORE_SOLAR_ONLY_PARAMS)[number])) continue
    if (EXPLORE_SKY_ONLY_PARAMS.includes(k as (typeof EXPLORE_SKY_ONLY_PARAMS)[number])) continue
    params.set(k, v)
  }

  const qs = params.toString()
  return qs ? `/explore?${qs}` : '/explore'
}

/** Gộp tour/onboarding params vào URL explore sạch. */
export function mergeExplorePreservedParams(
  baseHref: string,
  current: URLSearchParams,
): string {
  const [path, qs = ''] = baseHref.split('?')
  const out = new URLSearchParams(qs)
  for (const key of [
    'from',
    'tour',
    'topics',
    'bridgeDebug',
    'depth',
    'lat',
    'lon',
    'time',
    'pollution',
    'bortle',
    'site',
    'tz',
  ] as const) {
    const v = current.get(key)
    if (v && !out.has(key)) out.set(key, v)
  }
  const merged = out.toString()
  return merged ? `${path}?${merged}` : path
}
