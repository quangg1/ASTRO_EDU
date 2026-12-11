/**
 * “Điều gì đã thay đổi?” — giải thích ngắn theo từng giai đoạn Earth History (stage id 0–21,
 * khớp earthHistoryData). Viết cho học sinh: mỗi dòng trả lời “so với giai đoạn trước, cái gì
 * khác đi và vì sao”. Nội dung bám theo đồng thuận khoa học; chỗ còn tranh luận ghi rõ.
 *
 * `conceptIds` là id thật trong services/api/data/concepts.json (cạnh `illustrates` của
 * knowledge graph — xem docs/plans/solar-encyclopedia-and-knowledge-graph.md §A.4).
 */

export type EarthChangeAspect = 'atmosphere' | 'surface' | 'life' | 'sky'

export interface EarthStageChange {
  aspect: EarthChangeAspect
  textVi: string
}

export interface EarthStageExplainer {
  /** Một câu: điều quan trọng nhất của giai đoạn. */
  headlineVi: string
  changes: EarthStageChange[]
  /** Vì sao giai đoạn này quan trọng với hôm nay. */
  takeawayVi?: string
  conceptIds?: string[]
}

export const EARTH_CHANGE_ASPECT_META: Record<EarthChangeAspect, { labelVi: string; icon: string }> = {
  atmosphere: { labelVi: 'Khí quyển', icon: '🌬️' },
  surface: { labelVi: 'Bề mặt & lục địa', icon: '🗺️' },
  life: { labelVi: 'Sự sống', icon: '🧬' },
  sky: { labelVi: 'Ngày & Mặt Trăng', icon: '🌙' },
}

