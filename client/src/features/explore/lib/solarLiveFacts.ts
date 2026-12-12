import { Body, HelioVector, GeoVector, MakeTime } from 'astronomy-engine'

/**
 * Số liệu "ngay lúc này" cho Khám phá 3D: khoảng cách tới Trái Đất, thời gian ánh sáng/tín hiệu,
 * và bán kính để so sánh kích thước.
 */

export const AU_KM = 149_597_870.7
export const LIGHT_KM_S = 299_792.458

/** Bán kính trung bình (km) — số liệu chuẩn NASA/IAU; DB còn thiếu nhiều vệ tinh. */
export const BODY_RADIUS_KM: Record<string, number> = {
  'planet-sun': 695_700,
  'planet-mercury': 2_439.7,
  'planet-venus': 6_051.8,
  'planet-earth': 6_371.0,
  'planet-mars': 3_389.5,
  'planet-jupiter': 69_911,
  'planet-saturn': 58_232,
  'planet-uranus': 25_362,
  'planet-neptune': 24_622,
  'moon-luna': 1_737.4,
  'moon-phobos': 11.1,
  'moon-deimos': 6.2,
  'moon-io': 1_821.6,
  'moon-europa': 1_560.8,
  'moon-ganymede': 2_634.1,
  'moon-callisto': 2_410.3,
  'moon-mimas': 198.2,
  'moon-enceladus': 252.1,
  'moon-tethys': 531.1,
  'moon-dione': 561.4,
  'moon-rhea': 763.8,
  'moon-titan': 2_574.7,
  'moon-iapetus': 734.5,
  'moon-miranda': 235.8,
  'moon-ariel': 578.9,
  'moon-umbriel': 584.7,
  'moon-titania': 788.4,
  'moon-oberon': 761.4,
  'moon-triton': 1_353.4,
  'dwarf-pluto': 1_188.3,
  'moon-charon': 606,
  'dwarf-ceres': 469.7,
  'dwarf-eris': 1_163,
  'dwarf-haumea': 816,
  'dwarf-makemake': 715,
  'asteroid-vesta': 262.7,
}

/** Màu đại diện khi chưa có ảnh bề mặt. */
export const BODY_TINT: Record<string, string> = {
  'planet-sun': '#fbbf24',
  'planet-mercury': '#a8a29e',
  'planet-venus': '#e7c48a',
  'planet-earth': '#3b82f6',
  'planet-mars': '#c2410c',
  'planet-jupiter': '#d6a77a',
  'planet-saturn': '#e6cf97',
  'planet-uranus': '#7dd3fc',
  'planet-neptune': '#3b5bdb',
  'moon-luna': '#9ca3af',
  'moon-io': '#facc15',
  'moon-europa': '#d6d3d1',
  'moon-titan': '#f59e0b',
  'dwarf-pluto': '#d6b89a',
}

const ENTITY_BODY: Record<string, Body> = {
  'planet-sun': Body.Sun,
  'planet-mercury': Body.Mercury,
  'planet-venus': Body.Venus,
  'planet-mars': Body.Mars,
  'planet-jupiter': Body.Jupiter,
  'planet-saturn': Body.Saturn,
  'planet-uranus': Body.Uranus,
  'planet-neptune': Body.Neptune,
  'moon-luna': Body.Moon,
  'dwarf-pluto': Body.Pluto,
}

/** Thiên thể / tàu nằm ở (hoặc quay quanh) một hành tinh → khoảng cách ≈ khoảng cách tới hành tinh đó. */
const HOST_BY_ENTITY: Record<string, string> = {
  'moon-phobos': 'planet-mars',
  'moon-deimos': 'planet-mars',
  'moon-io': 'planet-jupiter',
  'moon-europa': 'planet-jupiter',
  'moon-ganymede': 'planet-jupiter',
  'moon-callisto': 'planet-jupiter',
  'moon-mimas': 'planet-saturn',
  'moon-enceladus': 'planet-saturn',
  'moon-tethys': 'planet-saturn',
  'moon-dione': 'planet-saturn',
  'moon-rhea': 'planet-saturn',
  'moon-titan': 'planet-saturn',
  'moon-iapetus': 'planet-saturn',
  'moon-miranda': 'planet-uranus',
  'moon-ariel': 'planet-uranus',
  'moon-umbriel': 'planet-uranus',
  'moon-titania': 'planet-uranus',
  'moon-oberon': 'planet-uranus',
  'moon-triton': 'planet-neptune',
  'moon-charon': 'dwarf-pluto',
  'sc-juno': 'planet-jupiter',
  'sc-mro': 'planet-mars',
  'sc-mars_odyssey': 'planet-mars',
  'sc-perseverance': 'planet-mars',
  'sc-ingenuity': 'planet-mars',
  'sc-lro': 'moon-luna',
  'sc-apollo_lunar_module': 'moon-luna',
}

/**
 * Tàu đang bay thẳng ra khỏi hệ Mặt Trời: trạng thái JPL Horizons (tâm Mặt Trời, ICRF = xích đạo J2000,
 * km & km/s) lúc 2027-01-01 00:00 TDB. Gần như không còn lực nào tác động → ngoại suy tuyến tính
 * sai lệch rất nhỏ trong vài năm.
 */
