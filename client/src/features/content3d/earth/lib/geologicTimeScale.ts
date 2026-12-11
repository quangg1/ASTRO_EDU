/**
 * Thang thời gian địa chất cho Earth History — ranh giới theo ICS International Chronostratigraphic
 * Chart (v2023/09), màu theo bảng màu chuẩn CGMW/ICS. Tên tiếng Việt theo cách gọi phổ biến
 * (Liên đại › Đại › Kỷ › Thế).
 *
 * Mốc sự kiện (KEY_EARTH_EVENTS) là các giá trị đồng thuận/ước lượng phổ biến trong tài liệu;
 * con số làm tròn — luôn hiển thị kèm "~" ở UI.
 */

export const EARTH_AGE_MA = 4567

export type GeoUnitRank = 'eon' | 'era' | 'period'

export interface GeoUnit {
  key: string
  rank: GeoUnitRank
  nameVi: string
  /** Tên ngắn cho thanh thời gian hẹp. */
  shortVi: string
  nameEn: string
  /** Già hơn (Ma). */
  startMa: number
  /** Trẻ hơn (Ma). */
  endMa: number
  color: string
}

export const GEO_EONS: GeoUnit[] = [
  { key: 'hadean', rank: 'eon', nameVi: 'Liên đại Hỏa Thành', shortVi: 'Hỏa Thành', nameEn: 'Hadean', startMa: 4567, endMa: 4031, color: '#AE027E' },
  { key: 'archean', rank: 'eon', nameVi: 'Liên đại Thái Cổ', shortVi: 'Thái Cổ', nameEn: 'Archean', startMa: 4031, endMa: 2500, color: '#F0047F' },
  { key: 'proterozoic', rank: 'eon', nameVi: 'Liên đại Nguyên Sinh', shortVi: 'Nguyên Sinh', nameEn: 'Proterozoic', startMa: 2500, endMa: 538.8, color: '#F73563' },
  { key: 'phanerozoic', rank: 'eon', nameVi: 'Liên đại Hiển Sinh', shortVi: 'Hiển Sinh', nameEn: 'Phanerozoic', startMa: 538.8, endMa: 0, color: '#9AD9DD' },
]

export const GEO_ERAS: GeoUnit[] = [
  { key: 'paleoproterozoic', rank: 'era', nameVi: 'Đại Cổ Nguyên Sinh', shortVi: 'Cổ Nguyên Sinh', nameEn: 'Paleoproterozoic', startMa: 2500, endMa: 1600, color: '#F74370' },
  { key: 'mesoproterozoic', rank: 'era', nameVi: 'Đại Trung Nguyên Sinh', shortVi: 'Trung Nguyên Sinh', nameEn: 'Mesoproterozoic', startMa: 1600, endMa: 1000, color: '#FDB462' },
  { key: 'neoproterozoic', rank: 'era', nameVi: 'Đại Tân Nguyên Sinh', shortVi: 'Tân Nguyên Sinh', nameEn: 'Neoproterozoic', startMa: 1000, endMa: 538.8, color: '#FEB342' },
  { key: 'paleozoic', rank: 'era', nameVi: 'Đại Cổ Sinh', shortVi: 'Cổ Sinh', nameEn: 'Paleozoic', startMa: 538.8, endMa: 251.902, color: '#99C08D' },
  { key: 'mesozoic', rank: 'era', nameVi: 'Đại Trung Sinh', shortVi: 'Trung Sinh', nameEn: 'Mesozoic', startMa: 251.902, endMa: 66, color: '#67C5CA' },
  { key: 'cenozoic', rank: 'era', nameVi: 'Đại Tân Sinh', shortVi: 'Tân Sinh', nameEn: 'Cenozoic', startMa: 66, endMa: 0, color: '#F2F91D' },
]

