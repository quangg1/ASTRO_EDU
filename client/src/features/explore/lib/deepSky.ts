import { CONSTELLATION_NAME_VI } from '../data/constellationGuideVi'
import { MESSIER_CATALOG, type DeepSkyType, type MessierEntry } from '../data/messierCatalog'
import { MESSIER_IMAGE_CREDITS, type MessierImageCredit } from '../data/messierImages'
import type { SkyExploreTarget } from './exploreTargets'

export type { DeepSkyType, MessierEntry }

/** Thông tin vật thể sâu gắn vào SkyExploreTarget (kind 'deepsky'). */
export type DeepSkyInfo = {
  messier: number
  ngc: string
  type: DeepSkyType
  typeVi: string
  constellationVi: string
  distLy: number
  equipment: DeepSkyEquipment
  /** Có tên riêng (Tiên Nữ, Lạp Hộ…) — vật nổi tiếng. */
  named: boolean
  /** Ảnh thật — đường dẫn tĩnh (qua getStaticAssetUrl → CDN) + ghi công bắt buộc. */
  imagePath: string | null
  imageCredit: MessierImageCredit | null
}

export type DeepSkyEquipment = 'eye' | 'binoculars' | 'telescope'

export const DEEP_SKY_TYPE_VI: Record<DeepSkyType, string> = {
  galaxy: 'Thiên hà',
  globular: 'Cụm sao cầu',
  open: 'Cụm sao mở',
  nebula: 'Tinh vân',
  planetary: 'Tinh vân hành tinh',
  snr: 'Tàn dư siêu tân tinh',
  starcloud: 'Đám mây sao',
  double: 'Sao đôi',
  asterism: 'Nhóm sao',
}

const TYPE_NOTE_VI: Record<DeepSkyType, string> = {
  galaxy: 'Một thiên hà khác ngoài Ngân Hà, chứa hàng chục đến hàng trăm tỷ ngôi sao.',
  globular: 'Quả cầu dày đặc hàng trăm nghìn ngôi sao rất già, quay quanh lõi Ngân Hà.',
  open: 'Nhóm sao trẻ sinh ra cùng một đám mây khí, đang dần tản ra.',
  nebula: 'Đám mây khí và bụi khổng lồ — nơi những ngôi sao mới đang hình thành.',
  planetary: 'Lớp vỏ khí do một ngôi sao như Mặt Trời thổi ra lúc cuối đời.',
  snr: 'Phần còn lại sau khi một ngôi sao nặng nổ tung.',
  starcloud: 'Vùng dải Ngân Hà dày đặc sao.',
  double: 'Hai ngôi sao trông gần nhau trên bầu trời.',
  asterism: 'Vài ngôi sao trông như xếp thành nhóm, thật ra không liên quan nhau.',
}

/** Thiết bị tối thiểu để thấy, theo cấp sao (trời tối vừa phải, không ô nhiễm ánh sáng nặng). */
export function deepSkyEquipment(mag: number): DeepSkyEquipment {
  if (mag <= 4.6) return 'eye'
  if (mag <= 8.5) return 'binoculars'
  return 'telescope'
}

export const DEEP_SKY_EQUIPMENT_VI: Record<DeepSkyEquipment, string> = {
  eye: 'Mắt thường (trời tối)',
  binoculars: 'Ống nhòm',
  telescope: 'Kính thiên văn',
}

const CON_SLUG = (con: string) => con.toLowerCase().replace(/\s+/g, '-')

export function deepSkyTargetId(m: number): string {
  return `dso-m${m}`
}

export function isDeepSkyTargetId(id: string): boolean {
  return /^dso-m\d+$/.test(String(id || '').trim())
}

/** "9,8 triệu năm ánh sáng" / "1.344 năm ánh sáng". */
export function formatLightYearsVi(ly: number): string {
  if (ly >= 1e9) return `${(ly / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ năm ánh sáng`
  if (ly >= 1e6) return `${(ly / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu năm ánh sáng`
  return `${Math.round(ly).toLocaleString('vi-VN')} năm ánh sáng`
}

function buildBlurb(e: MessierEntry, info: DeepSkyInfo): string {
  const lead = e.noteVi ?? TYPE_NOTE_VI[e.type]
  const where = info.constellationVi ? ` Nằm trong chòm ${info.constellationVi}.` : ''
  return `${lead}${where} Cách Trái Đất khoảng ${formatLightYearsVi(e.distLy)}.`
}

function toTarget(e: MessierEntry): SkyExploreTarget {
  const constellationVi = CONSTELLATION_NAME_VI[CON_SLUG(e.con)] ?? e.con
  const info: DeepSkyInfo = {
    messier: e.m,
    ngc: e.ngc,
    type: e.type,
    typeVi: DEEP_SKY_TYPE_VI[e.type],
    constellationVi,
    distLy: e.distLy,
    equipment: deepSkyEquipment(e.mag),
    named: Boolean(e.nameVi),
    imagePath: CREDIT_BY_M.has(e.m) ? `/sky/messier/m${e.m}.webp` : null,
    imageCredit: CREDIT_BY_M.get(e.m) ?? null,
  }
  return {
    id: deepSkyTargetId(e.m),
    kind: 'deepsky',
    nameVi: e.nameVi ?? `M${e.m}`,
    nameEn: e.nameEn ? `${e.nameEn} · M${e.m}` : `Messier ${e.m}`,
    raDeg: e.raDeg,
    decDeg: e.decDeg,
    mag: e.mag,
    museumBlurbVi: buildBlurb(e, info),
    deepSky: info,
  }
}

const CREDIT_BY_M = new Map(MESSIER_IMAGE_CREDITS.map((c) => [c.m, c]))

let cached: SkyExploreTarget[] | null = null

/** 110 vật thể Messier dưới dạng mục tiêu bầu trời (id `dso-m42`). */
export function getDeepSkyTargets(): SkyExploreTarget[] {
  if (!cached) cached = MESSIER_CATALOG.map(toTarget)
  return cached
}

/** Vật thể "đáng xem" — có tên riêng hoặc đủ sáng cho ống nhòm. Dùng cho nhãn khi bật lớp và cho "Tối nay". */
export function isDeepSkyShowpiece(t: SkyExploreTarget): boolean {
  if (t.kind !== 'deepsky') return false
  return t.mag != null && (t.mag <= 6.5 || Boolean(t.deepSky?.named))
}
