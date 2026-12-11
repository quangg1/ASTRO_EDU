/**
 * Nội dung học tập tiếng Việt cho La bàn chòm sao (bổ sung dữ liệu Stellarium/HIP).
 * Key = slug IAU (`constellation-western-<slug>`).
 */

export type ConstellationGuideVi = {
  /** Câu chuyện / thần thoại — 2–3 câu. */
  storyVi: string
  /** Cách tìm trên bầu trời. */
  findVi: string
  /** Góc Việt Nam / Á Đông (nếu có). */
  folkVi?: string
  /** Điểm nhấn để quan sát (tinh vân, cụm sao, mưa sao băng…). */
  highlightsVi?: string[]
}

/** Tên tiếng Việt phổ biến (Hán-Việt) cho chòm sao IAU. */
export const CONSTELLATION_NAME_VI: Record<string, string> = {
  andromeda: 'Tiên Nữ',
  aquarius: 'Bảo Bình',
  aquila: 'Thiên Ưng',
  ara: 'Thiên Đàn',
  aries: 'Bạch Dương',
  auriga: 'Ngự Phu',
  bootes: 'Mục Phu',
  cancer: 'Cự Giải',
  'canes-venatici': 'Lạp Khuyển',
  'canis-major': 'Đại Khuyển',
  'canis-minor': 'Tiểu Khuyển',
  capricornus: 'Ma Kết',
  carina: 'Thuyền Để',
  cassiopeia: 'Tiên Hậu',
  centaurus: 'Bán Nhân Mã',
  cepheus: 'Tiên Vương',
  cetus: 'Kình Ngư',
  columba: 'Thiên Cáp',
  'coma-berenices': 'Hậu Phát',
  'corona-australis': 'Nam Miện',
  'corona-borealis': 'Bắc Miện',
  corvus: 'Ô Nha',
  crater: 'Cự Tước',
  crux: 'Nam Thập Tự',
  cygnus: 'Thiên Nga',
  delphinus: 'Hải Đồn',
  dorado: 'Kiếm Ngư',
  draco: 'Thiên Long',
  equuleus: 'Tiểu Mã',
  eridanus: 'Ba Giang',
  gemini: 'Song Tử',
  grus: 'Thiên Hạc',
  hercules: 'Vũ Tiên',
  hydra: 'Trường Xà',
  hydrus: 'Thủy Xà',
  leo: 'Sư Tử',
  'leo-minor': 'Tiểu Sư',
  lepus: 'Thiên Thố',
  libra: 'Thiên Bình',
  lupus: 'Sài Lang',
  lyra: 'Thiên Cầm',
  monoceros: 'Kỳ Lân',
  ophiuchus: 'Xà Phu',
  orion: 'Lạp Hộ',
  pavo: 'Khổng Tước',
  pegasus: 'Phi Mã',
  perseus: 'Anh Tiên',
  phoenix: 'Phượng Hoàng',
  pisces: 'Song Ngư',
  'piscis-austrinus': 'Nam Ngư',
  puppis: 'Thuyền Vĩ',
  sagitta: 'Thiên Tiễn',
  sagittarius: 'Nhân Mã',
  scorpius: 'Thiên Yết',
  scutum: 'Thuẫn Bài',
  serpens: 'Cự Xà',
  taurus: 'Kim Ngưu',
  triangulum: 'Tam Giác',
  'triangulum-australe': 'Nam Tam Giác',
  tucana: 'Đỗ Quyên',
  'ursa-major': 'Đại Hùng',
  'ursa-minor': 'Tiểu Hùng',
  vela: 'Thuyền Phàm',
  virgo: 'Xử Nữ',
  vulpecula: 'Hồ Ly',
}