export const GEO_PERIODS: GeoUnit[] = [
  { key: 'cryogenian', rank: 'period', nameVi: 'Kỷ Cryogen', shortVi: 'Cryogen', nameEn: 'Cryogenian', startMa: 720, endMa: 635, color: '#FECC5C' },
  { key: 'ediacaran', rank: 'period', nameVi: 'Kỷ Ediacara', shortVi: 'Ediacara', nameEn: 'Ediacaran', startMa: 635, endMa: 538.8, color: '#FED96A' },
  { key: 'cambrian', rank: 'period', nameVi: 'Kỷ Cambri', shortVi: 'Cambri', nameEn: 'Cambrian', startMa: 538.8, endMa: 485.4, color: '#7FA056' },
  { key: 'ordovician', rank: 'period', nameVi: 'Kỷ Ordovic', shortVi: 'Ordovic', nameEn: 'Ordovician', startMa: 485.4, endMa: 443.8, color: '#009270' },
  { key: 'silurian', rank: 'period', nameVi: 'Kỷ Silur', shortVi: 'Silur', nameEn: 'Silurian', startMa: 443.8, endMa: 419.2, color: '#B3E1B6' },
  { key: 'devonian', rank: 'period', nameVi: 'Kỷ Devon', shortVi: 'Devon', nameEn: 'Devonian', startMa: 419.2, endMa: 358.9, color: '#CB8C37' },
  { key: 'carboniferous', rank: 'period', nameVi: 'Kỷ Than Đá', shortVi: 'Than Đá', nameEn: 'Carboniferous', startMa: 358.9, endMa: 298.9, color: '#67A599' },
  { key: 'permian', rank: 'period', nameVi: 'Kỷ Permi', shortVi: 'Permi', nameEn: 'Permian', startMa: 298.9, endMa: 251.902, color: '#F04028' },
  { key: 'triassic', rank: 'period', nameVi: 'Kỷ Tam Điệp', shortVi: 'Tam Điệp', nameEn: 'Triassic', startMa: 251.902, endMa: 201.4, color: '#812B92' },
  { key: 'jurassic', rank: 'period', nameVi: 'Kỷ Jura', shortVi: 'Jura', nameEn: 'Jurassic', startMa: 201.4, endMa: 145, color: '#34B2C9' },
  { key: 'cretaceous', rank: 'period', nameVi: 'Kỷ Phấn Trắng', shortVi: 'Phấn Trắng', nameEn: 'Cretaceous', startMa: 145, endMa: 66, color: '#7FC64E' },
  { key: 'paleogene', rank: 'period', nameVi: 'Kỷ Paleogen', shortVi: 'Paleogen', nameEn: 'Paleogene', startMa: 66, endMa: 23.03, color: '#FD9A52' },
  { key: 'neogene', rank: 'period', nameVi: 'Kỷ Neogen', shortVi: 'Neogen', nameEn: 'Neogene', startMa: 23.03, endMa: 2.58, color: '#FFE619' },
  { key: 'quaternary', rank: 'period', nameVi: 'Kỷ Đệ Tứ', shortVi: 'Đệ Tứ', nameEn: 'Quaternary', startMa: 2.58, endMa: 0, color: '#F9F97F' },
]

function unitAt(units: GeoUnit[], ma: number): GeoUnit | null {
  if (!Number.isFinite(ma)) return null
  // Ranh giới thuộc về đơn vị trẻ hơn (ICS: base của đơn vị = startMa).
  return units.find((u) => ma <= u.startMa && ma > u.endMa) ?? (ma <= 0 ? units[units.length - 1] ?? null : null)
}

export function eonAtMa(ma: number): GeoUnit | null {
  if (ma > EARTH_AGE_MA) return GEO_EONS[0]
  return unitAt(GEO_EONS, ma)
}

/**
 * Liên đại của một mốc: ưu tiên nhãn của chính mốc (vd. "Liên đại Hiển Sinh" cho mốc Cambri 540 Ma —
 * mốc đại diện có thể lệch vài triệu năm so với ranh giới 538,8), sau đó mới suy ra từ tuổi.
 */