export const EARTH_STAGE_EXPLAINERS: Record<number, EarthStageExplainer> = {
  0: {
    headlineVi: 'Trái Đất chưa thành hình — chỉ là bụi, đá và khí quay quanh Mặt Trời non trẻ.',
    changes: [
      { aspect: 'surface', textVi: 'Chưa có bề mặt: các khối đá va vào nhau và dính lại, lớn dần thành phôi hành tinh.' },
      { aspect: 'atmosphere', textVi: 'Chưa có khí quyển riêng; khí trong đĩa chủ yếu là hydro và heli.' },
    ],
    takeawayVi: 'Tuổi của Trái Đất (~4,54 tỷ năm) được đo bằng phân rã phóng xạ trong thiên thạch và đá cổ.',
    conceptIds: ['terrestrial_planet', 'precambrian'],
  },
  1: {
    headlineVi: 'Một cú va chạm khổng lồ tạo ra Mặt Trăng.',
    changes: [
      { aspect: 'surface', textVi: 'Va chạm làm nóng chảy phần lớn hành tinh — mọi lớp vỏ trước đó bị xóa sạch.' },
      { aspect: 'sky', textVi: 'Mặt Trăng mới hình thành ở rất gần, trông to hơn nhiều lần so với ngày nay; Trái Đất tự quay rất nhanh (ngày chỉ vài giờ).' },
    ],
    takeawayVi: 'Mặt Trăng giữ trục quay Trái Đất ổn định — một lý do khí hậu Trái Đất không dao động quá dữ dội.',
    conceptIds: ['tidal_forces'],
  },
  2: {
    headlineVi: 'Bề mặt là biển đá nóng chảy; bầu khí quyển đầu tiên thoát ra từ lòng đất.',
    changes: [
      { aspect: 'atmosphere', textVi: 'Hơi nước, CO₂ và nitơ thoát ra từ magma — khí quyển dày, nóng, không có oxy tự do.' },
      { aspect: 'surface', textVi: 'Vật chất nặng (sắt, niken) chìm vào tâm tạo lõi; đá nhẹ nổi lên trên.' },
    ],
    takeawayVi: 'Lõi sắt hình thành sớm về sau tạo ra từ trường — tấm khiên chắn gió Mặt Trời.',
    conceptIds: ['atmosphere'],
  },
  3: {
    headlineVi: 'Trái Đất nguội đi: lớp vỏ rắn đầu tiên và những cơn mưa đầu tiên.',
    changes: [
      { aspect: 'surface', textVi: 'Magma đông cứng thành vỏ mỏng; zircon cổ ~4,4 tỷ năm cho thấy đã có đá kiểu lục địa.' },
      { aspect: 'atmosphere', textVi: 'Hơi nước ngưng tụ thành mưa, bắt đầu lấp đầy các vùng trũng thành biển.' },
      { aspect: 'sky', textVi: 'Thủy triều do Mặt Trăng gần gây ma sát, làm Trái Đất quay chậm dần và đẩy Mặt Trăng ra xa — quá trình vẫn tiếp diễn tới nay (~3,8 cm/năm).' },
    ],
    conceptIds: ['tidal_forces', 'precambrian'],
  },
  4: {
    headlineVi: 'Mưa thiên thạch dày đặc dội xuống Trái Đất và Mặt Trăng.',
    changes: [
      { aspect: 'surface', textVi: 'Nhiều hố va chạm lớn; vết tích trên Trái Đất đã bị kiến tạo xóa, nhưng Mặt Trăng còn lưu lại các “biển” tối.' },
      { aspect: 'atmosphere', textVi: 'Tiểu hành tinh và sao chổi có thể mang thêm nước và phân tử hữu cơ.' },
    ],
    takeawayVi: 'Nhìn các hố trên Mặt Trăng là nhìn vào “cuốn sổ ghi chép” va chạm mà Trái Đất đã mất.',
    conceptIds: ['asteroid'],
  },
  5: {
    headlineVi: 'Trái Đất trở thành một hành tinh đại dương.',
    changes: [
      { aspect: 'surface', textVi: 'Đại dương phủ gần như toàn cầu; lục địa chỉ là các đảo núi lửa và mảnh nhỏ.' },
      { aspect: 'atmosphere', textVi: 'Giàu CO₂ (và có thể metan) — hiệu ứng nhà kính giữ hành tinh đủ ấm dù Mặt Trời khi đó mờ hơn ~25%.' },
      { aspect: 'life', textVi: 'Sự sống vi sinh có thể bắt đầu gần miệng phun thủy nhiệt — bằng chứng giai đoạn này còn tranh luận.' },
    ],
    takeawayVi: '“Nghịch lý Mặt Trời trẻ mờ”: khí nhà kính là chìa khóa giải thích vì sao biển không đóng băng.',
    conceptIds: ['greenhouse_effect', 'precambrian'],
  },
  6: {
    headlineVi: 'Sự sống để lại dấu vết chắc chắn: stromatolite do thảm vi khuẩn xây nên.',
    changes: [
      { aspect: 'life', textVi: 'Vi sinh vật sống thành thảm ở vùng nước nông, bẫy trầm tích thành các lớp đá stromatolite.' },
      { aspect: 'atmosphere', textVi: 'Vẫn gần như không có O₂ — nếu có oxy sinh ra, nó bị sắt hòa tan và khí núi lửa tiêu thụ ngay.' },
      { aspect: 'surface', textVi: 'Các lục địa nhỏ bắt đầu lớn dần nhờ hoạt động núi lửa và kiến tạo.' },
    ],
    conceptIds: ['precambrian'],
  },
  7: {
    headlineVi: 'Oxy lần đầu tích tụ trong không khí — thay đổi hóa học lớn nhất của khí quyển.',
    changes: [
      { aspect: 'atmosphere', textVi: 'O₂ tăng từ gần 0 lên khoảng vài phần trăm mức ngày nay; metan (khí nhà kính) bị oxy phá hủy.' },
      { aspect: 'surface', textVi: 'Sắt trong biển bị oxy hóa và lắng thành quặng sắt dải; đá đỏ xuất hiện trên đất liền; băng hà Huronian phủ rộng.' },
      { aspect: 'life', textVi: 'Vi khuẩn lam quang hợp là “thủ phạm”; nhiều vi sinh vật kỵ khí bị đẩy vào nơi thiếu oxy.' },
      { aspect: 'sky', textVi: 'Một ngày dài khoảng 17–18 giờ (ước từ nhịp trầm tích ~2,46 tỷ năm).' },
    ],
    takeawayVi: 'Không có sự kiện này thì không có tầng ozone và không có động vật thở oxy.',
    conceptIds: ['atmosphere', 'precambrian'],
  },
  8: {
    headlineVi: 'Băng phủ tới gần xích đạo — Trái Đất trắng xóa nhìn từ không gian.',
    changes: [
      { aspect: 'surface', textVi: 'Sông băng chạm tới vùng nhiệt đới; siêu lục địa Rodinia đang tách ra.' },
      { aspect: 'atmosphere', textVi: 'CO₂ từ núi lửa tích dần vì không bị đá phong hóa hấp thụ; khi đủ cao, hiệu ứng nhà kính làm băng tan nhanh.' },
      { aspect: 'life', textVi: 'Sự sống vẫn chủ yếu là vi sinh và tảo; sau băng hà, sinh vật đa bào lớn (Ediacara) xuất hiện.' },
    ],
    takeawayVi: 'Vòng điều hòa CO₂ – phong hóa đá là “bộ điều nhiệt” dài hạn của Trái Đất.',
    conceptIds: ['greenhouse_effect', 'precambrian'],
  },
  9: {
    headlineVi: 'Động vật bùng nổ: phần lớn các “bản thiết kế cơ thể” xuất hiện trong thời gian ngắn.',
    changes: [
      { aspect: 'life', textVi: 'Bọ ba thùy, chân khớp, thân mềm, da gai, tổ tiên động vật có xương sống; vỏ cứng và mắt trở nên phổ biến.' },
      { aspect: 'atmosphere', textVi: 'Oxy đã đủ cao cho động vật lớn hơn và hoạt động nhiều hơn; CO₂ cao, khí hậu ấm.' },
      { aspect: 'surface', textVi: 'Đất liền vẫn trơ trọi — chưa có thực vật; biển nông phủ rìa các lục địa.' },
    ],
    takeawayVi: 'Từ đây trở đi là Liên đại Hiển Sinh — “sự sống hiển hiện” — dù nó chỉ chiếm ~12% lịch sử Trái Đất.',
    conceptIds: ['paleozoic'],
  },
  10: {
    headlineVi: 'Biển đầy sự sống, và cây cỏ đầu tiên bò lên bờ.',
    changes: [
      { aspect: 'life', textVi: 'Rạn san hô, tay cuộn, ốc anh vũ, cá không hàm; thực vật nhỏ giống rêu lên cạn.' },
      { aspect: 'surface', textVi: 'Lục địa Gondwana trôi về phía nam cực; băng hà cuối kỷ làm mực nước biển hạ mạnh.' },
      { aspect: 'atmosphere', textVi: 'Thực vật trên cạn bắt đầu tham gia hút CO₂ — tiền đề cho làm lạnh khí hậu.' },
    ],
    takeawayVi: 'Cuối kỷ là đại tuyệt chủng đầu tiên trong năm lần lớn (“Big Five”).',
    conceptIds: ['paleozoic'],
  },
  11: {
    headlineVi: 'Rừng đầu tiên mọc lên, cá thống trị biển và tiến sát ngưỡng lên cạn.',
    changes: [
      { aspect: 'life', textVi: 'Cá giáp khổng lồ, cá mập sơ khai, cá vây thùy; động vật bốn chân đầu tiên ở cuối kỷ.' },
      { aspect: 'surface', textVi: 'Rễ cây phá vỡ đá, tạo đất thật sự; sông ngòi chảy ổn định hơn.' },
      { aspect: 'atmosphere', textVi: 'Rừng hút mạnh CO₂ — một nguyên nhân khí hậu lạnh đi và đại dương thiếu oxy cuối kỷ.' },
    ],
    conceptIds: ['paleozoic'],
  },
  12: {
    headlineVi: 'Rừng đầm lầy khổng lồ chôn vùi carbon — sinh ra than đá.',
    changes: [
      { aspect: 'atmosphere', textVi: 'Oxy lên mức cao nhất lịch sử (ước ~30–35%), CO₂ xuống thấp; băng hà xuất hiện ở cực nam.' },
      { aspect: 'life', textVi: 'Côn trùng khổng lồ, lưỡng cư phổ biến, bò sát đầu tiên với trứng có màng ối.' },
      { aspect: 'surface', textVi: 'Các lục địa nhập dần thành siêu lục địa Pangaea.' },
    ],
    takeawayVi: 'Than đá ta đốt hôm nay phần lớn là carbon được rừng kỷ Than Đá cất giữ hơn 300 triệu năm.',
    conceptIds: ['paleozoic', 'greenhouse_effect'],
  },
  13: {
    headlineVi: 'Thảm họa lớn nhất lịch sử sự sống: phần lớn loài biến mất.',
    changes: [
      { aspect: 'atmosphere', textVi: 'Núi lửa Siberia thải CO₂ và khí độc; Trái Đất nóng lên mạnh, biển bị axit hóa và thiếu oxy.' },
      { aspect: 'life', textVi: 'Ước tính 80–90% loài sinh vật biển biến mất; bọ ba thùy tuyệt chủng; rừng trên cạn sụp đổ.' },
      { aspect: 'surface', textVi: 'Pangaea hoàn chỉnh — một khối lục địa với nội địa khô hạn.' },
    ],
    takeawayVi: 'Bài học về tốc độ: CO₂ tăng nhanh có thể phá vỡ hệ sinh thái toàn cầu.',
    conceptIds: ['greenhouse_effect', 'paleozoic'],
  },
  14: {
    headlineVi: 'Sự sống hồi phục — khủng long và tổ tiên thú có vú xuất hiện.',
    changes: [
      { aspect: 'life', textVi: 'Những khủng long đầu tiên còn nhỏ; bò sát biển, thằn lằn bay, thú có vú sơ khai cùng xuất hiện.' },
      { aspect: 'surface', textVi: 'Pangaea bắt đầu nứt ra; nội địa có sa mạc rộng.' },
      { aspect: 'atmosphere', textVi: 'Khí hậu nóng, CO₂ cao; không có băng ở hai cực.' },
    ],
    conceptIds: ['tectonic'],
  },
  15: {
    headlineVi: 'Thời hoàng kim của khủng long khổng lồ — và chim xuất hiện.',
    changes: [
      { aspect: 'surface', textVi: 'Pangaea tách đôi; Đại Tây Dương non trẻ mở ra, biển nông tràn vào lục địa.' },
      { aspect: 'life', textVi: 'Khủng long chân thằn lằn dài hơn 20 m; rừng cây hạt trần; Archaeopteryx nối khủng long với chim.' },
      { aspect: 'atmosphere', textVi: 'Ấm và ẩm hơn kỷ Tam Điệp; CO₂ cao hơn nhiều so với nay.' },
    ],
    conceptIds: ['tectonic'],
  },
  16: {
    headlineVi: 'Hoa nở lần đầu, biển dâng cao, khủng long đạt đỉnh đa dạng.',
    changes: [
      { aspect: 'life', textVi: 'Thực vật có hoa và côn trùng thụ phấn lan rộng; Tyrannosaurus, Triceratops ở cuối kỷ.' },
      { aspect: 'surface', textVi: 'Mực nước biển cao hơn nay hàng trăm mét; đá phấn từ vỏ tảo nổi tích dày.' },
      { aspect: 'atmosphere', textVi: 'Một trong những thời kỳ ấm nhất; không có chỏm băng ổn định.' },
    ],
    conceptIds: ['greenhouse_effect'],
  },
  17: {
    headlineVi: 'Một tiểu hành tinh kết thúc kỷ nguyên khủng long trong vài năm.',
    changes: [
      { aspect: 'atmosphere', textVi: 'Bụi và sol khí lưu huỳnh che nắng, quang hợp gần như ngừng; sau đó CO₂ gây ấm lên.' },
      { aspect: 'life', textVi: 'Khoảng 75% loài biến mất; chỉ khủng long có lông vũ (chim) sống sót; thú có vú nhỏ thoát nạn.' },
      { aspect: 'surface', textVi: 'Hố Chicxulub ~180 km; sóng thần, cháy rừng; lớp sét giàu iridi phủ toàn cầu.' },
    ],
    takeawayVi: 'Lý do NASA thử nghiệm làm lệch hướng tiểu hành tinh (sứ mệnh DART, 2022).',
    conceptIds: ['asteroid', 'impact_melt_spherule'],
  },
  18: {
    headlineVi: 'Thú có vú lấp chỗ trống — cá voi, dơi, linh trưởng ra đời.',
    changes: [
      { aspect: 'life', textVi: 'Thú có vú tăng kích thước và đa dạng nhanh; chim đa dạng; rừng nhiệt đới mở rộng.' },
      { aspect: 'atmosphere', textVi: 'Rất ấm, có đợt nóng đột ngột ~56 triệu năm (PETM) do carbon thoát ra nhanh.' },
      { aspect: 'surface', textVi: 'Ấn Độ va vào châu Á, Himalaya bắt đầu trồi lên; Nam Cực tách khỏi Úc.' },
    ],
    conceptIds: ['tectonic', 'greenhouse_effect'],
  },
  19: {
    headlineVi: 'Thế giới nguội và khô dần — đồng cỏ thay rừng ở nhiều nơi.',
    changes: [
      { aspect: 'atmosphere', textVi: 'CO₂ giảm về gần mức tiền công nghiệp; băng Nam Cực lớn và ổn định.' },
      { aspect: 'life', textVi: 'Cỏ lan rộng, thú ăn cỏ chạy nhanh, vượn lớn đa dạng ở châu Phi và châu Á.' },
      { aspect: 'surface', textVi: 'Himalaya và Tây Tạng cao dần, góp phần hình thành gió mùa châu Á — khí hậu Việt Nam ngày nay.' },
    ],
    conceptIds: ['tectonic'],
  },
  20: {
    headlineVi: 'Kỷ băng hà: băng phủ Bắc bán cầu, biển rút xa, con người tỏa khắp thế giới.',
    changes: [
      { aspect: 'surface', textVi: 'Mực nước biển thấp hơn nay ~120 m — thềm Biển Đông là đồng bằng, có thể đi bộ từ Đông Dương sang Borneo.' },
      { aspect: 'atmosphere', textVi: 'CO₂ chỉ ~190 ppm; nhiệt độ trung bình thấp hơn nay khoảng 6 °C.' },
      { aspect: 'life', textVi: 'Voi ma mút, tê giác lông, Homo sapiens; người Neanderthal tuyệt chủng không lâu trước đó.' },
    ],
    takeawayVi: 'Chu kỳ băng hà – gian băng do thay đổi nhỏ của quỹ đạo Trái Đất (chu kỳ Milankovitch) điều khiển.',
    conceptIds: ['greenhouse_effect'],
  },
  21: {
    headlineVi: 'Một loài — con người — trở thành lực địa chất.',
    changes: [
      { aspect: 'atmosphere', textVi: 'CO₂ tăng từ ~280 lên hơn 420 ppm trong khoảng 200 năm, nhanh hơn hầu hết biến đổi tự nhiên.' },
      { aspect: 'surface', textVi: 'Băng tan, mực nước biển dâng (~3–4 mm/năm), đe dọa đồng bằng sông Cửu Long.' },
      { aspect: 'life', textVi: 'Tốc độ mất loài hiện nay cao hơn nhiều so với mức nền tự nhiên trong hồ sơ hóa thạch.' },
      { aspect: 'sky', textVi: 'Ngày dài 24 giờ và vẫn đang dài thêm ~1,7 mili giây mỗi thế kỷ; Mặt Trăng lùi xa ~3,8 cm/năm.' },
    ],
    takeawayVi: 'Hồ sơ địa chất cho thấy hậu quả của CO₂ tăng nhanh — đó là lý do ta học lịch sử Trái Đất.',
    conceptIds: ['greenhouse_effect', 'atmosphere'],
  },
}

export function getEarthStageExplainer(stageId: number): EarthStageExplainer | null {
  return EARTH_STAGE_EXPLAINERS[stageId] ?? null
}
