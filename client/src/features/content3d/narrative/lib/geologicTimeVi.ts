/**
 * Thuật ngữ phân vị địa chất — hiển thị tiếng Việt trên Deep History (Explore).
 * Hỗ trợ cả khóa ICS tiếng Anh (DB/legacy) và chuỗi đã Việt hóa.
 */

/**
 * Quy ước tiếng Việt: Liên đại (eon) › Đại (era) › Kỷ (period) › Thế (epoch).
 * Bản cũ dùng nhầm “Đại” cho liên đại, “Kỷ” cho đại và “Kỳ” cho kỷ — các chuỗi cũ đó (có thể
 * còn trong DB do Studio lưu) được ánh xạ sang tên đúng ở đây.
 */
const EON_VI: Record<string, string> = {
  Hadean: 'Liên đại Hỏa Thành',
  Archean: 'Liên đại Thái Cổ',
  Archaean: 'Liên đại Thái Cổ',
  Proterozoic: 'Liên đại Nguyên Sinh',
  Phanerozoic: 'Liên đại Hiển Sinh',
  // Nhãn legacy (sai cấp / sai tên) → nhãn đúng
  'Đại Hadean': 'Liên đại Hỏa Thành',
  'Đại Cổ Sinh': 'Liên đại Thái Cổ',
  'Đại Tiền Sinh': 'Liên đại Nguyên Sinh',
  'Đại Hiển Sinh': 'Liên đại Hiển Sinh',
  'Sao Hỏa': 'Sao Hỏa',
}

const ERA_VI: Record<string, string> = {
  Eoarchean: 'Đại Thái Cổ sớm',
  Paleoarchean: 'Đại Cổ Thái Cổ',
  Mesoarchean: 'Đại Trung Thái Cổ',
  Neoarchean: 'Đại Tân Thái Cổ',
  Paleoproterozoic: 'Đại Cổ Nguyên Sinh',
  Mesoproterozoic: 'Đại Trung Nguyên Sinh',
  Neoproterozoic: 'Đại Tân Nguyên Sinh',
  Paleozoic: 'Đại Cổ Sinh',
  Mesozoic: 'Đại Trung Sinh',
  Cenozoic: 'Đại Tân Sinh',
  'Kỷ Tân Tiền Sinh': 'Đại Tân Nguyên Sinh',
  'Kỷ Cổ Sinh': 'Đại Cổ Sinh',
  'Kỷ Trung Sinh': 'Đại Trung Sinh',
  'Kỷ Tân Sinh': 'Đại Tân Sinh',
  'Thời đại thám hiểm': 'Thời đại thám hiểm',
  'Thời đại rover': 'Thời đại rover',
}

const EPOCH_VI: Record<string, string> = {
  Paleocene: 'Thế Paleocen',
  Eocene: 'Thế Eocen',
  Oligocene: 'Thế Oligocen',
  Miocene: 'Thế Miocen',
  Pliocene: 'Thế Pliocen',
  Pleistocene: 'Thế Pleistocen',
  Holocene: 'Thế Holocen',
}