export function eonForStage(eonLabel: string | null | undefined, ma: number): GeoUnit | null {
  const s = String(eonLabel ?? '').trim().toLowerCase()
  if (s) {
    const hit = GEO_EONS.find(
      (u) => u.nameVi.toLowerCase() === s || u.nameEn.toLowerCase() === s || s.endsWith(u.shortVi.toLowerCase()),
    )
    if (hit) return hit
  }
  return eonAtMa(ma)
}

export function eraAtMa(ma: number): GeoUnit | null {
  return unitAt(GEO_ERAS, ma)
}

export function periodAtMa(ma: number): GeoUnit | null {
  return unitAt(GEO_PERIODS, ma)
}

const UNIT_BY_EN = new Map<string, GeoUnit>(
  [...GEO_EONS, ...GEO_ERAS, ...GEO_PERIODS].map((u) => [u.nameEn.toLowerCase(), u]),
)

/**
 * Tên tiếng Việt cho tên phân vị tiếng Anh (PBDB trả về "Cambrian", "Paleozoic", "Early Jurassic"…).
 * Giữ nguyên chuỗi nếu không nhận ra.
 */
export function geoUnitNameViFromEn(raw: string | null | undefined): string | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const direct = UNIT_BY_EN.get(s.toLowerCase())
  if (direct) return direct.nameVi
  const m = /^(early|middle|late|lower|upper)\s+(.+)$/i.exec(s)
  if (m) {
    const base = UNIT_BY_EN.get(m[2].toLowerCase())
    if (base) {
      const q = m[1].toLowerCase()
      const pos = q === 'early' || q === 'lower' ? 'sớm' : q === 'middle' ? 'giữa' : 'muộn'
      return `${base.nameVi} ${pos}`
    }
  }
  return s
}

/** Vị trí 0..1 trên thang thật (0 = Trái Đất hình thành, 1 = hôm nay). */
export function trueScaleFraction(ma: number): number {
  if (!Number.isFinite(ma)) return 1
  return Math.min(1, Math.max(0, (EARTH_AGE_MA - ma) / EARTH_AGE_MA))
}

/**
 * "Nếu toàn bộ lịch sử Trái Đất nén vào 24 giờ" — trả về giờ:phút:giây.
 * Ví dụ bùng nổ Cambri (~539 Ma) ≈ 21:10; loài người hiện đại (~0,3 Ma) ≈ 23:59:54.
 */
export function earthDayClockLabel(ma: number): string {
  const totalSec = Math.round(trueScaleFraction(ma) * 24 * 3600)
  const clamped = Math.min(totalSec, 24 * 3600 - 1)
  const h = Math.floor(clamped / 3600)
  const m = Math.floor((clamped % 3600) / 60)
  const s = clamped % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return ma <= 0 ? '24:00:00' : `${pad(h)}:${pad(m)}:${pad(s)}`
}

/** Nhãn tuổi ngắn: 4,6 tỷ năm · 540 triệu năm · 20 nghìn năm · hôm nay. */
export function formatAgeVi(ma: number): string {
  if (!Number.isFinite(ma)) return '—'
  if (ma <= 0) return 'hôm nay'
  if (ma >= 1000) return `${(ma / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ năm trước`
  if (ma >= 1) return `${ma.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu năm trước`
  return `${(ma * 1000).toLocaleString('vi-VN', { maximumFractionDigits: 0 })} nghìn năm trước`
}

export type EarthEventKind =
  | 'formation'
  | 'impact'
  | 'atmosphere'
  | 'life'
  | 'climate'
  | 'tectonic'
  | 'extinction'

export interface EarthKeyEvent {
  id: string
  /** Tuổi (Ma) đại diện. */
  ma: number
  titleVi: string
  /** Nhãn tuổi đọc được (đã gồm "~"). */
  ageVi: string
  summaryVi: string
  kind: EarthEventKind
  /** 1–5 nếu thuộc "Big Five" — năm đại tuyệt chủng lớn nhất của Liên đại Hiển Sinh. */
  bigFiveRank?: 1 | 2 | 3 | 4 | 5
}

