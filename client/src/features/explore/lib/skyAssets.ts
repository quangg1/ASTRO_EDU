/**
 * Static sky assets — paths under `client/public/sky/` (synced to CDN prefix `/sky/`).
 * Resolve with `getSkyAssetUrl()` → `getStaticAssetUrl()` when `NEXT_PUBLIC_MEDIA_CDN` is set.
 * See `public/sky/README.md` and `docs/MEDIA_CLOUD.md`.
 */
import { getStaticAssetUrl } from '@/lib/apiConfig'

export const SKY_ASSET_PREFIX = '/sky' as const

/** Stellarium pack: `bahia_de_cadiz/` — spherical PNG + transparent sky. */
export const SKY_BAHIA_CADIZ_LANDSCAPE_PATH = '/sky/bahia_de_cadiz/bahia.png' as const

/** NASA/Goddard SVS Deep Star Maps 2020 (milkyway_2020_4k, phạm vi công cộng) — xem scripts/build-sky-milkyway.mjs. */
export const SKY_MILKYWAY_PATHS = [
  '/sky/milkyway.webp',
  '/sky/milkyway.png',
  '/sky/milkyway.jpg',
] as const

export const SKY_HIP_BRIGHT_PATH = '/sky/data/hip-bright.json' as const

export const SKY_WESTERN_INDEX_PATH = '/sky/western_sky_culture/index.json' as const

export const SKY_WESTERN_CULTURE_BASE_PATH = '/sky/western_sky_culture/' as const

export const SKY_LANDSCAPE_HINT =
  'Đặt panorama 360° (2:1) tại client/public/sky/landscape.webp — sync `sky/` lên CDN; xem public/sky/README.md'

/** Path `/sky/...` → CDN hoặc same-origin `public/sky` khi dev không set CDN. */
export function getSkyAssetUrl(path: string): string {
  const raw = String(path || '').trim()
  if (!raw) return raw
  if (/^https?:\/\//i.test(raw)) return raw
  const normalized = raw.startsWith('/') ? raw : `${SKY_ASSET_PREFIX}/${raw.replace(/^\//, '')}`
  return getStaticAssetUrl(normalized)
}

/**
 * Thứ tự thử tải panorama: CDN → cùng server (`public/sky`, khi CDN chưa có file) → ảnh Cádiz dự phòng.
 */
export function getSkyLandscapeUrls(path: string = SKY_BAHIA_CADIZ_LANDSCAPE_PATH): string[] {
  const urls = [getSkyAssetUrl(path), path, getSkyAssetUrl(SKY_BAHIA_CADIZ_LANDSCAPE_PATH)]
  return urls.filter((u, i) => u && urls.indexOf(u) === i)
}

/** CDN trước, rồi cùng server (`public/sky`) khi CDN chưa có file. */
export function getSkyMilkywayUrls(): string[] {
  const urls = [getSkyAssetUrl(SKY_MILKYWAY_PATHS[0]), SKY_MILKYWAY_PATHS[0], ...SKY_MILKYWAY_PATHS.slice(1).map((p) => getSkyAssetUrl(p))]
  return urls.filter((u, i) => urls.indexOf(u) === i)
}

export function getSkyHipBrightUrl(): string {
  return getSkyAssetUrl(SKY_HIP_BRIGHT_PATH)
}

export function getSkyWesternIndexUrl(): string {
  return getSkyAssetUrl(SKY_WESTERN_INDEX_PATH)
}

/** `illustrations/orion.webp` → full URL for panel / `<img>`. */
export function getSkyWesternIllustrationUrl(file: string | undefined): string | undefined {
  if (!file?.trim()) return undefined
  const name = file.split('/').pop() ?? file
  return getSkyAssetUrl(`${SKY_WESTERN_CULTURE_BASE_PATH}${name}`)
}

/**
 * Tải JSON của bầu trời bền hơn: CDN → CDN phá đệm (`?cors=1`, cache: reload) → cùng server (`public/sky`).
 * Lý do: nếu trình duyệt từng lưu bản đệm KHÔNG có header CORS (file từng tải không qua fetch/CORS),
 * fetch sau bị chặn mãi → danh mục kẹt "Không tải được". Mỗi đường lỗi đều ghi cảnh báo console.
 */
/** Bucket media gốc (đứng sau CDN). Đổi bằng NEXT_PUBLIC_MEDIA_ORIGIN nếu chuyển bucket. */
const MEDIA_ORIGIN_FALLBACK = (process.env.NEXT_PUBLIC_MEDIA_ORIGIN || 'https://astro-edu-media.s3.ap-southeast-1.amazonaws.com').replace(/\/$/, '')

export async function fetchSkyJson<T = unknown>(path: string): Promise<T | null> {
  const cdn = getSkyAssetUrl(path)
  const attempts: Array<{ url: string; init?: RequestInit }> = [{ url: cdn }]
  if (/^https?:\/\//i.test(cdn)) {
    attempts.push({ url: `${cdn}${cdn.includes('?') ? '&' : '?'}cors=1`, init: { cache: 'reload', mode: 'cors' } })
  }
  // CDN (CloudFront) trả một số file KHÔNG kèm header CORS (bản đệm tạo từ yêu cầu không có Origin) → fetch bị
  // chặn dù file có thật. Bucket S3 gốc luôn trả `Access-Control-Allow-Origin: *` → thử thẳng bucket.
  if (/^https?:\/\//i.test(cdn) && !cdn.startsWith(MEDIA_ORIGIN_FALLBACK)) {
    attempts.push({ url: `${MEDIA_ORIGIN_FALLBACK}${path}`, init: { mode: 'cors' } })
  }
  if (cdn !== path) attempts.push({ url: path })
  for (const { url, init } of attempts) {
    try {
      const res = await fetch(url, init)
      if (res.ok) return (await res.json()) as T
      console.warn(`[sky] ${url} → HTTP ${res.status}`)
    } catch (err) {
      console.warn(`[sky] ${url} → ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  return null
}