const PERIOD_VI: Record<string, string> = {
  Tonian: 'Kỷ Tony',
  Cryogenian: 'Kỷ Cryogen',
  Ediacaran: 'Kỷ Ediacara',
  Cambrian: 'Kỷ Cambri',
  Ordovician: 'Kỷ Ordovic',
  Silurian: 'Kỷ Silur',
  Devonian: 'Kỷ Devon',
  Carboniferous: 'Kỷ Than Đá',
  Mississippian: 'Kỷ Than Đá (Mississippi)',
  Pennsylvanian: 'Kỷ Than Đá (Pennsylvania)',
  Permian: 'Kỷ Permi',
  Triassic: 'Kỷ Tam Điệp',
  Jurassic: 'Kỷ Jura',
  Cretaceous: 'Kỷ Phấn Trắng',
  Paleogene: 'Kỷ Paleogen',
  Tertiary: 'Kỷ Đệ Tam (cũ)',
  Neogene: 'Kỷ Neogen',
  Quaternary: 'Kỷ Đệ Tứ',
  Pleistocene: 'Thế Pleistocen',
  Holocene: 'Thế Holocen',
  'Hình thành sớm': 'Hình thành sớm',
  'Kỷ Noachian': 'Kỷ Noachian',
  'Kỷ Noachian muộn': 'Kỷ Noachian muộn',
  'Kỷ Hesperian': 'Kỷ Hesperian',
  'Kỷ Amazonian': 'Kỷ Amazonian',
  'Quỹ đạo & quan sát': 'Quỹ đạo & quan sát',
  'Curiosity tại Gale': 'Curiosity tại Gale',
  'Perseverance tại Jezero': 'Perseverance tại Jezero',
  // Nhãn legacy “Kỳ …” → “Kỷ …”
  'Kỳ Băng hà': 'Kỷ Cryogen',
  'Kỳ Cambri': 'Kỷ Cambri',
  'Kỳ Ordovi': 'Kỷ Ordovic',
  'Kỳ Devon': 'Kỷ Devon',
  'Kỳ Than Đá': 'Kỷ Than Đá',
  'Kỳ Permi': 'Kỷ Permi',
  'Kỳ Tam Điệp': 'Kỷ Tam Điệp',
  'Kỳ Jura': 'Kỷ Jura',
  'Kỳ Phấn trắng': 'Kỷ Phấn Trắng',
  'Kỳ Cổ Tân': 'Kỷ Paleogen',
  'Kỳ Tân Tân': 'Kỷ Neogen',
  'Kỳ Đệ Tứ': 'Kỷ Đệ Tứ',
}

export function geologicEonVi(eon: string | null | undefined): string | null {
  if (!eon?.trim()) return null
  const key = eon.trim()
  return EON_VI[key] ?? key
}

export function geologicEraVi(era: string | null | undefined): string | null {
  if (!era?.trim()) return null
  const key = era.trim()
  return ERA_VI[key] ?? key
}

export function geologicPeriodVi(period: string | null | undefined): string | null {
  if (!period?.trim()) return null
  const key = period.trim()
  return PERIOD_VI[key] ?? key
}

export function geologicEpochVi(epoch: string | null | undefined): string | null {
  if (!epoch?.trim()) return null
  const key = epoch.trim()
  return EPOCH_VI[key] ?? key
}

/** Chuỗi phân vị cho panel — Liên đại · Đại · Kỷ · Thế. */
export function formatGeologicLabelVi(parts: {
  eon?: string | null
  era?: string | null
  period?: string | null
  epoch?: string | null
}): string {
  return [
    geologicEonVi(parts.eon),
    geologicEraVi(parts.era),
    geologicPeriodVi(parts.period),
    geologicEpochVi(parts.epoch),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Phân vị địa chất Sao Hỏa theo beat id (preset legacy). */
export const MARS_BEAT_GEO_VI: Record<
  number,
  { eon: string; era?: string; period?: string }
> = {
  1: { eon: 'Sao Hỏa', period: 'Hình thành sớm' },
  2: { eon: 'Sao Hỏa', period: 'Kỷ Noachian' },
  3: { eon: 'Sao Hỏa', period: 'Kỷ Noachian muộn' },
  4: { eon: 'Sao Hỏa', period: 'Kỷ Hesperian' },
  5: { eon: 'Sao Hỏa', period: 'Kỷ Hesperian' },
  6: { eon: 'Sao Hỏa', period: 'Kỷ Amazonian' },
  7: { eon: 'Sao Hỏa', period: 'Kỷ Amazonian' },
  8: { eon: 'Sao Hỏa', era: 'Thời đại thám hiểm', period: 'Quỹ đạo & quan sát' },
  9: { eon: 'Sao Hỏa', era: 'Thời đại rover', period: 'Curiosity tại Gale' },
  10: { eon: 'Sao Hỏa', era: 'Thời đại rover', period: 'Perseverance tại Jezero' },
}