/**
 * Mốc then chốt — dùng trên timeline (marker) và panel. Không phải beat riêng:
 * marker nội suy vị trí giữa các beat để người học thấy sự kiện nằm ở đâu.
 */
export const KEY_EARTH_EVENTS: EarthKeyEvent[] = [
  {
    id: 'solar-system-formation',
    ma: 4567,
    ageVi: '~4,57 tỷ năm',
    titleVi: 'Hệ Mặt Trời hình thành',
    summaryVi: 'Hạt khoáng cổ nhất trong thiên thạch (bao thể giàu Ca–Al) có tuổi ~4,567 tỷ năm — “giờ 0” của Trái Đất.',
    kind: 'formation',
  },
  {
    id: 'theia-impact',
    ma: 4500,
    ageVi: '~4,5 tỷ năm',
    titleVi: 'Va chạm khổng lồ tạo Mặt Trăng',
    summaryVi: 'Giả thuyết được ủng hộ rộng rãi: một thiên thể cỡ Sao Hỏa (Theia) va vào Trái Đất sơ khai; mảnh vụn kết lại thành Mặt Trăng.',
    kind: 'impact',
  },
  {
    id: 'jack-hills-zircon',
    ma: 4400,
    ageVi: '~4,4 tỷ năm',
    titleVi: 'Tinh thể zircon cổ nhất (Jack Hills, Úc)',
    summaryVi: 'Vật liệu Trái Đất cổ nhất còn sót lại; thành phần đồng vị oxy gợi ý đã có vỏ lục địa và nước lỏng từ rất sớm.',
    kind: 'formation',
  },
  {
    id: 'pilbara-stromatolites',
    ma: 3480,
    ageVi: '~3,48 tỷ năm',
    titleVi: 'Stromatolite Pilbara — dấu vết sự sống chắc chắn sớm',
    summaryVi: 'Các lớp đá do thảm vi sinh vật tạo nên ở Tây Úc; bằng chứng cũ hơn (~3,7–4,1 tỷ năm) vẫn còn tranh luận.',
    kind: 'life',
  },
  {
    id: 'great-oxidation-event',
    ma: 2430,
    ageVi: '~2,4–2,1 tỷ năm',
    titleVi: 'Sự kiện Oxy hóa Lớn (GOE)',
    summaryVi: 'Oxy do vi khuẩn lam quang hợp lần đầu tích tụ lâu dài trong khí quyển; sắt trong đại dương bị oxy hóa, tạo các vỉa quặng sắt dải.',
    kind: 'atmosphere',
  },
  {
    id: 'huronian-glaciation',
    ma: 2400,
    ageVi: '~2,4–2,1 tỷ năm',
    titleVi: 'Băng hà Huronian',
    summaryVi: 'Oxy phá hủy bớt khí metan giữ nhiệt — một trong những đợt băng hà sớm và kéo dài nhất.',
    kind: 'climate',
  },
  {
    id: 'first-eukaryotes',
    ma: 1650,
    ageVi: '~1,6 tỷ năm',
    titleVi: 'Hóa thạch sinh vật nhân thực chắc chắn',
    summaryVi: 'Tế bào có nhân — tổ tiên xa của tảo, nấm, thực vật và động vật — xuất hiện rõ trong hóa thạch.',
    kind: 'life',
  },
  {
    id: 'snowball-sturtian',
    ma: 717,
    ageVi: '~717–635 triệu năm',
    titleVi: 'Trái Đất quả cầu tuyết (Sturtian & Marinoan)',
    summaryVi: 'Băng hà lan tới gần xích đạo; núi lửa tích CO₂ dần trong hàng triệu năm cho đến khi hiệu ứng nhà kính làm tan băng.',
    kind: 'climate',
  },
  {
    id: 'ediacaran-biota',
    ma: 575,
    ageVi: '~575 triệu năm',
    titleVi: 'Quần thể Ediacara',
    summaryVi: 'Những sinh vật đa bào lớn đầu tiên — thân mềm, dạng lá hoặc đĩa, sống ở đáy biển.',
    kind: 'life',
  },
  {
    id: 'cambrian-explosion',
    ma: 538.8,
    ageVi: '~539 triệu năm',
    titleVi: 'Bùng nổ Cambri',
    summaryVi: 'Trong khoảng 20–25 triệu năm, hầu hết các ngành động vật hiện nay xuất hiện trong hóa thạch: bọ ba thùy, chân khớp, động vật có dây sống sơ khai.',
    kind: 'life',
  },
  {
    id: 'plants-on-land',
    ma: 470,
    ageVi: '~470 triệu năm',
    titleVi: 'Thực vật lên cạn',
    summaryVi: 'Bào tử của thực vật trên cạn đầu tiên (họ hàng rêu) xuất hiện; đất liền bắt đầu xanh dần.',
    kind: 'life',
  },
  {
    id: 'end-ordovician',
    ma: 445,
    ageVi: '~445–443 triệu năm',
    titleVi: 'Đại tuyệt chủng cuối Ordovic',
    summaryVi: 'Băng hà phủ Gondwana làm mực nước biển hạ mạnh; khoảng 85% loài sinh vật biển biến mất.',
    kind: 'extinction',
    bigFiveRank: 1,
  },
  {
    id: 'tetrapods',
    ma: 375,
    ageVi: '~375 triệu năm',
    titleVi: 'Cá bước lên cạn (Tiktaalik)',
    summaryVi: 'Cá vây thùy có cổ và vây khỏe như chi — mắt xích giữa cá và động vật bốn chân.',
    kind: 'life',
  },
  {
    id: 'late-devonian',
    ma: 372,
    ageVi: '~372–359 triệu năm',
    titleVi: 'Đại tuyệt chủng cuối Devon',
    summaryVi: 'Chuỗi các đợt tuyệt chủng (Kellwasser, Hangenberg) xóa sổ nhiều rạn san hô; khoảng 70–75% loài biến mất.',
    kind: 'extinction',
    bigFiveRank: 2,
  },
  {
    id: 'pangaea',
    ma: 335,
    ageVi: '~335 triệu năm',
    titleVi: 'Siêu lục địa Pangaea hình thành',
    summaryVi: 'Gần như toàn bộ lục địa nhập thành một khối, bao quanh bởi siêu đại dương Panthalassa.',
    kind: 'tectonic',
  },
  {
    id: 'end-permian',
    ma: 251.9,
    ageVi: '~252 triệu năm',
    titleVi: 'Đại tuyệt chủng Permi–Tam Điệp',
    summaryVi: 'Lớn nhất lịch sử: phun trào bazan Siberia thải CO₂, đại dương nóng lên và thiếu oxy; ước tính 80–90% loài sinh vật biển biến mất.',
    kind: 'extinction',
    bigFiveRank: 3,
  },
  {
    id: 'end-triassic',
    ma: 201.4,
    ageVi: '~201 triệu năm',
    titleVi: 'Đại tuyệt chủng cuối Tam Điệp',
    summaryVi: 'Núi lửa khi Pangaea bắt đầu tách ra; khoảng 3/4 số loài biến mất, mở đường cho khủng long thống trị kỷ Jura.',
    kind: 'extinction',
    bigFiveRank: 4,
  },
  {
    id: 'k-pg',
    ma: 66,
    ageVi: '~66 triệu năm',
    titleVi: 'Va chạm Chicxulub — tuyệt chủng K–Pg',
    summaryVi: 'Tiểu hành tinh rộng ~10 km rơi xuống Yucatán (Mexico); khoảng 75% loài biến mất, gồm mọi loài khủng long không phải chim.',
    kind: 'extinction',
    bigFiveRank: 5,
  },
  {
    id: 'homo-sapiens',
    ma: 0.3,
    ageVi: '~300 nghìn năm',
    titleVi: 'Homo sapiens xuất hiện',
    summaryVi: 'Hóa thạch người hiện đại sớm nhất (Jebel Irhoud, Maroc). Trên “đồng hồ 24 giờ” đó là vài giây trước nửa đêm.',
    kind: 'life',
  },
]

