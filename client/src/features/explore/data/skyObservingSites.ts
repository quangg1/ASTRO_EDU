/**
 * Địa điểm ngắm sao dựng sẵn cho La bàn chòm sao.
 * Bortle = mức ô nhiễm ánh sáng điển hình (1 = trời tối hoàn hảo, 9 = trung tâm đô thị).
 */

export type SkyObservingSiteGroup = 'vietnam' | 'dark-sky' | 'teaching'

export type SkyObservingSite = {
  id: string
  nameVi: string
  /** Tỉnh / quốc gia — hiển thị phụ. */
  regionVi: string
  group: SkyObservingSiteGroup
  latDeg: number
  lonDeg: number
  /** IANA time zone — đồng hồ HUD & preset Sáng/Chiều/Tối theo giờ địa phương. */
  timeZone: string
  bortle: number
  elevationM?: number
  /** Vì sao nơi này đặc biệt — 1–2 câu. */
  blurbVi: string
  /** Nhãn ngắn: "Bầu trời Nam", "Cực quang"… */
  tagsVi: string[]
  /** Gợi ý mục tiêu nên mở khi tới đây. */
  suggestedTargetId?: string
}

export const SKY_OBSERVING_SITE_GROUP_LABEL_VI: Record<SkyObservingSiteGroup, string> = {
  vietnam: 'Việt Nam',
  'dark-sky': 'Trời tối & đài thiên văn nổi tiếng',
  teaching: 'Góc học tập',
}