/** Tên Hán-Việt / dân gian cho một số sao sáng (tên IAU → tiếng Việt). */
export const STAR_NAME_VI: Record<string, string> = {
  Sirius: 'Thiên Lang',
  Canopus: 'Lão Nhân',
  Arcturus: 'Đại Giác',
  Vega: 'Chức Nữ',
  Altair: 'Ngưu Lang',
  Polaris: 'sao Bắc Cực',
  Antares: 'Tâm Tú Nhị',
  Spica: 'Giác Tú Nhất',
  Aldebaran: 'Tất Tú Ngũ',
  Regulus: 'Hiên Viên Thập Tứ',
  Deneb: 'Thiên Tân Tứ',
  Capella: 'Ngũ Xa Nhị',
  Rigel: 'Sâm Tú Thất',
  Betelgeuse: 'Sâm Tú Tứ',
  Procyon: 'Nam Hà Tam',
  Pollux: 'Bắc Hà Tam',
  Castor: 'Bắc Hà Nhị',
  Fomalhaut: 'Bắc Lạc Sư Môn',
}

export const CONSTELLATION_GUIDE_VI: Record<string, ConstellationGuideVi> = {
  orion: {
    storyVi:
      'Orion là chàng thợ săn khổng lồ trong thần thoại Hy Lạp. Chuyện kể rằng chàng bị một con bọ cạp đốt chết, nên các vị thần đặt hai bên ở hai đầu bầu trời: khi Thiên Yết mọc thì Lạp Hộ lặn.',
    findVi:
      'Tìm ba ngôi sao sáng xếp thẳng hàng sát nhau — đó là “thắt lưng” (Mintaka, Alnilam, Alnitak). Phía trên là Betelgeuse đỏ cam, phía dưới là Rigel trắng xanh.',
    folkVi:
      'Ở nhiều vùng quê Việt Nam, thắt lưng và “thanh kiếm” bên dưới được gọi là sao Cày vì trông như chiếc cày.',
    highlightsVi: [
      'Tinh vân Lạp Hộ (M42) — vệt mờ dưới thắt lưng, thấy được bằng mắt thường ở nơi trời tối',
      'Betelgeuse là sao siêu khổng lồ đỏ, một ngày nào đó sẽ nổ thành siêu tân tinh',
    ],
  },
  'ursa-major': {
    storyVi:
      'Đại Hùng là con gấu lớn. Thần thoại Hy Lạp kể nàng Callisto bị biến thành gấu rồi được thần Zeus đưa lên trời.',
    findVi:
      'Bảy sao sáng tạo thành cái gáo — Bắc Đẩu. Nối hai sao ở mép gáo (Merak → Dubhe) rồi kéo dài khoảng 5 lần sẽ gặp sao Bắc Cực.',
    folkVi: 'Người Việt gọi bảy sao hình gáo là sao Bắc Đẩu, dùng để tìm hướng Bắc từ xưa.',
    highlightsVi: ['Mizar và Alcor ở cán gáo — cặp sao đôi dùng để “thử mắt” từ thời cổ đại'],
  },
  'ursa-minor': {
    storyVi:
      'Tiểu Hùng là con gấu nhỏ, chứa sao Bắc Cực (Polaris) ở đầu đuôi. Trục Trái Đất chỉ gần như thẳng vào ngôi sao này nên nó gần như đứng yên.',
    findVi:
      'Dùng hai sao chỉ hướng của Bắc Đẩu để tìm Polaris. Độ cao của Polaris trên chân trời Bắc bằng đúng vĩ độ nơi bạn đứng.',
    highlightsVi: ['Ở TP.HCM Polaris chỉ cao ~11°, ở Hà Nội ~21°, ở Bắc Cực thì ngay đỉnh đầu'],
  },
  cassiopeia: {
    storyVi:
      'Tiên Hậu là hoàng hậu kiêu ngạo vì sắc đẹp của mình. Để trừng phạt, nàng bị buộc vào ghế và quay mãi quanh thiên cực, có lúc chúc ngược đầu xuống.',
    findVi:
      'Năm sao sáng tạo hình chữ W (hoặc M). Tiên Hậu nằm đối diện Bắc Đẩu qua sao Bắc Cực — khi Bắc Đẩu thấp thì Tiên Hậu cao.',
    highlightsVi: ['Nằm giữa Ngân Hà — ống nhòm quét quanh đây thấy rất nhiều cụm sao'],
  },
  crux: {
    storyVi:
      'Nam Thập Tự là chòm sao nhỏ nhất trong 88 chòm sao, nhưng nổi tiếng nhất bầu trời Nam. Nó xuất hiện trên quốc kỳ của Úc, New Zealand, Brazil, Papua New Guinea và Samoa.',
    findVi:
      'Bốn sao sáng tạo hình chữ thập nhỏ. Kéo dài trục dài (Gacrux → Acrux) khoảng 4,5 lần sẽ tới gần thiên cực Nam. Hai sao rất sáng bên cạnh là “sao chỉ hướng” của Bán Nhân Mã.',
    folkVi:
      'Từ Việt Nam, Nam Thập Tự chỉ hiện thấp ở chân trời Nam vào các buổi tối tháng 4–6 — miền Nam thấy rõ hơn miền Bắc.',
    highlightsVi: ['Túi Than (Coalsack) — đám mây bụi tối ngay cạnh chữ thập'],
  },
  scorpius: {
    storyVi:
      'Thiên Yết (Bọ Cạp) là con bọ cạp đã hạ gục thợ săn Orion. Vì vậy hai chòm không bao giờ cùng xuất hiện trên bầu trời.',
    findVi:
      'Tìm sao đỏ rực Antares (“đối thủ của sao Hỏa”) làm tim bọ cạp, rồi lần theo chuỗi sao cong như móc câu xuống phía đuôi.',
    folkVi:
      'Dân gian Việt Nam gọi đây là sao Thần Nông; nông dân xưa nhìn vị trí của nó để đoán mùa vụ.',
    highlightsVi: ['Đẹp nhất các tối tháng 6–8, khi đuôi bọ cạp nằm trên dải Ngân Hà dày đặc'],
  },
  sagittarius: {
    storyVi:
      'Nhân Mã là cung thủ nửa người nửa ngựa nhắm mũi tên vào tim Bọ Cạp. Hướng của chòm sao này chính là hướng về tâm Dải Ngân Hà.',
    findVi:
      'Các sao sáng tạo thành hình “ấm trà” ngay bên trái (phía Đông) đuôi Bọ Cạp; “hơi nước” bốc lên từ vòi ấm chính là Ngân Hà.',
    highlightsVi: [
      'Tâm Ngân Hà chứa hố đen siêu nặng Sagittarius A*, nặng khoảng 4 triệu lần Mặt Trời',
      'Rất nhiều tinh vân, cụm sao: Lagoon (M8), Trifid (M20)',
    ],
  },
  cygnus: {
    storyVi:
      'Thiên Nga bay dọc theo Dải Ngân Hà, còn gọi là “Thập tự phương Bắc”. Sao Deneb ở đuôi là một trong những ngôi sao có độ sáng thật lớn nhất mà mắt thường thấy được.',
    findVi:
      'Deneb cùng Vega (Thiên Cầm) và Altair (Thiên Ưng) tạo thành Tam giác mùa hè — rất dễ thấy các tối tháng 7–10.',
    highlightsVi: ['Albireo ở mỏ thiên nga — qua kính nhỏ là cặp sao vàng và xanh rất đẹp'],
  },
  lyra: {
    storyVi:
      'Thiên Cầm là cây đàn lia của Orpheus. Sao chủ Vega cách chúng ta 25 năm ánh sáng và là một trong những sao sáng nhất bầu trời.',
    findVi:
      'Vega là sao trắng xanh rất sáng ở đỉnh Tam giác mùa hè; cạnh nó là một hình bình hành nhỏ gồm bốn sao mờ hơn.',
    folkVi:
      'Vega chính là Chức Nữ trong chuyện Ngưu Lang – Chức Nữ: hai người bị Ngân Hà chia cắt, mỗi năm gặp nhau một lần vào đêm 7/7 âm lịch, mùa mưa ngâu.',
    highlightsVi: [
      'Do Trái Đất lắc trục, khoảng 12.000 năm nữa Vega sẽ là “sao Bắc Cực”',
      'Tinh vân Chiếc Nhẫn (M57)',
    ],
  },
  aquila: {
    storyVi:
      'Thiên Ưng là con đại bàng mang sấm sét cho thần Zeus. Sao chủ Altair tự quay rất nhanh — một vòng chỉ khoảng 9 giờ — nên bị dẹt ở hai cực.',
    findVi:
      'Altair là sao sáng ở đỉnh phía Nam của Tam giác mùa hè, kẹp giữa hai sao mờ hơn thành một hàng ngắn.',
    folkVi: 'Altair là chàng Ngưu Lang, đứng bên kia Ngân Hà nhìn sang Chức Nữ (Vega).',
  },
  leo: {
    storyVi:
      'Sư Tử là con sư tử xứ Nemea bị người hùng Heracles hạ gục. Đây là một trong số ít chòm sao trông thực sự giống tên gọi.',
    findVi:
      'Tìm hình “dấu hỏi ngược” (cái liềm) làm đầu sư tử, dưới cùng là sao sáng Regulus; phía sau là tam giác làm thân và đuôi.',
    highlightsVi: ['Mưa sao băng Sư Tử (Leonids) giữa tháng 11 tỏa ra từ vùng này'],
  },
  taurus: {
    storyVi:
      'Kim Ngưu là con bò tót mà thần Zeus hóa thân để đưa công chúa Europa đi. Mắt bò là sao đỏ cam Aldebaran.',
    findVi:
      'Kéo dài thắt lưng Lạp Hộ lên phía trên bên phải sẽ gặp Aldebaran nằm trong hình chữ V (cụm Hyades), xa hơn nữa là cụm sao Rua.',
    folkVi: 'Cụm Pleiades trong chòm này chính là sao Rua mà ông bà ta dùng để xem mùa.',
    highlightsVi: [
      'Cụm sao Rua (M45) — 6–7 sao nhỏ sát nhau, rất dễ thấy',
      'Tinh vân Con Cua (M1) — tàn tích siêu tân tinh năm 1054 được các nhà thiên văn Trung Hoa ghi lại',
    ],
  },
  gemini: {
    storyVi:
      'Song Tử là cặp anh em sinh đôi Castor và Pollux. Thực ra Castor là một hệ gồm 6 ngôi sao quay quanh nhau.',
    findVi:
      'Hai sao sáng gần nhau Castor và Pollux nằm phía trên bên trái Lạp Hộ, mỗi sao dẫn một hàng sao làm thân hai anh em.',
    highlightsVi: ['Mưa sao băng Song Tử (Geminids) giữa tháng 12 — một trong những trận đẹp nhất năm'],
  },
  'canis-major': {
    storyVi:
      'Đại Khuyển là chú chó săn trung thành của Orion. Nó chứa Sirius — ngôi sao sáng nhất bầu trời đêm, cách chúng ta chỉ 8,6 năm ánh sáng.',
    findVi:
      'Kéo dài thắt lưng Lạp Hộ xuống phía dưới bên trái sẽ gặp Sirius sáng lấp lánh, thường nhấp nháy đủ màu khi còn thấp.',
    folkVi: 'Trong thiên văn cổ Á Đông, Sirius được gọi là sao Thiên Lang (chó sói trời).',
  },
  centaurus: {
    storyVi:
      'Bán Nhân Mã là thầy Chiron nửa người nửa ngựa. Chòm này chứa Alpha Centauri — hệ sao gần Mặt Trời nhất, cách 4,4 năm ánh sáng, trong đó có Proxima Centauri.',
    findVi:
      'Hai sao rất sáng Rigil Kentaurus và Hadar nằm cạnh Nam Thập Tự, cùng chỉ về phía chữ thập.',
    highlightsVi: ['Omega Centauri — cụm sao cầu lớn nhất Ngân Hà, nhìn như một ngôi sao nhòe'],
  },
  carina: {
    storyVi:
      'Thuyền Để là sống thuyền của con tàu Argo trong truyền thuyết Jason. Sao Canopus của nó là sao sáng thứ hai bầu trời đêm, chỉ sau Sirius.',
    findVi:
      'Canopus nằm thấp ở phía Nam bên dưới Sirius; ở miền Nam Việt Nam có thể thấy nó các tối tháng 1–3.',
    folkVi: 'Người xưa ở Á Đông gọi Canopus là sao Lão Nhân, tượng trưng cho sự trường thọ.',
    highlightsVi: ['Tinh vân Carina — một trong những tinh vân sáng nhất, chứa sao khổng lồ Eta Carinae'],
  },
  andromeda: {
    storyVi:
      'Tiên Nữ là công chúa bị xích vào đá làm mồi cho quái vật biển, rồi được người hùng Perseus giải cứu.',
    findVi:
      'Từ góc Đông Bắc của Hình vuông lớn Phi Mã, lần theo hai hàng sao cong về phía Tiên Hậu.',
    highlightsVi: [
      'Thiên hà Tiên Nữ (M31) cách 2,5 triệu năm ánh sáng — vật thể xa nhất mắt thường thấy được, ở nơi trời tối',
    ],
  },
  perseus: {
    storyVi:
      'Anh Tiên là người hùng Perseus — người chém đầu quỷ Medusa và cứu công chúa Andromeda.',
    findVi: 'Nằm giữa Tiên Hậu và cụm sao Rua, dọc theo Ngân Hà mùa thu.',
    highlightsVi: [
      'Algol — “sao quỷ” cứ khoảng 2,9 ngày lại mờ đi vì bị sao đồng hành che',
      'Mưa sao băng Anh Tiên (Perseids) đạt đỉnh khoảng 12–13/8',
    ],
  },
  pegasus: {
    storyVi:
      'Phi Mã là con ngựa có cánh sinh ra từ máu của Medusa. Năm 1995, hành tinh đầu tiên quanh một ngôi sao giống Mặt Trời được tìm thấy ở chòm này (51 Pegasi b).',
    findVi: 'Tìm bốn sao tạo thành một hình vuông lớn — “Hình vuông Phi Mã” — cao trên trời các tối tháng 9–11.',
  },
  bootes: {
    storyVi:
      'Mục Phu là người chăn bò lùa đàn gấu quanh thiên cực. Sao Arcturus của chòm là sao khổng lồ cam, sáng thứ tư bầu trời đêm.',
    findVi: 'Lần theo đường cong của cán Bắc Đẩu và “đi tiếp theo vòng cung” sẽ tới Arcturus.',
    folkVi: 'Trong thiên văn cổ Á Đông, Arcturus là sao Đại Giác.',
  },
  virgo: {
    storyVi:
      'Xử Nữ là nữ thần mùa màng cầm bông lúa. Hướng này nhìn ra cụm thiên hà Xử Nữ với hơn một nghìn thiên hà.',
    findVi: 'Từ Arcturus, tiếp tục đường cong của cán Bắc Đẩu thêm một đoạn nữa sẽ gặp Spica trắng xanh.',
  },
}

export function constellationSlugFromTargetId(targetId: string): string | null {
  const t = String(targetId || '').trim()
  if (!t.startsWith('constellation-western-')) return null
  return t.slice('constellation-western-'.length) || null
}

export function getConstellationGuideVi(targetId: string): ConstellationGuideVi | null {
  const slug = constellationSlugFromTargetId(targetId)
  return slug ? (CONSTELLATION_GUIDE_VI[slug] ?? null) : null
}

export function getConstellationNameVi(targetId: string): string | null {
  const slug = constellationSlugFromTargetId(targetId)
  return slug ? (CONSTELLATION_NAME_VI[slug] ?? null) : null
}

/** Chòm sao có câu chuyện tuyển chọn — lọc “Nổi tiếng” trong danh mục. */
export function isFeaturedConstellation(targetId: string): boolean {
  return getConstellationGuideVi(targetId) != null
}
