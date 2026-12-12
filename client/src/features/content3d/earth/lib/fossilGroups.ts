/**
 * Gộp ~70 ngành trong dữ liệu hóa thạch (PBDB) thành vài nhóm người học hiểu ngay.
 * Ngành để trống / "Uncertain" → 'unknown' (ẩn khỏi quả cầu và bộ lọc).
 */
export type FossilGroupId =
  | 'reptile'
  | 'mammal'
  | 'fish'
  | 'mollusc'
  | 'shell'
  | 'arthropod'
  | 'reef'
  | 'plant'
  | 'plankton'
  | 'other'
  | 'unknown'

export type FossilGroupInfo = {
  id: FossilGroupId
  nameVi: string
  shortVi: string
  icon: string
  color: string
  /** Sống ở biển (true) hay trên cạn — tô bản đồ mật độ. */
  marine: boolean | null
}

export const FOSSIL_GROUPS: Record<FossilGroupId, FossilGroupInfo> = {
  reptile: { id: 'reptile', nameVi: 'Khủng long, bò sát & chim', shortVi: 'Khủng long & bò sát', icon: '🦖', color: '#f97316', marine: false },
  mammal: { id: 'mammal', nameVi: 'Thú có vú', shortVi: 'Thú', icon: '🦣', color: '#eab308', marine: false },
  fish: { id: 'fish', nameVi: 'Cá & họ hàng', shortVi: 'Cá', icon: '🐟', color: '#38bdf8', marine: true },
  mollusc: { id: 'mollusc', nameVi: 'Thân mềm (ốc, sò, cúc đá)', shortVi: 'Thân mềm', icon: '🐚', color: '#a78bfa', marine: true },
  shell: { id: 'shell', nameVi: 'Tay cuộn, da gai & rêu biển', shortVi: 'Tay cuộn & da gai', icon: '⭐', color: '#f472b6', marine: true },
  arthropod: { id: 'arthropod', nameVi: 'Chân khớp (bọ ba thùy, côn trùng…)', shortVi: 'Chân khớp', icon: '🪲', color: '#facc15', marine: null },
  reef: { id: 'reef', nameVi: 'San hô & bọt biển', shortVi: 'San hô', icon: '🪸', color: '#fb7185', marine: true },
  plant: { id: 'plant', nameVi: 'Thực vật & tảo', shortVi: 'Thực vật', icon: '🌿', color: '#4ade80', marine: false },
  plankton: { id: 'plankton', nameVi: 'Sinh vật phù du & vi sinh', shortVi: 'Phù du', icon: '🔬', color: '#2dd4bf', marine: true },
  other: { id: 'other', nameVi: 'Nhóm khác', shortVi: 'Khác', icon: '◦', color: '#94a3b8', marine: null },
  unknown: { id: 'unknown', nameVi: 'Chưa xác định', shortVi: 'Chưa rõ', icon: '?', color: '#64748b', marine: null },
}

const PLANT_PHYLA = new Set([
  'Angiospermae', 'Magnoliophyta', 'Pinophyta', 'Pteridophyta', 'Equisetophyta', 'Ginkgophyta', 'Lycopodiophyta',
  'Lycophyta', 'Lycopodophyta', 'Cycadophyta', 'Gymnospermophyta', 'Gymnosperm', 'Bryophyta', 'Tracheophyta',
  'Sphenophyta', 'Gnetophyta', 'Peltaspermophyta', 'Spermatophyta', 'Coniferophyta', 'Anthocerophyta',
  'Pteridospermophyta', 'Cycadeoideophyta', 'Filicophyta', 'Aneurophytophyta', 'Charophyta', 'Rhodophyta',
  'Chlorophyta', 'Phaeophyta',
])
const PLANKTON_PHYLA = new Set([
  'Foraminifera', 'Radiolaria', 'Haptophyta', 'Dinozoa', 'Cyanobacteria', 'Ochrophyta', 'Ciliophora', 'Cercozoa',
  'Hemichordata', 'Chaetognatha', 'Lobosa',
])
const REPTILE_CLASSES = new Set(['Reptilia', 'Saurischia', 'Ornithischia', 'Aves', 'Amphibia', 'Synapsida', 'Therapsida'])

export function fossilGroupOf(phylum?: string | null, klass?: string | null): FossilGroupId {
  const p = String(phylum || '').trim()
  if (!p || p === 'Uncertain' || p === 'Unknown') return 'unknown'
  if (p === 'Chordata') {
    const c = String(klass || '').trim()
    if (c === 'Mammalia') return 'mammal'
    if (REPTILE_CLASSES.has(c)) return 'reptile'
    return 'fish'
  }
  if (p === 'Mollusca' || p === 'Hyolitha') return 'mollusc'
  if (p === 'Brachiopoda' || p === 'Echinodermata' || p === 'Bryozoa') return 'shell'
  if (p === 'Arthropoda' || p === 'Onychophora') return 'arthropod'
  if (p === 'Cnidaria' || p === 'Porifera' || p === 'Ctenophora' || p === 'Archaeocyatha') return 'reef'
  if (PLANT_PHYLA.has(p)) return 'plant'
  if (PLANKTON_PHYLA.has(p)) return 'plankton'
  return 'other'
}

/** Thứ tự hiển thị chip lọc. */
export const FOSSIL_GROUP_ORDER: FossilGroupId[] = [
  'reptile', 'mammal', 'fish', 'arthropod', 'mollusc', 'shell', 'reef', 'plant', 'plankton', 'other',
]

/** "Vùng cổ địa lý" sinh tự động kiểu "Mang 307" chỉ là mã mảng kiến tạo — vô nghĩa với người học. */
export function isMeaningfulPaleoRegion(name?: string | null): boolean {
  const s = String(name || '').trim()
  if (!s || s === 'Không xác định') return false
  return !/^m[aả]ng\s*\d+$/i.test(s)
}