export const SKY_OBSERVING_SITES: SkyObservingSite[] = [
  {
    id: 'hanoi',
    nameVi: 'Hà Nội',
    regionVi: 'Việt Nam',
    group: 'vietnam',
    latDeg: 21.0285,
    lonDeg: 105.8542,
    timeZone: 'Asia/Ho_Chi_Minh',
    bortle: 8,
    elevationM: 15,
    blurbVi:
      'Đèn đô thị che gần hết sao mờ — chỉ còn các sao sáng như Sirius, Vega và hành tinh. Thử kéo thanh Bortle để thấy bầu trời trước khi có đèn điện.',
    tagsVi: ['Đô thị'],
  },
  {
    id: 'hcmc',
    nameVi: 'TP. Hồ Chí Minh',
    regionVi: 'Việt Nam',
    group: 'vietnam',
    latDeg: 10.7769,
    lonDeg: 106.7009,
    timeZone: 'Asia/Ho_Chi_Minh',
    bortle: 8,
    elevationM: 10,
    blurbVi:
      'Gần xích đạo nên thấy được cả sao trời Bắc lẫn nhiều chòm trời Nam như Nam Thập Tự — nhưng ánh đèn thành phố làm sao mờ biến mất.',
    tagsVi: ['Đô thị', 'Gần xích đạo'],
  },
  {
    id: 'dalat',
    nameVi: 'Đà Lạt',
    regionVi: 'Lâm Đồng, Việt Nam',
    group: 'vietnam',
    latDeg: 11.9404,
    lonDeg: 108.4583,
    timeZone: 'Asia/Ho_Chi_Minh',
    bortle: 5,
    elevationM: 1500,
    blurbVi:
      'Cao nguyên 1.500 m, không khí khô và trong vào mùa khô (tháng 12–4). Ra ngoại ô là thấy rõ Dải Ngân Hà mùa hè.',
    tagsVi: ['Cao nguyên', 'Mùa khô trời trong'],
  },
  {
    id: 'sapa',
    nameVi: 'Sa Pa',
    regionVi: 'Lào Cai, Việt Nam',
    group: 'vietnam',
    latDeg: 22.3364,
    lonDeg: 103.8438,
    timeZone: 'Asia/Ho_Chi_Minh',
    bortle: 4,
    elevationM: 1600,
    blurbVi:
      'Vùng núi Tây Bắc, gần Fansipan. Ở vĩ độ 22° Bắc, sao Bắc Cực cao hơn hẳn so với miền Nam — dễ tìm Bắc Đẩu quanh năm.',
    tagsVi: ['Vùng núi', 'Bắc Cực cao'],
    suggestedTargetId: 'constellation-western-ursa-major',
  },
  {
    id: 'condao',
    nameVi: 'Côn Đảo',
    regionVi: 'Bà Rịa – Vũng Tàu, Việt Nam',
    group: 'vietnam',
    latDeg: 8.6833,
    lonDeg: 106.6,
    timeZone: 'Asia/Ho_Chi_Minh',
    bortle: 3,
    elevationM: 10,
    blurbVi:
      'Đảo xa đất liền, ít đèn — một trong những nơi ở Việt Nam thấy Nam Thập Tự và Dải Ngân Hà rõ nhất, nhất là các buổi tối tháng 4–6.',
    tagsVi: ['Biển đảo', 'Nam Thập Tự'],
    suggestedTargetId: 'constellation-western-crux',
  },
  {
    id: 'atacama',
    nameVi: 'Sa mạc Atacama (ALMA)',
    regionVi: 'Chile',
    group: 'dark-sky',
    latDeg: -23.0193,
    lonDeg: -67.7532,
    timeZone: 'America/Santiago',
    bortle: 1,
    elevationM: 5000,
    blurbVi:
      'Cao nguyên 5.000 m khô nhất thế giới, nơi đặt kính ALMA. Bầu trời Nam: Mây Magellan, Nam Thập Tự, tâm Ngân Hà đi qua thiên đỉnh.',
    tagsVi: ['Bầu trời Nam', 'Mây Magellan', 'Độ cao 5.000 m'],
    suggestedTargetId: 'constellation-western-crux',
  },
  {
    id: 'maunakea',
    nameVi: 'Mauna Kea',
    regionVi: 'Hawaii, Hoa Kỳ',
    group: 'dark-sky',
    latDeg: 19.8207,
    lonDeg: -155.4681,
    timeZone: 'Pacific/Honolulu',
    bortle: 1,
    elevationM: 4205,
    blurbVi:
      'Đỉnh núi lửa 4.200 m giữa Thái Bình Dương, trên lớp mây — quê nhà của hơn chục kính thiên văn lớn như Keck và Subaru.',
    tagsVi: ['Đài thiên văn', 'Trên mây', 'Độ cao 4.200 m'],
  },
  {
    id: 'lapalma',
    nameVi: 'La Palma (Roque de los Muchachos)',
    regionVi: 'Quần đảo Canary, Tây Ban Nha',
    group: 'dark-sky',
    latDeg: 28.7569,
    lonDeg: -17.885,
    timeZone: 'Atlantic/Canary',
    bortle: 2,
    elevationM: 2396,
    blurbVi:
      'Hòn đảo có luật bảo vệ bầu trời đêm từ 1988 — đèn đường được lọc để không làm phiền kính Gran Telescopio Canarias.',
    tagsVi: ['Luật bầu trời tối', 'Đài thiên văn'],
  },
  {
    id: 'namibrand',
    nameVi: 'NamibRand',
    regionVi: 'Namibia',
    group: 'dark-sky',
    latDeg: -24.94,
    lonDeg: 16.05,
    timeZone: 'Africa/Windhoek',
    bortle: 1,
    elevationM: 1000,
    blurbVi:
      'Khu bảo tồn trời tối cấp Vàng của IDA giữa sa mạc Namib. Không có thị trấn trong bán kính gần 100 km — Ngân Hà đổ bóng được.',
    tagsVi: ['Bầu trời Nam', 'Khu bảo tồn trời tối'],
    suggestedTargetId: 'constellation-western-scorpius',
  },
  {
    id: 'aoraki',
    nameVi: 'Aoraki Mackenzie (Tekapo)',
    regionVi: 'New Zealand',
    group: 'dark-sky',
    latDeg: -43.9856,
    lonDeg: 170.4651,
    timeZone: 'Pacific/Auckland',
    bortle: 2,
    elevationM: 1029,
    blurbVi:
      'Một trong những khu bảo tồn trời tối lớn nhất thế giới. Ở vĩ độ 44° Nam, Nam Thập Tự và Mây Magellan không bao giờ lặn; thỉnh thoảng có cực quang phương Nam.',
    tagsVi: ['Bầu trời Nam', 'Sao quanh cực Nam'],
    suggestedTargetId: 'constellation-western-crux',
  },
  {
    id: 'tromso',
    nameVi: 'Tromsø',
    regionVi: 'Na Uy',
    group: 'dark-sky',
    latDeg: 69.6492,
    lonDeg: 18.9553,
    timeZone: 'Europe/Oslo',
    bortle: 5,
    elevationM: 10,
    blurbVi:
      'Nằm trong vòng cực quang: mùa đông có “đêm vùng cực” Mặt Trời không mọc. Sao Bắc Cực gần thiên đỉnh, Bắc Đẩu không bao giờ lặn.',
    tagsVi: ['Cực quang', 'Đêm vùng cực'],
    suggestedTargetId: 'constellation-western-ursa-major',
  },
  {
    id: 'uluru',
    nameVi: 'Uluru',
    regionVi: 'Úc',
    group: 'dark-sky',
    latDeg: -25.3444,
    lonDeg: 131.0369,
    timeZone: 'Australia/Darwin',
    bortle: 1,
    elevationM: 500,
    blurbVi:
      'Giữa vùng hoang mạc nước Úc. Thổ dân Úc kể chuyện “Con Emu trên trời” — hình con chim được tạo bởi các dải bụi tối của Ngân Hà.',
    tagsVi: ['Bầu trời Nam', 'Văn hóa bản địa'],
    suggestedTargetId: 'constellation-western-crux',
  },
  {
    id: 'north-pole',
    nameVi: 'Bắc Cực',
    regionVi: 'Vĩ độ 90°B',
    group: 'teaching',
    latDeg: 89.99,
    lonDeg: 0,
    timeZone: 'UTC',
    bortle: 1,
    blurbVi:
      'Sao Bắc Cực nằm ngay đỉnh đầu; mọi sao chạy vòng tròn song song chân trời và không bao giờ mọc hay lặn. Chỉ thấy được nửa bầu trời Bắc.',
    tagsVi: ['Thí nghiệm', 'Sao quanh cực'],
    suggestedTargetId: 'constellation-western-ursa-minor',
  },
  {
    id: 'equator',
    nameVi: 'Xích đạo (Mitad del Mundo)',
    regionVi: 'Ecuador',
    group: 'teaching',
    latDeg: -0.0022,
    lonDeg: -78.4558,
    timeZone: 'America/Guayaquil',
    bortle: 4,
    elevationM: 2480,
    blurbVi:
      'Trên đường xích đạo, hai thiên cực nằm sát chân trời Bắc và Nam: mọi ngôi sao đều mọc và lặn, nên qua một năm bạn thấy được toàn bộ 88 chòm sao.',
    tagsVi: ['Thí nghiệm', 'Thấy cả hai bán cầu'],
  },
  {
    id: 'south-pole',
    nameVi: 'Nam Cực',
    regionVi: 'Vĩ độ 90°N',
    group: 'teaching',
    latDeg: -89.99,
    lonDeg: 0,
    timeZone: 'UTC',
    bortle: 1,
    blurbVi:
      'Ngược với Bắc Cực: Nam Thập Tự và Mây Magellan quay quanh thiên cực Nam trên đỉnh đầu; Bắc Đẩu và sao Bắc Cực không bao giờ xuất hiện.',
    tagsVi: ['Thí nghiệm', 'Thiên cực Nam'],
    suggestedTargetId: 'constellation-western-crux',
  },
]

export const DEFAULT_SKY_OBSERVING_SITE_ID = 'hcmc'

const SITE_BY_ID = new Map(SKY_OBSERVING_SITES.map((s) => [s.id, s]))

export function getSkyObservingSite(id: string | null | undefined): SkyObservingSite | null {
  if (!id) return null
  return SITE_BY_ID.get(String(id).trim().toLowerCase()) ?? null
}

/** Preset gần tọa độ (≤ ~5 km) — để link cũ `?lat=&lon=` vẫn nhận ra tên nơi. */
export function findSkyObservingSiteNear(
  latDeg: number,
  lonDeg: number,
  toleranceDeg = 0.05,
): SkyObservingSite | null {
  for (const s of SKY_OBSERVING_SITES) {
    if (Math.abs(s.latDeg - latDeg) <= toleranceDeg && Math.abs(s.lonDeg - lonDeg) <= toleranceDeg) {
      return s
    }
  }
  return null
}
