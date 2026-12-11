import { getConstellationNameVi, STAR_NAME_VI } from '../data/constellationGuideVi'
import type { SkyExploreTarget } from './exploreTargets'
import { getHipCatalogIndexSync } from './hipBrightCatalogCache'

export type SkyTargetDisplayNames = {
  /** Tên chính cho người học — “Lạp Hộ”, “Sao Hỏa”. */
  primary: string
  /** Tên Latin / tiếng Anh — “Orion · Hunter”. */
  secondary: string | null
  /** Chuỗi tìm kiếm không dấu. */
  search: string
}

export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

export function skyTargetDisplayNames(target: SkyExploreTarget): SkyTargetDisplayNames {
  if (target.kind === 'constellation') {
    const latin = target.nameVi.replace(/^Chòm sao\s+/i, '').trim()
    const vi = getConstellationNameVi(target.id)
    const en = target.nameEn?.trim()
    const secondaryParts = vi ? [latin, en && en !== latin ? en : null] : [en && en !== latin ? en : null]
    const secondary = secondaryParts.filter(Boolean).join(' · ') || null
    const primary = vi ?? latin
    return {
      primary,
      secondary,
      search: foldVi([primary, latin, en, target.iauCode].filter(Boolean).join(' ')),
    }
  }
  const primary = target.nameVi || target.nameEn || target.id
  const secondary = target.nameEn && target.nameEn !== primary ? target.nameEn : null
  return { primary, secondary, search: foldVi([primary, secondary].filter(Boolean).join(' ')) }
}

export type SkyTargetStarInfo = {
  id: string
  /** Tên IAU (Betelgeuse) hoặc “HIP 27989”. */
  name: string
  /** Tên Hán-Việt nếu có (Sâm Tú Tứ). */
  nameVi: string | null
  mag: number
}

/** Sao sáng nhất trong chòm (theo cấp sao biểu kiến), tên lấy từ catalog HIP. */
export function skyTargetBrightestStars(target: SkyExploreTarget | null, limit = 5): SkyTargetStarInfo[] {
  const nodes = target?.starNodes ?? []
  if (!nodes.length) return []
  const index = getHipCatalogIndexSync()
  return [...nodes]
    .filter((n) => Number.isFinite(n.mag))
    .sort((a, b) => a.mag - b.mag)
    .slice(0, limit)
    .map((n) => {
      const hip = Number(n.id.replace(/^hip-/, ''))
      const raw = index?.get(hip)?.name?.trim() || ''
      // Bỏ ký hiệu kiểu “54Chi1Ori” — chỉ giữ tên riêng.
      const proper = /^[A-Z][a-z]+(?: [A-Z][a-z]+)?$/.test(raw) ? raw : ''
      return {
        id: n.id,
        name: proper || (Number.isFinite(hip) ? `HIP ${hip}` : n.id),
        nameVi: proper ? (STAR_NAME_VI[proper] ?? null) : null,
        mag: n.mag,
      }
    })
}