const PROBE_STATE: Record<string, { epochMs: number; r: [number, number, number]; v: [number, number, number] }> = {
  'sc-voyager1': {
    epochMs: Date.UTC(2027, 0, 1) - 69_184,
    r: [-4.827969062385646e9, -2.480085926688639e10, 5.474122704073141e9],
    v: [-2.068773451321158, -1.639882874465125e1, 3.605486113851514],
  },
  'sc-voyager2': {
    epochMs: Date.UTC(2027, 0, 1) - 69_184,
    r: [6.000912050637518e9, -9.169733007797085e9, -1.869996696288111e10],
    v: [4.203595597321666, -4.068347909651776, -1.409695471275666e1],
  },
  'sc-pioneer10': {
    epochMs: Date.UTC(2027, 0, 1) - 69_184,
    r: [3.61073403922386e9, 1.881518213307615e10, 9.367957542162815e9],
    v: [1.227356511153828, 1.05561565444868e1, 5.233777539303719],
  },
}

/** Mô tả cố định cho tàu ở quỹ đạo Trái Đất / điểm Lagrange (khoảng cách gần như không đổi). */
const STATIC_DISTANCE_VI: Record<string, string> = {
  'sc-iss': 'Bay quanh Trái Đất ở độ cao ~420 km, mỗi vòng mất ~92 phút.',
  'sc-hubble': 'Bay quanh Trái Đất ở độ cao ~530 km, mỗi vòng mất ~95 phút.',
  'sc-jwst': 'Ở điểm L2, cách Trái Đất ~1,5 triệu km — phía sau Trái Đất nhìn từ Mặt Trời.',
  'sc-dscovr': 'Ở điểm L1, cách Trái Đất ~1,5 triệu km về phía Mặt Trời — luôn nhìn thấy mặt ban ngày của Trái Đất.',
}

export type LiveDistance =
  | {
      kind: 'live'
      km: number
      /** km/s — dương: đang ra xa Trái Đất. */
      rangeRateKmS: number
      lightSeconds: number
      /** Với vệ tinh/tàu quanh hành tinh: khoảng cách tính theo hành tinh chủ. */
      viaHostId: string | null
      fromSunKm: number | null
    }
  | { kind: 'static'; textVi: string }

function earthHelioKm(at: Date): [number, number, number] {
  const v = HelioVector(Body.Earth, MakeTime(at))
  return [v.x * AU_KM, v.y * AU_KM, v.z * AU_KM]
}

function bodyGeoKm(body: Body, at: Date): [number, number, number] {
  const v = GeoVector(body, MakeTime(at), true)
  return [v.x * AU_KM, v.y * AU_KM, v.z * AU_KM]
}

function probeHelioKm(id: string, at: Date): [number, number, number] | null {
  const s = PROBE_STATE[id]
  if (!s) return null
  const dt = (at.getTime() - s.epochMs) / 1000
  return [s.r[0] + s.v[0] * dt, s.r[1] + s.v[1] * dt, s.r[2] + s.v[2] * dt]
}

const norm = (a: [number, number, number]) => Math.hypot(a[0], a[1], a[2])

function geoKm(id: string, at: Date): { vec: [number, number, number]; fromSunKm: number | null } | null {
  const probe = probeHelioKm(id, at)
  if (probe) {
    const e = earthHelioKm(at)
    return { vec: [probe[0] - e[0], probe[1] - e[1], probe[2] - e[2]], fromSunKm: norm(probe) }
  }
  const body = ENTITY_BODY[id]
  if (body) return { vec: bodyGeoKm(body, at), fromSunKm: null }
  return null
}

export function hasLiveDistance(entityId: string): boolean {
  const id = String(entityId || '').trim()
  return Boolean(
    PROBE_STATE[id] || (ENTITY_BODY[id] && id !== 'planet-earth') || HOST_BY_ENTITY[id] || STATIC_DISTANCE_VI[id],
  )
}

/** Khoảng cách từ Trái Đất lúc `at` (null nếu không tính được cho thiên thể này). */
export function computeLiveDistance(entityId: string, at: Date): LiveDistance | null {
  const id = String(entityId || '').trim()
  if (STATIC_DISTANCE_VI[id]) return { kind: 'static', textVi: STATIC_DISTANCE_VI[id] }
  const host = HOST_BY_ENTITY[id] ?? null
  const target = host ?? id
  if (target === 'planet-earth') return null
  const now = geoKm(target, at)
  if (!now) return null
  const later = geoKm(target, new Date(at.getTime() + 60_000))
  const km = norm(now.vec)
  const rangeRateKmS = later ? (norm(later.vec) - km) / 60 : 0
  return { kind: 'live', km, rangeRateKmS, lightSeconds: km / LIGHT_KM_S, viaHostId: host, fromSunKm: now.fromSunKm }
}

/** "23 giờ 51 phút" / "8 phút 20 giây" / "1,3 giây". */
export function formatLightTimeVi(seconds: number): string {
  if (seconds < 60) return `${seconds.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây`
  const totalMin = Math.floor(seconds / 60)
  if (totalMin < 60) return `${totalMin} phút ${Math.round(seconds - totalMin * 60)} giây`
  const h = Math.floor(totalMin / 60)
  return `${h} giờ ${totalMin - h * 60} phút`
}

/** "25,8 tỷ km" / "384.400 km". */
export function formatKmVi(km: number): string {
  if (km >= 1e9) return `${(km / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ km`
  if (km >= 1e6) return `${(km / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu km`
  return `${Math.round(km).toLocaleString('vi-VN')} km`
}