export const EVENT_KIND_META: Record<EarthEventKind, { labelVi: string; color: string; icon: string }> = {
  formation: { labelVi: 'Hình thành', color: '#c084fc', icon: '✦' },
  impact: { labelVi: 'Va chạm', color: '#fb923c', icon: '☄' },
  atmosphere: { labelVi: 'Khí quyển', color: '#38bdf8', icon: '💨' },
  life: { labelVi: 'Sự sống', color: '#4ade80', icon: '🧬' },
  climate: { labelVi: 'Khí hậu', color: '#bae6fd', icon: '❄' },
  tectonic: { labelVi: 'Kiến tạo', color: '#fbbf24', icon: '🌐' },
  extinction: { labelVi: 'Tuyệt chủng', color: '#f87171', icon: '💀' },
}

/**
 * Vị trí (theo index beat, có phần thập phân) của một mốc tuổi trên dãy beat sắp xếp
 * từ già → trẻ. Trả về null nếu nằm ngoài khoảng beat.
 */
export function beatAxisPosition(beatTimesMa: number[], ma: number): number | null {
  const n = beatTimesMa.length
  if (n === 0) return null
  if (n === 1) return 0
  if (ma > beatTimesMa[0] || ma < beatTimesMa[n - 1]) return null
  for (let i = 0; i < n - 1; i++) {
    const a = beatTimesMa[i]
    const b = beatTimesMa[i + 1]
    if (ma <= a && ma >= b) {
      if (a === b) return i
      return i + (a - ma) / (a - b)
    }
  }
  return null
}

