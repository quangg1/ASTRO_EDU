/**
 * Số liệu ngắn cho thẻ chặng của story tour (tên tiếng Việt, loại, 3 con số đáng nhớ).
 * Giá trị làm tròn theo số liệu công bố của NASA/JPL; dữ liệu catalog trong DB chưa có
 * bán kính/khối lượng nên thẻ dùng bảng này. Thực thể không có trong bảng → chỉ hiện chú thích.
 */
export type StoryEntityFact = { label: string; value: string }

export type StoryEntityFacts = {
  nameVi: string
  kind: string
  facts: StoryEntityFact[]
}

export const STORY_ENTITY_FACTS: Record<string, StoryEntityFacts> = {
  'planet-earth': {
    nameVi: 'Trái Đất',
    kind: 'Hành tinh đá',
    facts: [
      { label: 'Bán kính', value: '6.371 km' },
      { label: 'Cách Mặt Trời', value: '1 AU · 150 triệu km' },
      { label: 'Một năm', value: '365,25 ngày' },
    ],
  },
  'moon-luna': {
    nameVi: 'Mặt Trăng',
    kind: 'Vệ tinh tự nhiên',
    facts: [
      { label: 'Bán kính', value: '1.737 km' },
      { label: 'Cách Trái Đất', value: '384.400 km' },
      { label: 'Một vòng quỹ đạo', value: '27,3 ngày' },
    ],
  },
  'sc-artemis1': {
    nameVi: 'Artemis I',
    kind: 'Sứ mệnh không người lái',
    facts: [
      { label: 'Phóng', value: '16/11/2022' },
      { label: 'Thời gian bay', value: '25,5 ngày' },
      { label: 'Tàu', value: 'Orion + tên lửa SLS' },
    ],
  },
  'sc-artemis2': {
    nameVi: 'Artemis II',
    kind: 'Sứ mệnh có người lái',
    facts: [
      { label: 'Phi hành đoàn', value: '4 người' },
      { label: 'Hành trình', value: 'Bay vòng quanh Mặt Trăng' },
      { label: 'Thời gian bay', value: '~10 ngày' },
    ],
  },
  'sc-iss': {
    nameVi: 'Trạm Vũ trụ Quốc tế',
    kind: 'Trạm vũ trụ',
    facts: [
      { label: 'Độ cao', value: '~400 km' },
      { label: 'Một vòng Trái Đất', value: '~90 phút' },
      { label: 'Có người ở', value: 'Liên tục từ năm 2000' },
    ],
  },
  'planet-jupiter': {
    nameVi: 'Sao Mộc',
    kind: 'Hành tinh khí khổng lồ',
    facts: [
      { label: 'Bán kính', value: '69.911 km · 11× Trái Đất' },
      { label: 'Cách Mặt Trời', value: '5,2 AU' },
      { label: 'Một năm', value: '11,9 năm Trái Đất' },
    ],
  },
  'moon-io': {
    nameVi: 'Io',
    kind: 'Vệ tinh của Sao Mộc',
    facts: [
      { label: 'Bán kính', value: '1.822 km' },
      { label: 'Một vòng quỹ đạo', value: '1,77 ngày' },
      { label: 'Đặc biệt', value: 'Núi lửa hoạt động mạnh nhất Hệ Mặt Trời' },
    ],
  },
  'moon-europa': {
    nameVi: 'Europa',
    kind: 'Vệ tinh của Sao Mộc',
    facts: [
      { label: 'Bán kính', value: '1.561 km' },
      { label: 'Một vòng quỹ đạo', value: '3,55 ngày' },
      { label: 'Đặc biệt', value: 'Đại dương nước mặn dưới lớp băng' },
    ],
  },
  'sc-galileo': {
    nameVi: 'Tàu Galileo',
    kind: 'Tàu quỹ đạo',
    facts: [
      { label: 'Phóng', value: '1989' },
      { label: 'Bay quanh Sao Mộc', value: '1995 – 2003' },
      { label: 'Kết thúc', value: 'Lao vào khí quyển Sao Mộc' },
    ],
  },
  'sc-juno': {
    nameVi: 'Tàu Juno',
    kind: 'Tàu quỹ đạo',
    facts: [
      { label: 'Phóng', value: '2011' },
      { label: 'Bay quanh Sao Mộc', value: 'Từ 2016' },
      { label: 'Quỹ đạo', value: 'Cực, qua sát đỉnh mây' },
    ],
  },
  'sc-mro': {
    nameVi: 'Tàu MRO',
    kind: 'Tàu quỹ đạo Sao Hỏa',
    facts: [
      { label: 'Phóng', value: '2005' },
      { label: 'Bay quanh Sao Hỏa', value: 'Từ 2006' },
      { label: 'Camera HiRISE', value: 'Thấy vật ~1 m trên mặt đất' },
    ],
  },
  'moon-ganymede': {
    nameVi: 'Ganymede',
    kind: 'Vệ tinh của Sao Mộc',
    facts: [
      { label: 'Bán kính', value: '2.634 km' },
      { label: 'Một vòng quỹ đạo', value: '7,15 ngày' },
      { label: 'Đặc biệt', value: 'Vệ tinh lớn nhất, có từ trường riêng' },
    ],
  },
  'moon-callisto': {
    nameVi: 'Callisto',
    kind: 'Vệ tinh của Sao Mộc',
    facts: [
      { label: 'Bán kính', value: '2.410 km' },
      { label: 'Một vòng quỹ đạo', value: '16,7 ngày' },
      { label: 'Đặc biệt', value: 'Bề mặt chi chít hố va chạm' },
    ],
  },
  'planet-saturn': {
    nameVi: 'Sao Thổ',
    kind: 'Hành tinh khí khổng lồ',
    facts: [
      { label: 'Bán kính', value: '58.232 km · 9× Trái Đất' },
      { label: 'Cách Mặt Trời', value: '9,5 AU' },
      { label: 'Một năm', value: '29,4 năm Trái Đất' },
    ],
  },
  'moon-mimas': {
    nameVi: 'Mimas',
    kind: 'Vệ tinh của Sao Thổ',
    facts: [
      { label: 'Bán kính', value: '198 km' },
      { label: 'Một vòng quỹ đạo', value: '0,94 ngày' },
      { label: 'Đặc biệt', value: 'Hố Herschel rộng ~130 km' },
    ],
  },
  'moon-enceladus': {
    nameVi: 'Enceladus',
    kind: 'Vệ tinh của Sao Thổ',
    facts: [
      { label: 'Bán kính', value: '252 km' },
      { label: 'Một vòng quỹ đạo', value: '1,37 ngày' },
      { label: 'Đặc biệt', value: 'Mạch phun hơi nước ở cực nam' },
    ],
  },
  'sc-cassini': {
    nameVi: 'Tàu Cassini',
    kind: 'Tàu quỹ đạo',
    facts: [
      { label: 'Phóng', value: '1997' },
      { label: 'Bay quanh Sao Thổ', value: '2004 – 2017' },
      { label: 'Kết thúc', value: 'Lao vào khí quyển Sao Thổ' },
    ],
  },
  'moon-titan': {
    nameVi: 'Titan',
    kind: 'Vệ tinh của Sao Thổ',
    facts: [
      { label: 'Bán kính', value: '2.575 km' },
      { label: 'Một vòng quỹ đạo', value: '15,9 ngày' },
      { label: 'Đặc biệt', value: 'Khí quyển dày, hồ methane lỏng' },
    ],
  },
  'planet-mars': {
    nameVi: 'Sao Hỏa',
    kind: 'Hành tinh đá',
    facts: [
      { label: 'Bán kính', value: '3.390 km' },
      { label: 'Cách Mặt Trời', value: '1,52 AU' },
      { label: 'Một năm', value: '687 ngày' },
    ],
  },
  'moon-phobos': {
    nameVi: 'Phobos',
    kind: 'Vệ tinh của Sao Hỏa',
    facts: [
      { label: 'Kích thước', value: '~22 km' },
      { label: 'Một vòng quỹ đạo', value: '7,7 giờ' },
      { label: 'Đặc biệt', value: 'Đang xoắn dần vào Sao Hỏa' },
    ],
  },
  'moon-deimos': {
    nameVi: 'Deimos',
    kind: 'Vệ tinh của Sao Hỏa',
    facts: [
      { label: 'Kích thước', value: '~12 km' },
      { label: 'Một vòng quỹ đạo', value: '30,3 giờ' },
      { label: 'Đặc biệt', value: 'Một trong những vệ tinh nhỏ nhất' },
    ],
  },
}

export function getStoryEntityFacts(entityId: string | null | undefined): StoryEntityFacts | null {
  if (!entityId) return null
  return STORY_ENTITY_FACTS[String(entityId).trim()] ?? null
}
