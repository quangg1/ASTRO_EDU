import { getSkyAssetUrl, SKY_BAHIA_CADIZ_LANDSCAPE_PATH } from './skyAssets'

/** Cấu hình gói landscape (panorama 360° 2:1, bầu trời trong suốt). */
export type SkyLandscapePackConfig = {
  id: string
  /** Đường dẫn `/sky/...` (đồng bộ lên CDN, file nằm ở `client/public/sky/`). */
  path: string
  /** URL đã resolve (CDN nếu có). */
  maptexUrl: string
  /** `angle_rotatez` (độ) — xoay panorama quanh trục đứng. */
  angleRotateZDeg: number
  /** Nhân sáng texture. */
  brightness: number
  name?: string
  /** Ghi công / giấy phép (hiển thị nếu cần). */
  credit?: string
}

function pack(p: Omit<SkyLandscapePackConfig, 'maptexUrl'>): SkyLandscapePackConfig {
  return { ...p, maptexUrl: getSkyAssetUrl(p.path) }
}

const POLY_HAVEN = 'Poly Haven (CC0)'

/** Các gói phong cảnh — ảnh Poly Haven đã tách trời bằng `scripts/build-sky-landscapes.mjs`. */
export const SKY_LANDSCAPE_PACKS = {
  bahia: pack({ id: 'bahia_de_cadiz', path: SKY_BAHIA_CADIZ_LANDSCAPE_PATH, angleRotateZDeg: 0, brightness: 0.72, name: 'Bahia de Cádiz' }),
  desert: pack({ id: 'goegap', path: '/sky/landscapes/goegap.webp', angleRotateZDeg: 0, brightness: 0.6, name: 'Sa mạc đá (Goegap)', credit: POLY_HAVEN }),
  mountain: pack({ id: 'qwantani', path: '/sky/landscapes/qwantani.webp', angleRotateZDeg: 0, brightness: 0.62, name: 'Đồi núi (Qwantani)', credit: POLY_HAVEN }),
  beach: pack({ id: 'spiaggia_di_mondello', path: '/sky/landscapes/spiaggia_di_mondello.webp', angleRotateZDeg: 0, brightness: 0.6, name: 'Bãi biển (Mondello)', credit: POLY_HAVEN }),
  city: pack({ id: 'wide_street_01', path: '/sky/landscapes/wide_street_01.webp', angleRotateZDeg: 0, brightness: 0.6, name: 'Phố (Wide Street)', credit: POLY_HAVEN }),
  snow: pack({ id: 'snowy_field', path: '/sky/landscapes/snowy_field.webp', angleRotateZDeg: 0, brightness: 0.52, name: 'Đồng tuyết (Snowy Field)', credit: POLY_HAVEN }),
} as const satisfies Record<string, SkyLandscapePackConfig>

export type SkyLandscapeKind = keyof typeof SKY_LANDSCAPE_PACKS

/** Nơi ngắm → kiểu phong cảnh. Nơi không có trong bảng dùng ảnh biển Cádiz. */
const SITE_LANDSCAPE: Record<string, SkyLandscapeKind> = {
  // Thành phố: phố có nhà cao — nhà che sao thật (bản đồ che khuất ẩn nhãn/không cho chọn sao sau nhà).
  hanoi: 'city',
  hcmc: 'city',
  dalat: 'mountain',
  sapa: 'mountain',
  condao: 'beach',
  atacama: 'desert',
  maunakea: 'mountain',
  lapalma: 'mountain',
  namibrand: 'desert',
  aoraki: 'mountain',
  tromso: 'snow',
  uluru: 'desert',
  'north-pole': 'snow',
  equator: 'mountain',
  'south-pole': 'snow',
}

export function resolveSkyLandscapeForSite(siteId: string | null | undefined): SkyLandscapePackConfig {
  const kind = siteId ? SITE_LANDSCAPE[siteId] : undefined
  return SKY_LANDSCAPE_PACKS[kind ?? 'bahia']
}

/** Pack mặc định (không có nơi ngắm). */
export const SKY_ACTIVE_LANDSCAPE: SkyLandscapePackConfig = SKY_LANDSCAPE_PACKS.bahia