/** Beat gần nhất theo tuổi (dùng khi bấm marker sự kiện hoặc deep-link `?stage=`). */
export function nearestBeatIndexByMa(beatTimesMa: number[], ma: number): number {
  let best = 0
  let bestD = Infinity
  beatTimesMa.forEach((t, i) => {
    const d = Math.abs(t - ma)
    if (d < bestD) {
      bestD = d
      best = i
    }
  })
  return best
}

/** Mốc sự kiện thuộc khoảng của một beat (từ tuổi beat tới trước beat kế tiếp, theo trục thời gian). */
export function eventsForBeatSpan(startMa: number, endMaExclusive: number | null): EarthKeyEvent[] {
  return KEY_EARTH_EVENTS.filter((e) =>
    endMaExclusive == null ? e.ma <= startMa : e.ma <= startMa && e.ma > endMaExclusive,
  )
}

/**
 * Khoảng cách Trái Đất – Mặt Trăng ước tính (km). Neo theo bằng chứng nhịp thủy triều / chu kỳ
 * Milankovitch: ~321.800 km lúc 2,46 tỷ năm (Lantink et al. 2022), ~371.000 km lúc ~620 triệu
 * năm (Williams 2000); trước ~3 tỷ năm chỉ là mô hình nên trả về null.
 */
export function moonDistanceKmEstimate(ma: number): number | null {
  const anchors: Array<[number, number]> = [
    [0, 384_400],
    [620, 371_000],
    [2460, 321_800],
  ]
  if (!Number.isFinite(ma) || ma < 0) return null
  if (ma > 2600) return null
  if (ma >= 2460) return 321_800
  for (let i = 0; i < anchors.length - 1; i++) {
    const [ma0, km0] = anchors[i]
    const [ma1, km1] = anchors[i + 1]
    if (ma >= ma0 && ma <= ma1) {
      return Math.round(km0 + ((ma - ma0) / (ma1 - ma0)) * (km1 - km0))
    }
  }
  return null
}
