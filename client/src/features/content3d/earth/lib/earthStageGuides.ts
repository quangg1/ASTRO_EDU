/**
 * Nội dung mở rộng cho từng giai đoạn “Lịch sử sâu” (stage id 0–21, khớp earthHistoryData).
 * Hiển thị ở panel trái: “Nếu bạn đứng ở đó”, sinh vật tiêu biểu, lục địa & khí hậu,
 * bằng chứng, câu hỏi suy ngẫm.
 *
 * Nguyên tắc: bám đồng thuận khoa học; số liệu không chắc thì ghi khoảng hoặc “ước tính”;
 * chỗ còn tranh luận ghi rõ. Độ dài ngày khớp earthStageTelemetry (giá trị mô hình).
 * Giai đoạn chưa có sự sống (0–4) không có mục sinh vật.
 */
import type { EarthStageGuide } from './earthHistoryTypes'

export const EARTH_STAGE_GUIDES: Record<number, EarthStageGuide> = {
  0: {
    scene: {
      landscapeVi:
        'Không có mặt đất để đứng. Quanh bạn là bụi, sỏi và những khối đá trôi trong đĩa khí, va vào nhau rồi dính lại thành “phôi hành tinh” (planetesimal — khối đá rộng vài km đến hàng trăm km).',
      skyVi:
        'Mặt Trời non trẻ còn hoạt động dữ dội, bùng sáng thất thường, nhìn qua màn khí bụi mờ đục. Chưa có Mặt Trăng.',
      temperatureVi:
        'Chưa có “nhiệt độ bề mặt” như ta hiểu. Các phôi hành tinh lớn bị nung từ bên trong bởi chất phóng xạ sống ngắn (như nhôm-26) và bởi va chạm, có thể nóng chảy một phần.',
      dayLengthVi: 'Chưa có “ngày” của Trái Đất — hành tinh còn đang được lắp ghép từ nhiều mảnh.',
    },
    continentsClimateVi:
      'Chưa có lục địa hay khí hậu. Vùng gần Mặt Trời quá nóng để băng nước đóng lại, nên các hành tinh vùng trong chủ yếu là đá và kim loại; xa hơn “đường tuyết” (khoảng cách mà băng nước bền vững), băng giúp các hành tinh khí khổng lồ lớn nhanh. Trái Đất đạt gần kích thước hiện nay sau khoảng vài chục triệu năm bồi tụ.',
    evidenceVi: [
      'Các hạt giàu canxi–nhôm (CAI) trong thiên thạch là vật chất rắn cổ nhất của Hệ Mặt Trời: phương pháp chì–chì cho tuổi khoảng 4,567 tỷ năm.',
      'Kính thiên văn vô tuyến ALMA chụp được đĩa tiền hành tinh quanh các sao trẻ như HL Tauri, với những vành và khe hở có thể do hành tinh đang hình thành.',
      'Đồng vị hafni–vonfram (Hf–W) trong đá cho thấy lõi Trái Đất tách ra trong vài chục triệu năm đầu.',
    ],
    reflectionQuestionsVi: [
      'Thiên thạch rơi xuống hôm nay lại giúp đo tuổi Trái Đất. Vì sao chúng giữ được “đồng hồ” cổ hơn mọi tảng đá trên mặt đất?',
      'Vì sao các hành tinh gần Mặt Trời là hành tinh đá, còn hành tinh ở xa lại là khí khổng lồ?',
    ],
  },

  1: {
    scene: {
      landscapeVi:
        'Ngay sau va chạm, Trái Đất là quả cầu đá nóng chảy, bao phủ bởi hơi đá silicat (đá bị nung tới bốc hơi). Không có biển, không có núi — chỉ có magma sôi sục.',
      skyVi:
        'Một vành mảnh vụn nóng sáng quấn quanh hành tinh rồi kết lại rất nhanh thành Mặt Trăng. Mặt Trăng mới sinh ở gần — có thể chỉ vài vạn km — nên trông to hơn ngày nay khoảng 10–20 lần.',
      temperatureVi: 'Bề mặt nóng hàng nghìn độ C.',
      dayLengthVi:
        'Trái Đất quay rất nhanh: một ngày có lẽ chỉ khoảng 2–6 giờ, tùy mô hình va chạm. Ma sát thủy triều về sau làm nó quay chậm dần.',
    },
    continentsClimateVi:
      'Không có lục địa: va chạm làm nóng chảy phần lớn lớp manti (lớp đá dày nằm giữa vỏ và lõi) và xóa sạch mọi lớp vỏ trước đó. Cũng chưa có khí hậu theo nghĩa thông thường — chỉ có bầu khí đá bốc hơi nguội dần.',
    evidenceVi: [
      'Đá Mặt Trăng do các chuyến Apollo mang về có tỉ lệ đồng vị oxy, titan và vonfram gần như giống hệt manti Trái Đất.',
      'Mặt Trăng có lõi sắt rất nhỏ và nghèo các nguyên tố dễ bay hơi (như kali, kẽm) — đúng như nếu nó kết lại từ mảnh vụn nóng của lớp vỏ và manti.',
      'Mô phỏng máy tính về va chạm khổng lồ tái tạo được khối lượng Mặt Trăng và tốc độ quay của hệ Trái Đất – Mặt Trăng.',
      'Đá cao nguyên sáng màu (anorthosite) trên Mặt Trăng cho thấy nó từng có đại dương magma.',
    ],
    reflectionQuestionsVi: [
      'Nếu không có Mặt Trăng, thủy triều và độ nghiêng trục quay của Trái Đất có thể khác đi ra sao?',
      'Vì sao việc hai thiên thể “giống nhau về đồng vị” lại là bằng chứng mạnh cho một nguồn gốc chung?',
    ],
  },

  2: {
    scene: {
      landscapeVi:
        'Một biển đá nóng chảy đỏ rực, sâu hàng trăm km. Váng đá nguội nổi lên trên mặt, nứt vỡ rồi lại chìm xuống.',
      skyVi:
        'Bầu trời mù đặc hơi nước và CO₂ thoát ra từ magma. Mặt Trăng vẫn rất gần và lớn, đang lùi xa dần.',
      temperatureVi:
        'Bề mặt hàng trăm đến hơn một nghìn độ C. Lớp khí quyển hơi nước dày giữ nhiệt như một tấm chăn, làm hành tinh nguội chậm hơn.',
      dayLengthVi: 'Khoảng 6–8 giờ (ước tính mô hình).',
    },
    continentsClimateVi:
      'Chưa có lục địa. Sắt và niken nặng chìm vào tâm tạo lõi, đá nhẹ nổi lên trên — quá trình phân dị (vật chất tách lớp theo khối lượng riêng). Khí quyển là hơi nước, CO₂, nitơ thoát từ lòng đất, hoàn toàn không có oxy tự do; áp suất có thể gấp hàng chục đến hàng trăm lần hôm nay (theo mô hình).',
    evidenceVi: [
      'Sóng địa chấn từ động đất cho thấy Trái Đất có lõi sắt – niken, với lõi ngoài lỏng tạo ra từ trường.',
      'Đồng vị hafni–vonfram và lượng nguyên tố “ưa sắt” (như vàng, bạch kim) còn lại trong manti cho biết lõi tách ra rất sớm.',
      'Mặt Trăng lưu giữ dấu vết đại dương magma rõ hơn: lớp đá anorthosite nổi lên từ magma như váng trên nồi canh.',
      'Hạt zircon 4,4 tỷ năm cho thấy chỉ ít lâu sau giai đoạn này, bề mặt đã đủ nguội để có nước lỏng.',
    ],
    reflectionQuestionsVi: [
      'Vì sao kim loại nặng chìm vào tâm còn đá nhẹ nổi lên trên? Bạn có thấy hiện tượng tương tự trong bếp không?',
      'Hơi nước trong bầu khí quyển nóng bỏng sẽ ngưng thành mưa khi nào?',
    ],
  },

  3: {
    scene: {
      landscapeVi:
        'Một đại dương nóng, sẫm màu bao gần kín hành tinh; vỏ bazan đen, đảo núi lửa và hố va chạm. Đất liền rất ít — có thể chỉ là vài mảnh vỏ kiểu lục địa nhỏ.',
      skyVi:
        'Không có oxy, khí quyển giàu CO₂ và nitơ. Mặt Trời mờ hơn ngày nay khoảng 25–30%. Mặt Trăng gần hơn hiện nay đáng kể nên trông to hơn và gây thủy triều mạnh hơn.',
      temperatureVi:
        'Còn tranh luận: có mô hình cho đại dương nóng (vài chục đến trên 100 °C dưới áp suất cao), có mô hình cho khí hậu ôn hòa hơn nhiều.',
      dayLengthVi: 'Khoảng 10 giờ (ước tính mô hình, độ bất định lớn).',
    },
    continentsClimateVi:
      'Vỏ chủ yếu là bazan dưới đại dương. Kiến tạo mảng kiểu ngày nay đã bắt đầu chưa vẫn đang tranh luận — có thể vỏ khi đó là một “nắp” liền khối bị núi lửa xuyên thủng. Hiệu ứng nhà kính mạnh của CO₂ bù lại cho Mặt Trời mờ, giúp nước không đóng băng — câu đố này gọi là “nghịch lý Mặt Trời trẻ mờ”.',
    evidenceVi: [
      'Hạt zircon ở Jack Hills (Tây Úc) có tuổi tới khoảng 4,4 tỷ năm, đo bằng phân rã urani–chì. Đồng vị oxy trong zircon gợi ý magma đã chứa vật liệu từng tiếp xúc với nước lỏng.',
      'Gneiss Acasta (Canada), khoảng 4,0 tỷ năm, là khối đá nguyên vẹn cổ nhất được biết.',
      'Đá cổ hơn gần như đã bị kiến tạo và xói mòn “tái chế” hết — chỉ những khoáng vật siêu bền như zircon còn sót lại.',
    ],
    reflectionQuestionsVi: [
      'Một hạt zircon nhỏ hơn sợi tóc có thể “ghi nhớ” điều gì về Trái Đất 4,4 tỷ năm trước?',
      'Vì sao rất khó tìm đá nguyên vẹn cổ hơn 4 tỷ năm trên Trái Đất, trong khi bề mặt Mặt Trăng còn đầy đá cổ như vậy?',
    ],
  },

  4: {
    scene: {
      landscapeVi:
        'Đại dương rộng, đảo núi lửa, và thỉnh thoảng một hố va chạm mới. Những va chạm rất lớn (hiếm hoi) có thể làm bốc hơi cả lớp nước mặt của đại dương.',
      skyVi:
        'Sao băng và quả cầu lửa xuất hiện thường xuyên hơn hôm nay rất nhiều. Trên Mặt Trăng, các bồn va chạm khổng lồ như Imbrium vừa hình thành; về sau dung nham bazan lấp đầy chúng thành những “biển” tối ta thấy bằng mắt thường.',
      temperatureVi:
        'Có lẽ vẫn ấm hơn hôm nay; mỗi va chạm lớn tạm thời nung nóng bề mặt và khí quyển.',
      dayLengthVi: 'Khoảng 12 giờ (ước tính mô hình).',
    },
    continentsClimateVi:
      'Chủ yếu là đại dương với vài nhân lục địa nhỏ. Khí quyển giàu CO₂, không có oxy. Nếu sự sống đã xuất hiện, các vi sinh vật chịu nhiệt sống sâu trong đá hoặc quanh miệng phun đáy biển có cơ hội sống sót tốt nhất qua những cú va chạm.',
    evidenceVi: [
      'Tuổi của đá nóng chảy do va chạm trong mẫu Apollo tập trung quanh 3,8–4,0 tỷ năm, từng được hiểu là một “đỉnh” bắn phá ngắn.',
      'Nghiên cứu mới cho rằng nhiều mẫu Apollo có thể cùng đến từ vài bồn va chạm (như Imbrium), nên số va chạm có thể chỉ giảm dần đều — câu hỏi vẫn mở.',
      'Đếm mật độ hố va chạm trên bề mặt có tuổi đã biết là cách chính để ước tuổi bề mặt các hành tinh khác.',
      'Thiên thạch chondrit cacbon (như Murchison) chứa nước và phân tử hữu cơ, kể cả axit amin.',
    ],
    reflectionQuestionsVi: [
      'Vì sao Mặt Trăng giữ hố va chạm hàng tỷ năm, còn trên Trái Đất chúng gần như biến mất?',
      'Va chạm thiên thạch có thể vừa tàn phá vừa “tiếp tế” cho sự sống. Bằng cách nào?',
    ],
  },

  5: {
    scene: {
      landscapeVi:
        'Biển mênh mông, lác đác đảo núi lửa đen. Dưới đáy biển, các miệng phun thủy nhiệt (nguồn nước nóng giàu khoáng phun ra từ đáy biển) sủi bọt — một trong những nơi được nghĩ là cái nôi của sự sống.',
      skyVi:
        'Không có oxy nên không có tầng ozone: tia cực tím chiếu thẳng xuống mặt đất. Nếu khí metan đủ nhiều, bầu trời có thể có lớp sương khói hữu cơ màu cam (giả thuyết).',
      temperatureVi: 'Có thể ấm hơn hôm nay, nhưng con số cụ thể còn rất không chắc chắn.',
      dayLengthVi: 'Khoảng 14 giờ (ước tính mô hình).',
    },
    organisms: [
      {
        scientificName: 'LUCA (Last Universal Common Ancestor)',
        nameVi: 'Tổ tiên chung cuối cùng của mọi sinh vật',
        descriptionVi:
          'Sinh vật đơn bào giả định mà mọi sự sống hôm nay đều bắt nguồn. So sánh gen gợi ý nó sống nơi nóng, dùng hydro và CO₂; thời điểm sống của nó còn nhiều bất định.',
      },
      {
        scientificName: 'Archaea sinh metan (methanogens)',
        nameVi: 'Vi sinh vật cổ sinh metan',
        descriptionVi:
          'Vi sinh vật “ăn” hydro và CO₂, thải ra metan — ứng viên cho những cư dân sớm nhất của biển không có oxy (giả thuyết).',
      },
      {
        scientificName: 'RNA world (giả thuyết)',
        nameVi: 'Thế giới RNA',
        descriptionVi:
          'Giả thuyết rằng trước tế bào, các phân tử RNA vừa mang thông tin vừa xúc tác phản ứng, tự sao chép chính mình — bước đệm từ hóa học sang sinh học.',
      },
    ],
    continentsClimateVi:
      'Đại dương gần như toàn cầu với vài craton nhỏ (lõi lục địa cổ, bền vững). Nước biển giàu sắt hòa tan vì không có oxy. CO₂ cao, có thể có thêm metan, giữ Trái Đất đủ ấm dù Mặt Trời mờ hơn hôm nay khoảng một phần tư.',
    evidenceVi: [
      'Đá ở Isua (Greenland), khoảng 3,7–3,8 tỷ năm, có dung nham gối (dung nham đông cứng thành hình gối khi phun dưới nước) và thành hệ sắt dải — chứng tỏ đã có đại dương.',
      'Than chì giàu carbon-12 trong đá Isua bị nghi là dấu vết sinh học, nhưng cũng có thể sinh ra không cần sự sống (còn tranh luận).',
      'Cấu trúc “stromatolite 3,7 tỷ năm” ở Isua công bố năm 2016 về sau bị phản bác: có thể chỉ là nếp uốn do biến dạng đá.',
    ],
    reflectionQuestionsVi: [
      'Nếu tìm thấy một “dấu vết sự sống” 3,8 tỷ năm, bạn cần thêm những bằng chứng gì để thuyết phục người khác?',
      'Vì sao biển không có oxy lại chứa được nhiều sắt hòa tan, còn biển ngày nay thì không?',
    ],
  },

  6: {
    scene: {
      landscapeVi:
        'Bờ biển nông, đất liền trơ trụi không một ngọn cỏ. Dưới làn nước nông là những gò đá nhiều lớp — stromatolite — phủ một lớp thảm vi sinh vật nhầy.',
      skyVi:
        'Vẫn không có oxy để thở và không có tầng ozone. Mặt Trời mờ hơn hôm nay khoảng một phần tư; Mặt Trăng gần hơn nên thủy triều mạnh hơn.',
      temperatureVi:
        'Còn tranh luận: đồng vị oxy trong đá chert (đá silic) từng gợi ý biển nóng 55–85 °C, nhưng nhiều nhà khoa học cho rằng đá đã bị biến đổi và khí hậu thực ra ôn hòa hơn.',
      dayLengthVi:
        'Ngắn hơn nhiều so với hôm nay — khoảng 13–15 giờ theo các ước tính từ trầm tích thủy triều cổ và mô hình.',
    },
    organisms: [
      {
        scientificName: 'Microbial mats',
        nameVi: 'Thảm vi sinh vật xây stromatolite',
        descriptionVi:
          'Lớp vi sinh dính bẫy hạt trầm tích, rồi mọc lên phía trên để tìm ánh sáng — lặp lại hàng nghìn lần tạo nên khối đá nhiều lớp.',
      },
      {
        scientificName: 'Anoxygenic phototrophs',
        nameVi: 'Vi khuẩn quang hợp không tạo oxy',
        descriptionVi:
          'Dùng ánh sáng nhưng lấy electron từ hydro sulfua hay sắt thay vì nước, nên không thải oxy — ứng viên hàng đầu cho “thợ xây” stromatolite sớm.',
      },
      {
        scientificName: 'Sulfate-reducing bacteria',
        nameVi: 'Vi khuẩn khử sulfat',
        descriptionVi:
          'Vi sinh vật “thở” bằng sulfat thay cho oxy. Dấu vết đồng vị lưu huỳnh trong khoáng barit khoảng 3,47 tỷ năm (Pilbara) gợi ý chúng đã có mặt.',
      },
      {
        scientificName: 'Strelley Pool microfossils',
        nameVi: 'Vi hóa thạch Strelley Pool',
        descriptionVi:
          'Tế bào hóa thạch khoảng 3,4 tỷ năm ở Tây Úc, kèm dấu vết chuyển hóa lưu huỳnh — một trong những hóa thạch tế bào cổ nhất được nhiều người chấp nhận.',
      },
    ],
    continentsClimateVi:
      'Những lõi lục địa đầu tiên còn tồn tại đến nay — craton Pilbara (Úc) và Kaapvaal (Nam Phi) — đã hình thành, nhưng phần lớn bề mặt vẫn là biển. Khí quyển không có oxy, giàu CO₂ và có thể cả metan.',
    evidenceVi: [
      'Stromatolite ở Dresser (~3,48 tỷ năm) và Strelley Pool (~3,43 tỷ năm), vùng Pilbara, Tây Úc.',
      'Vi hóa thạch dạng sợi trong đá chert Apex (~3,46 tỷ năm) từng gây tranh cãi lớn; phân tích đồng vị năm 2017 ủng hộ nguồn gốc sinh học, nhưng vẫn có ý kiến phản biện.',
      'Stromatolite còn sống ở vịnh Shark Bay (Úc) giúp so sánh trực tiếp cách chúng hình thành.',
      'Tỉ lệ đồng vị lưu huỳnh trong barit Dresser khớp với dấu vết của vi khuẩn khử sulfat.',
    ],
    reflectionQuestionsVi: [
      'Một khối đá nhiều lớp có thể do vi sinh vật tạo ra hoặc do hóa học thuần túy. Bạn sẽ phân biệt hai khả năng đó thế nào?',
      'Vì sao trong gần 3 tỷ năm, sự sống trên Trái Đất chỉ là vi sinh vật?',
    ],
  },

  7: {
    scene: {
      landscapeVi:
        'Đất liền vẫn chưa có cây cỏ, nhưng đá bắt đầu “gỉ” sang màu đỏ vì sắt bị oxy hóa. Ven biển, thảm vi khuẩn lam phủ đá; trong các đợt băng hà Huronian, nhiều vùng bị băng bao phủ.',
      skyVi:
        'Bầu trời có lẽ đã xanh như hôm nay. Oxy bắt đầu tích tụ nhưng còn rất loãng so với bây giờ, và một tầng ozone mỏng bắt đầu chắn bớt tia cực tím.',
      temperatureVi:
        'Dao động mạnh: các đợt băng hà Huronian (khoảng 2,4–2,1 tỷ năm) có thể lan tới vĩ độ thấp, xen giữa những thời kỳ ấm.',
      dayLengthVi: 'Khoảng 18 giờ (ước tính mô hình, độ bất định lớn).',
    },
    organisms: [
      {
        scientificName: 'Cyanobacteria',
        nameVi: 'Vi khuẩn lam',
        descriptionVi:
          'Vi khuẩn quang hợp tách nước và thải oxy — “thủ phạm” của Sự kiện Oxy hóa Lớn. Lục lạp trong lá cây ngày nay chính là hậu duệ của vi khuẩn lam.',
      },
      {
        scientificName: 'Anaerobic microbes',
        nameVi: 'Vi sinh vật kỵ khí',
        descriptionVi:
          'Với nhiều vi sinh vật quen sống không có oxy, oxy là chất độc. Chúng bị đẩy dần xuống bùn đáy, biển sâu — nơi vẫn không có oxy đến tận hôm nay.',
      },
      {
        scientificName: 'Grypania spiralis',
        nameVi: 'Grypania — dải xoắn bí ẩn',
        descriptionVi:
          'Hóa thạch dạng dải xoắn mắt thường thấy được, khoảng 1,9 tỷ năm (Michigan, Mỹ); có thể là một loài tảo nhân thực sớm — muộn hơn mốc này khá xa.',
      },
      {
        scientificName: 'Bangiomorpha pubescens',
        nameVi: 'Tảo đỏ Bangiomorpha',
        descriptionVi:
          'Tảo đỏ khoảng 1,05 tỷ năm ở Bắc Cực Canada — sinh vật sinh sản hữu tính sớm nhất được biết, sống hơn một tỷ năm sau mốc này.',
      },
    ],
    continentsClimateVi:
      'Các lục địa lớn dần. Sau Sự kiện Oxy hóa Lớn, Trái Đất bước vào khoảng “tỷ năm nhàm chán” (khoảng 1,8–0,8 tỷ năm trước): khí hậu tương đối ổn định, oxy vẫn thấp. Trong thời gian đó, các lục địa từng nhập thành siêu lục địa Columbia (khoảng 1,8–1,5 tỷ năm) rồi Rodinia (khoảng 1,1 tỷ đến 750 triệu năm trước).',
    evidenceVi: [
      'Đá đỏ chứa sắt bị oxy hóa bắt đầu xuất hiện trên đất liền; khoáng vật dễ bị oxy “ăn mòn” như pyrit và uraninit tròn cạnh trong trầm tích sông biến mất sau khoảng 2,4 tỷ năm.',
      'Một tín hiệu đồng vị lưu huỳnh đặc biệt — chỉ sinh ra khi không có oxy và ozone — biến mất khỏi đá khoảng 2,4–2,3 tỷ năm trước.',
      'Thành hệ sắt dải (lớp đá xen sắt và silic) đạt đỉnh rồi giảm dần: sắt hòa tan trong biển bị oxy kết tủa thành lớp gỉ dưới đáy.',
      'Trầm tích băng hà Huronian ở Canada nằm xen trong chính chuỗi đá ghi lại sự tăng oxy.',
    ],
    reflectionQuestionsVi: [
      'Vì sao “chất thải” của một nhóm vi khuẩn lại có thể biến đổi cả một hành tinh?',
      'Nếu quang hợp đã tạo oxy từ trước, vì sao phải mất hàng trăm triệu năm oxy mới tích tụ được trong khí quyển?',
    ],
  },

  8: {
    scene: {
      landscapeVi:
        'Băng trắng trải tới gần xích đạo. Các dòng băng trên biển có thể dày hàng trăm mét; núi lửa đen nhô lên qua lớp băng. Có thể vẫn còn dải nước mở hoặc băng mỏng ở vùng nhiệt đới — câu hỏi còn tranh luận.',
      skyVi:
        'Trời quang và khô; ánh nắng phản xạ chói lóa trên mặt băng. Mặt Trời đã sáng gần bằng hôm nay, nhưng băng hắt ngược phần lớn ánh sáng trở lại vũ trụ.',
      temperatureVi:
        'Rất lạnh: mô hình “quả cầu tuyết” cho nhiệt độ trung bình toàn cầu thấp hơn hôm nay hàng chục độ, ngay xích đạo cũng có thể dưới điểm đóng băng. Khi băng tan, khí hậu chuyển rất nhanh sang nóng.',
      dayLengthVi:
        'Khoảng 21–22 giờ. Trầm tích thủy triều Elatina (Nam Úc, ~620 triệu năm) cho một ngày khoảng 21,9 giờ và một năm khoảng 400 ngày.',
    },
    organisms: [
      {
        scientificName: 'Chlorophyta & Rhodophyta',
        nameVi: 'Tảo lục và tảo đỏ',
        descriptionVi:
          'Dấu vết phân tử (biomarker — hợp chất hóa học đặc trưng còn lưu trong đá) của tảo tăng vọt sau đợt băng Sturtian, khoảng 660–640 triệu năm: tảo trở thành nền móng chuỗi thức ăn biển.',
      },
      {
        scientificName: 'Vase-shaped microfossils',
        nameVi: 'Vi hóa thạch hình bình',
        descriptionVi:
          'Vỏ hình bình nhỏ xíu khoảng 740 triệu năm (Grand Canyon, Mỹ), có lẽ của amip có vỏ — bằng chứng sinh vật nhân thực đã khá đa dạng trước băng hà.',
      },
      {
        scientificName: 'Charnia masoni',
        nameVi: 'Charnia — “lá” đáy biển',
        descriptionVi:
          'Sinh vật hình lá dương xỉ cắm xuống đáy biển sâu, khoảng 570–560 triệu năm; một biểu tượng của quần thể Ediacara sau băng hà.',
      },
      {
        scientificName: 'Dickinsonia costata',
        nameVi: 'Dickinsonia',
        descriptionVi:
          'Sinh vật dẹt hình bầu dục, khoảng 558 triệu năm. Phân tử cholesterol tìm thấy trong hóa thạch năm 2018 cho thấy nó là động vật — một trong những động vật sớm nhất chắc chắn.',
      },
    ],
    continentsClimateVi:
      'Siêu lục địa Rodinia đang vỡ ra; nhiều lục địa nằm ở vĩ độ thấp. Đá bazan mới phun trào bị phong hóa nhanh, rút bớt CO₂ — có thể là “ngòi nổ” làm Trái Đất lạnh đi. Khi băng lan rộng, vòng phản hồi băng–albedo (albedo: tỉ lệ ánh sáng bị phản xạ) khiến càng lạnh thêm. Núi lửa vẫn thải CO₂ suốt hàng triệu năm cho tới khi hiệu ứng nhà kính đủ mạnh làm băng tan đột ngột.',
    evidenceVi: [
      'Trầm tích băng hà (diamictite — đá hỗn tạp gồm tảng lớn lẫn bùn mịn do băng mang tới) nằm ở vĩ độ cổ thấp; vĩ độ được xác định nhờ cổ từ (từ tính cổ lưu trong đá).',
      'Đá “dropstone”: tảng đá rơi từ băng trôi xuống, làm lõm lớp bùn đáy biển mịn.',
      'Lớp “đá vôi mũ” phủ ngay trên trầm tích băng — dấu hiệu khí hậu chuyển từ băng giá sang nhà kính rất nhanh.',
      'Thành hệ sắt dải tái xuất hiện sau hơn một tỷ năm vắng bóng: đại dương dưới băng lại thiếu oxy.',
      'Tuổi urani–chì của zircon trong lớp tro núi lửa xen kẹp xác định đợt Sturtian bắt đầu khoảng 717 triệu năm và đợt Marinoan kết thúc khoảng 635 triệu năm trước.',
    ],
    reflectionQuestionsVi: [
      'Vòng phản hồi “băng nhiều hơn → phản xạ nhiều ánh sáng hơn → lạnh hơn” hoạt động ra sao, và điều gì đã phá vỡ nó?',
      'Sự sống đã trú ẩn ở đâu để vượt qua hàng chục triệu năm băng giá?',
    ],
  },

  9: {
    scene: {
      landscapeVi:
        'Đất liền vẫn là đá và cát trơ trụi, chưa có cây. Nhưng biển nông ấm tràn lên các lục địa, và dưới nước, đáy biển nhộn nhịp: bọ ba thùy bò, giun đào hang, kẻ săn mồi lượn lờ.',
      skyVi:
        'Oxy đã tăng đáng kể nhưng có lẽ vẫn thấp hơn hôm nay; CO₂ cao gấp nhiều lần. Tầng ozone đã đủ dày để che chắn tia cực tím.',
      temperatureVi: 'Khí hậu nhà kính ấm áp; gần như không có băng ở hai cực.',
      dayLengthVi: 'Khoảng 21–21,5 giờ, nên một năm có hơn 400 ngày.',
    },
    organisms: [
      {
        scientificName: 'Trilobita',
        nameVi: 'Bọ ba thùy',
        descriptionVi:
          'Chân khớp biển có vỏ giáp chia ba thùy; mắt kép của chúng có thấu kính bằng khoáng canxit — một trong những đôi mắt phức tạp sớm nhất.',
      },
      {
        scientificName: 'Anomalocaris canadensis',
        nameVi: 'Anomalocaris — “tôm lạ”',
        descriptionVi:
          'Kẻ săn mồi lớn nhất biển Cambri, dài có thể vài chục cm, có hai phần phụ có gai trước miệng để tóm mồi.',
      },
      {
        scientificName: 'Opabinia regalis',
        nameVi: 'Opabinia năm mắt',
        descriptionVi:
          'Sinh vật kỳ lạ có năm mắt và một chiếc vòi dài với “càng” ở đầu — khi được trình bày lần đầu, khán phòng đã bật cười.',
      },
      {
        scientificName: 'Pikaia gracilens',
        nameVi: 'Pikaia',
        descriptionVi:
          'Động vật nhỏ có dây sống (thanh đỡ dọc lưng), họ hàng xa của động vật có xương sống — tức là của cả chúng ta.',
      },
      {
        scientificName: 'Haikouichthys ercaicunensis',
        nameVi: 'Cá Hải Khẩu',
        descriptionVi:
          'Một trong những “cá” sớm nhất, khoảng 518 triệu năm, tìm thấy trong quần thể hóa thạch Trừng Giang (Vân Nam, Trung Quốc).',
      },
    ],
    continentsClimateVi:
      'Gondwana — khối lục địa phía nam gồm Nam Mỹ, châu Phi, Nam Cực, Úc và Ấn Độ ngày nay — chiếm phần lớn đất liền. Laurentia (Bắc Mỹ), Baltica và Siberia là những lục địa riêng gần xích đạo. Mực nước biển cao, biển nông tràn lục địa — môi trường lý tưởng để lưu giữ hóa thạch.',
    evidenceVi: [
      'Hóa thạch Burgess (Canada, ~508 triệu năm) và Trừng Giang (Vân Nam, ~518 triệu năm) lưu cả phần mềm như mang, ruột, mắt.',
      'Ranh giới kỷ Cambri được đánh dấu bằng dấu vết đào hang phức tạp Treptichnus pedum tại Fortune Head (Newfoundland, Canada).',
      'Đồng hồ phân tử (ước thời điểm tách nhánh từ tốc độ biến đổi gen) gợi ý nhiều nhóm động vật đã tách nhánh từ trước: “bùng nổ” phần nào là bùng nổ của hóa thạch có phần cứng.',
    ],
    reflectionQuestionsVi: [
      'Vì sao “phát minh” ra mắt và vỏ cứng có thể khiến tốc độ tiến hóa tăng vọt?',
      'Nếu chỉ có hóa thạch vỏ cứng, chúng ta sẽ bỏ lỡ những sinh vật nào của biển Cambri?',
    ],
  },

  10: {
    scene: {
      landscapeVi:
        'Biển nông ấm phủ rộng các lục địa, với những rạn đầu tiên do san hô vách, san hô bốn tia và bọt biển xây nên. Trên bờ, sát mép nước, chỉ có những đám thực vật tí hon giống rêu, địa tiền.',
      skyVi:
        'Bầu trời giống hôm nay, nhưng CO₂ cao hơn nhiều lần. Giữa kỷ, khoảng 466 triệu năm trước, một tiểu hành tinh lớn vỡ tung trong vành đai tiểu hành tinh, khiến thiên thạch rơi xuống Trái Đất nhiều hơn hẳn trong thời gian dài.',
      temperatureVi:
        'Đầu kỷ rất nóng, rồi nguội dần (theo đồng vị oxy trong răng conodont — hóa thạch răng của một loài động vật nhỏ giống lươn). Cuối kỷ có băng hà ngắn nhưng dữ dội ở Gondwana.',
      dayLengthVi: 'Khoảng 21–22 giờ; một năm có hơn 400 ngày.',
    },
    organisms: [
      {
        scientificName: 'Endoceras',
        nameVi: 'Ốc anh vũ vỏ thẳng',
        descriptionVi:
          'Họ hàng của mực và ốc anh vũ ngày nay, vỏ thẳng như chiếc nón dài có thể tới vài mét — kẻ săn mồi lớn của biển Ordovic.',
      },
      {
        scientificName: 'Graptolithina',
        nameVi: 'Bút đá (graptolit)',
        descriptionVi:
          'Động vật sống thành tập đoàn, nhiều loài trôi nổi. Chúng tiến hóa nhanh nên là hóa thạch chỉ thị (hóa thạch dùng để định tuổi tầng đá) tuyệt vời.',
      },
      {
        scientificName: 'Sacabambaspis janvieri',
        nameVi: 'Cá không hàm Sacabambaspis',
        descriptionVi:
          'Cá không hàm có giáp, mắt ở phía trước đầu, khoảng 465 triệu năm (Bolivia) — tổ tiên xa của mọi động vật có xương sống.',
      },
      {
        scientificName: 'Isotelus rex',
        nameVi: 'Bọ ba thùy khổng lồ',
        descriptionVi: 'Bọ ba thùy lớn nhất được biết, dài khoảng 70 cm, sống ở vùng nay là Manitoba (Canada).',
      },
      {
        scientificName: 'Cryptospores',
        nameVi: 'Thực vật trên cạn đầu tiên (bào tử ẩn)',
        descriptionVi:
          'Chỉ còn lại bào tử có lớp vỏ chống khô — dấu hiệu những cây nhỏ giống địa tiền đã bám lên đất liền.',
      },
    ],
    continentsClimateVi:
      'Gondwana trôi dần về phía Nam Cực; cuối kỷ, vùng nay là Bắc Phi nằm gần cực nam. Laurentia, Baltica và Siberia ở gần xích đạo; đại dương Iapetus giữa chúng hẹp dần. Mực nước biển thuộc loại cao nhất Đại Cổ Sinh — cho tới khi băng hà Hirnantian (~445 triệu năm) khóa nước vào băng và làm biển rút mạnh.',
    evidenceVi: [
      'Vết băng cào và trầm tích băng hà Hirnantian nằm ngay giữa sa mạc Sahara (Algeria, Libya…).',
      'Bào tử thực vật trên cạn cổ nhất (~470 triệu năm) tìm thấy ở Argentina.',
      'Thiên thạch hóa thạch trong đá vôi Ordovic ở Thụy Điển ghi lại đợt mưa thiên thạch khoảng 466 triệu năm.',
      'Các loài graptolit nối tiếp nhau nhanh, cho phép chia kỷ Ordovic thành những lát thời gian ngắn.',
    ],
    reflectionQuestionsVi: [
      'Băng hà làm mực nước biển hạ. Vì sao điều đó lại tàn phá sinh vật sống ở biển nông?',
      'Thực vật đầu tiên lên cạn phải vượt qua những khó khăn gì: mất nước, thiếu nâng đỡ, tia cực tím…?',
    ],
  },

  11: {
    scene: {
      landscapeVi:
        'Ven sông, đầm lầy xuất hiện những khu rừng đầu tiên: cây Archaeopteris thân gỗ có thể cao vài chục mét. Dưới tán, nhện, bọ cạp, cuốn chiếu bò trên lớp lá mục — nhưng chưa có côn trùng biết bay.',
      skyVi:
        'Rừng hút bớt CO₂ và thải thêm oxy; oxy có lẽ đã gần mức hôm nay (ước tính còn dao động).',
      temperatureVi:
        'Phần lớn kỷ ấm, kiểu nhà kính. Cuối kỷ nguội đi và có băng hà ở vùng nay là Nam Mỹ.',
      dayLengthVi:
        'Khoảng 22 giờ: san hô Devon có khoảng 400 vòng tăng trưởng ngày trong mỗi năm.',
    },
    organisms: [
      {
        scientificName: 'Dunkleosteus terrelli',
        nameVi: 'Cá giáp Dunkleosteus',
        descriptionVi:
          'Cá có đầu bọc giáp và hàm là những phiến xương sắc như dao. Ước tính mới cho chiều dài khoảng 3–4 m (các ước tính cũ lớn hơn nhiều).',
      },
      {
        scientificName: 'Tiktaalik roseae',
        nameVi: 'Tiktaalik',
        descriptionVi:
          'Cá vây thùy khoảng 375 triệu năm, có cổ, phổi và vây với xương giống chi — mắt xích giữa cá và động vật bốn chân.',
      },
      {
        scientificName: 'Acanthostega gunnari',
        nameVi: 'Acanthostega',
        descriptionVi:
          'Động vật bốn chân sớm (~365 triệu năm, Greenland) có tám ngón ở chi trước, nhưng vẫn sống chủ yếu dưới nước.',
      },
      {
        scientificName: 'Archaeopteris',
        nameVi: 'Cây Archaeopteris',
        descriptionVi:
          'Cây “tiền hạt trần”: gỗ giống thông nhưng vẫn sinh sản bằng bào tử. Rễ sâu của nó làm phong hóa đá mạnh hơn.',
      },
      {
        scientificName: 'Cladoselache',
        nameVi: 'Cá mập sớm Cladoselache',
        descriptionVi: 'Một trong những cá mập sớm nhất được biết rõ, thân thon dài, bơi nhanh trong biển Devon.',
      },
    ],
    continentsClimateVi:
      'Laurentia va vào Baltica tạo lục địa Laurussia (Bắc Mỹ + Bắc Âu), dựng nên dãy núi Caledonia; Gondwana nằm ở phía nam, ngăn cách bởi đại dương Rheic. Rễ cây phá đá, rút CO₂ và đưa nhiều dinh dưỡng xuống biển — có thể gây nở hoa tảo và thiếu oxy, một giả thuyết cho đại tuyệt chủng cuối kỷ.',
    evidenceVi: [
      'Tiktaalik được tìm thấy năm 2004 trên đảo Ellesmere (Bắc Cực Canada) nhờ một dự đoán: nhóm nghiên cứu chủ động tìm đá trầm tích sông đúng tuổi khoảng 375 triệu năm.',
      'Vòng tăng trưởng ngày trên san hô Devon cho thấy một năm có khoảng 400 ngày.',
      'Rừng hóa thạch ở Gilboa và Cairo (New York, Mỹ) lưu gốc và rễ của những cây cổ nhất.',
      'Các lớp đá phiến đen giàu chất hữu cơ (Kellwasser, Hangenberg) đánh dấu những lần đại dương thiếu oxy trùng với tuyệt chủng.',
    ],
    reflectionQuestionsVi: [
      'Vây của Tiktaalik khác vây cá thông thường ở chỗ nào, và vì sao điều đó quan trọng?',
      'Rễ cây trên đất liền có thể ảnh hưởng tới sinh vật dưới biển bằng cách nào?',
    ],
  },

  12: {
    scene: {
      landscapeVi:
        'Đầm lầy rừng rậm ẩm ướt: cây vảy Lepidodendron cao vài chục mét, mộc tặc khổng lồ, dương xỉ thân gỗ. Cành lá đổ xuống nước tù, bị chôn vùi trước khi kịp mục.',
      skyVi:
        'Không khí có thể giàu oxy hơn bất kỳ thời nào — khoảng 30–35% theo một số mô hình (còn tranh luận). Chuồn chuồn khổng lồ lượn trên đầm.',
      temperatureVi:
        'Vùng xích đạo nóng ẩm quanh năm, trong khi cực nam Gondwana bị băng hà lớn bao phủ.',
      dayLengthVi: 'Khoảng 22–23 giờ (ước tính).',
    },
    organisms: [
      {
        scientificName: 'Meganeura monyi',
        nameVi: 'Chuồn chuồn khổng lồ Meganeura',
        descriptionVi:
          'Côn trùng bay có sải cánh khoảng 65–70 cm, hóa thạch ở Commentry (Pháp). Họ hàng của chuồn chuồn nhưng thuộc nhóm đã tuyệt chủng.',
      },
      {
        scientificName: 'Arthropleura',
        nameVi: 'Cuốn chiếu khổng lồ Arthropleura',
        descriptionVi: 'Động vật chân khớp trên cạn lớn nhất mọi thời đại, dài có thể tới khoảng 2 m.',
      },
      {
        scientificName: 'Lepidodendron',
        nameVi: 'Cây vảy',
        descriptionVi:
          'Họ hàng cây thông đất (thạch tùng) nhưng cao như cây cổ thụ; thân phủ vết sẹo lá hình thoi như vảy rắn. Một nguồn chính tạo nên than đá.',
      },
      {
        scientificName: 'Calamites',
        nameVi: 'Mộc tặc khổng lồ',
        descriptionVi: 'Họ hàng cây cỏ tháp bút (mộc tặc) ngày nay, nhưng cao như một cái cây, mọc dày ven đầm lầy.',
      },
      {
        scientificName: 'Hylonomus lyelli',
        nameVi: 'Bò sát sớm nhất Hylonomus',
        descriptionVi:
          'Con vật nhỏ giống thằn lằn, khoảng 312 triệu năm, được tìm thấy bên trong gốc cây hóa thạch ở Joggins (Canada) — bò sát cổ nhất được biết.',
      },
    ],
    continentsClimateVi:
      'Gondwana va vào Laurussia, khép dần lại thành siêu lục địa Pangaea và dựng nên dãy núi Appalachia – Variscan. Băng hà ở cực nam lúc tiến lúc lùi làm mực nước biển dao động, để lại những chuỗi trầm tích lặp lại (than – đá vôi – đá phiến). Cuối kỷ, khí hậu khô hơn khiến rừng mưa than co cụm lại.',
    evidenceVi: [
      'Các vỉa than ở châu Âu, Bắc Mỹ, Trung Quốc chứa đầy hóa thạch thân, lá và bào tử cây vảy.',
      'Gốc cây hóa thạch đứng thẳng ở vách đá Joggins (Nova Scotia, Canada — di sản thế giới) chứa xương Hylonomus.',
      'Côn trùng khổng lồ được xem là dấu hiệu oxy cao (côn trùng thở qua ống khí nên kích thước bị oxy giới hạn), dù cũng có giải thích khác như chưa có chim săn mồi.',
      'Vết băng cào ở Nam Phi, Nam Mỹ, Ấn Độ, Úc, Nam Cực khớp nhau khi ghép lại Gondwana — một bằng chứng kinh điển của trôi dạt lục địa.',
    ],
    reflectionQuestionsVi: [
      'Điện từ nhà máy nhiệt điện than mà bạn dùng hôm nay có nguồn gốc từ đâu, và vì sao thời này tạo ra nhiều than đến vậy?',
      'Vì sao côn trùng ngày nay không thể to như Meganeura?',
    ],
  },

  13: {
    scene: {
      landscapeVi:
        'Nội địa Pangaea là sa mạc mênh mông. Khi thảm họa bắt đầu, ở Siberia dung nham tràn thành những đồng bằng đá khổng lồ; rừng chết hàng loạt, đất trơ trọi bị xói mòn.',
      skyVi:
        'Khói, tro và khí lưu huỳnh từ núi lửa; CO₂ tăng vọt. Bào tử thực vật dị dạng gợi ý tầng ozone có thể đã bị tổn hại (giả thuyết).',
      temperatureVi:
        'Rất nóng: ở đầu kỷ Tam Điệp, nước biển nhiệt đới có thể lên khoảng 35–40 °C (ước tính từ đồng vị oxy trong răng conodont).',
      dayLengthVi: 'Khoảng 23 giờ.',
    },
    organisms: [
      {
        scientificName: 'Dimetrodon',
        nameVi: 'Dimetrodon lưng buồm',
        descriptionVi:
          'Kẻ săn mồi có “buồm” trên lưng, sống đầu kỷ Permi (khoảng 295–272 triệu năm). Không phải khủng long mà gần với tổ tiên thú có vú hơn.',
      },
      {
        scientificName: 'Inostrancevia',
        nameVi: 'Gorgonopsia Inostrancevia',
        descriptionVi:
          'Thú săn mồi răng kiếm dài khoảng 3 m, đứng đầu chuỗi thức ăn cuối kỷ Permi ở Nga — và biến mất trong đại tuyệt chủng.',
      },
      {
        scientificName: 'Lystrosaurus',
        nameVi: 'Lystrosaurus',
        descriptionVi:
          'Động vật ăn cỏ cỡ con heo, có hai răng nanh. Nó sống sót và trở nên cực kỳ phổ biến đầu kỷ Tam Điệp; hóa thạch có ở Nam Phi, Ấn Độ, Trung Quốc và Nam Cực.',
      },
      {
        scientificName: 'Glossopteris',
        nameVi: 'Dương xỉ hạt Glossopteris',
        descriptionVi:
          'Cây có lá hình lưỡi phủ khắp Gondwana. Hóa thạch của nó trên các lục địa phía nam là một bằng chứng sớm cho trôi dạt lục địa.',
      },
    ],
    continentsClimateVi:
      'Pangaea hoàn chỉnh trải dài gần từ cực này sang cực kia, bao quanh bởi siêu đại dương Panthalassa; biển Tethys khoét vào từ phía đông. Nội địa khô hạn, gió mùa rất mạnh. Băng hà cuối Đại Cổ Sinh đã kết thúc từ đầu kỷ Permi.',
    evidenceVi: [
      'Định tuổi urani–chì rất chính xác ở Meishan (Chiết Giang, Trung Quốc) — điểm chuẩn quốc tế của ranh giới — cho thấy pha tuyệt chủng chính chỉ kéo dài vài chục nghìn năm và trùng với phun trào Siberia.',
      'Đồng vị carbon dao động mạnh: một lượng lớn carbon “nhẹ” từ núi lửa và vỉa than bị đốt tràn vào khí quyển, đại dương.',
      'Đồng vị canxi, boron và đá phiến chứa pyrit cho thấy đại dương bị axit hóa và thiếu oxy.',
      'Đầu kỷ Tam Điệp có “khoảng trống san hô” và “khoảng trống than”: vài triệu năm không có rạn san hô hay vỉa than nào.',
    ],
    reflectionQuestionsVi: [
      'Vì sao biến đổi khí hậu nhanh nguy hiểm cho sinh vật hơn biến đổi chậm?',
      'Lystrosaurus có những đặc điểm gì có thể giúp nó sống sót khi phần lớn họ hàng biến mất?',
      '“Đại tử vong” giống và khác biến đổi khí hậu hiện nay ở những điểm nào?',
    ],
  },

  14: {
    scene: {
      landscapeVi:
        'Nội địa Pangaea khô nóng với sa mạc đá đỏ; ven sông hồ có rừng tuế, bạch quả, thông. Chưa có cỏ và chưa có hoa.',
      skyVi: 'CO₂ cao; oxy có lẽ thấp hơn hôm nay (ước tính). Những thằn lằn bay đầu tiên lượn trên trời.',
      temperatureVi:
        'Nóng, không có băng ở hai cực, mùa mưa – khô rõ rệt. Khoảng 234–232 triệu năm trước có “sự kiện mưa Carnian” — một giai đoạn ẩm ướt kéo dài khoảng 1–2 triệu năm.',
      dayLengthVi: 'Khoảng 23 giờ.',
    },
    organisms: [
      {
        scientificName: 'Eoraptor lunensis',
        nameVi: 'Eoraptor',
        descriptionVi: 'Khủng long nhỏ, đi hai chân, khoảng 231 triệu năm ở Argentina — một trong những khủng long sớm nhất.',
      },
      {
        scientificName: 'Coelophysis bauri',
        nameVi: 'Coelophysis',
        descriptionVi: 'Khủng long chân thú nhỏ, mảnh khảnh, săn mồi theo đàn (có thể) ở vùng nay là New Mexico (Mỹ).',
      },
      {
        scientificName: 'Plateosaurus',
        nameVi: 'Plateosaurus',
        descriptionVi: 'Khủng long ăn thực vật cổ dài ở châu Âu, dài vài mét đến gần 10 m — tiền thân của các loài cổ dài khổng lồ.',
      },
      {
        scientificName: 'Eudimorphodon ranzii',
        nameVi: 'Thằn lằn bay Eudimorphodon',
        descriptionVi: 'Thằn lằn bay sớm (~210 triệu năm, Ý) với đuôi dài và nhiều răng nhỏ để bắt cá.',
      },
      {
        scientificName: 'Morganucodon',
        nameVi: 'Thú sơ khai Morganucodon',
        descriptionVi: 'Con vật nhỏ cỡ con chuột chù, gần như đã là thú có vú, có lẽ kiếm ăn về đêm.',
      },
    ],
    continentsClimateVi:
      'Pangaea vẫn là một khối nhưng bắt đầu nứt toác ở giữa. Cuối kỷ (~201 triệu năm), phun trào khổng lồ của Tỉnh Magma Trung Đại Tây Dương (CAMP) dọc vết nứt thải lượng lớn CO₂, gây đại tuyệt chủng thứ tư. Khí hậu khô nóng, gió mùa mạnh.',
    evidenceVi: [
      'Hóa thạch khủng long sớm ở Ischigualasto (Argentina) được định tuổi khoảng 231 triệu năm nhờ lớp tro núi lửa.',
      'Dấu chân khủng long trở nên phổ biến trong đá cuối kỷ Tam Điệp.',
      'Bazan CAMP xuất hiện ở bốn châu lục quanh Đại Tây Dương (Bắc Mỹ, Nam Mỹ, châu Phi, châu Âu) và cùng tuổi với tuyệt chủng.',
    ],
    reflectionQuestionsVi: [
      'Sau một đại tuyệt chủng, vì sao các nhóm sinh vật “mới” lại có cơ hội tỏa nhánh nhanh?',
      'Khủng long ban đầu chỉ là nhóm nhỏ bên cạnh họ hàng cá sấu to lớn hơn. Điều gì có thể giúp chúng vươn lên ở kỷ Jura?',
    ],
  },

  15: {
    scene: {
      landscapeVi:
        'Rừng thông, tuế, dương xỉ trải rộng; khủng long cổ dài vươn đầu gặm lá trên ngọn cây. Ở châu Âu, biển nông ấm điểm những đảo nhỏ và rạn san hô.',
      skyVi: 'CO₂ cao hơn hôm nay nhiều lần; trời ấm, ẩm. Thằn lằn bay và những con chim đầu tiên chia nhau bầu trời.',
      temperatureVi: 'Ấm hơn hôm nay; gần như không có băng cực lâu dài.',
      dayLengthVi: 'Khoảng 23 giờ.',
    },
    organisms: [
      {
        scientificName: 'Brachiosaurus altithorax',
        nameVi: 'Brachiosaurus',
        descriptionVi: 'Khủng long cổ dài với chân trước dài hơn chân sau, nên lưng dốc xuống như hươu cao cổ.',
      },
      {
        scientificName: 'Allosaurus fragilis',
        nameVi: 'Allosaurus',
        descriptionVi: 'Kẻ săn mồi lớn phổ biến nhất của thành hệ Morrison (Mỹ), dài khoảng 8–9 m.',
      },
      {
        scientificName: 'Stegosaurus stenops',
        nameVi: 'Khủng long phiến sừng',
        descriptionVi: 'Khủng long ăn cỏ với hàng phiến xương trên lưng và bốn gai ở đuôi để tự vệ.',
      },
      {
        scientificName: 'Archaeopteryx lithographica',
        nameVi: 'Chim thủy tổ Archaeopteryx',
        descriptionVi:
          'Có lông vũ và cánh như chim nhưng vẫn có răng, móng vuốt và đuôi xương như khủng long — hóa thạch chuyển tiếp nổi tiếng nhất.',
      },
      {
        scientificName: 'Ammonoidea',
        nameVi: 'Cúc đá (ammonit)',
        descriptionVi:
          'Họ hàng của mực có vỏ xoắn ốc, cực kỳ phổ biến. Các loài thay nhau nhanh nên là “đồng hồ” để định tuổi đá Đại Trung Sinh.',
      },
    ],
    continentsClimateVi:
      'Pangaea tách thành Laurasia ở phía bắc và Gondwana ở phía nam. Bắc Mỹ rời châu Phi, mở ra phần giữa Đại Tây Dương; biển Tethys chen giữa hai khối. Mực nước biển dâng, biển nông tràn vào nhiều vùng lục địa.',
    evidenceVi: [
      'Hơn mười mẫu Archaeopteryx từ đá vôi hạt mịn Solnhofen (Bavaria, Đức) còn lưu rõ dấu lông vũ.',
      'Thành hệ Morrison (miền tây nước Mỹ) là một trong những “nghĩa địa khủng long” kỷ Jura lớn nhất.',
      'Đáy Đại Tây Dương càng xa sống núi giữa đại dương càng cổ; phần cổ nhất có tuổi kỷ Jura — cho biết đại dương này mở từ khi nào.',
    ],
    reflectionQuestionsVi: [
      'Archaeopteryx mang đặc điểm của cả chim lẫn khủng long. Một hóa thạch chuyển tiếp giúp ta hiểu tiến hóa như thế nào?',
      'Điều gì có thể cho phép các loài khủng long cổ dài to lớn đến vậy?',
    ],
  },

  16: {
    scene: {
      landscapeVi:
        'Biển nông lớn tràn vào giữa lục địa — có lúc chia đôi Bắc Mỹ. Trong rừng, bên cạnh thông và tuế, những bông hoa nhỏ đầu tiên đã xuất hiện.',
      skyVi: 'CO₂ cao; trời ấm và ẩm. Những thằn lằn bay khổng lồ lượn trên biển.',
      temperatureVi:
        'Một trong những thời kỳ nóng nhất của Đại Trung Sinh: vùng cực không có băng lâu dài, có rừng và khủng long sinh sống.',
      dayLengthVi:
        'Khoảng 23,5 giờ: vỏ trai cổ (rudist) khoảng 70 triệu năm cho thấy một năm có 372 ngày.',
    },
    organisms: [
      {
        scientificName: 'Archaefructus',
        nameVi: 'Archaefructus — hoa cổ',
        descriptionVi:
          'Một trong những thực vật có hoa sớm nhất (~125 triệu năm, Liêu Ninh, Trung Quốc), sống trong nước, hoa còn rất đơn giản.',
      },
      {
        scientificName: 'Tyrannosaurus rex',
        nameVi: 'Khủng long bạo chúa',
        descriptionVi: 'Một trong những khủng long ăn thịt lớn nhất, sống ở cuối kỷ (khoảng 68–66 triệu năm) tại Bắc Mỹ.',
      },
      {
        scientificName: 'Triceratops horridus',
        nameVi: 'Khủng long ba sừng',
        descriptionVi: 'Khủng long ăn cỏ có ba sừng và diềm cổ lớn, sống cùng thời và cùng nơi với T. rex.',
      },
      {
        scientificName: 'Mosasaurus hoffmannii',
        nameVi: 'Thằn lằn biển Mosasaurus',
        descriptionVi: 'Bò sát biển khổng lồ họ hàng với thằn lằn và rắn, kẻ săn mồi đầu bảng của biển cuối kỷ Phấn Trắng.',
      },
      {
        scientificName: 'Coccolithophores',
        nameVi: 'Tảo vôi',
        descriptionVi:
          'Tảo đơn bào bọc những vảy đá vôi siêu nhỏ (coccolith). Hàng tỷ tỷ vảy chất đống dưới đáy biển thành đá phấn trắng — đặt tên cho cả kỷ.',
      },
    ],
    continentsClimateVi:
      'Gondwana tan rã: Nam Mỹ tách khỏi châu Phi (Nam Đại Tây Dương mở ra), Ấn Độ trôi lên phía bắc. Mực nước biển cao hơn hôm nay hàng trăm mét (ước tính khoảng 100–250 m), biển nông phủ nhiều lục địa. Khí hậu nhà kính; có những đợt đại dương thiếu oxy trên diện rộng.',
    evidenceVi: [
      'Vách đá phấn trắng ở Dover (Anh) gồm vô số vảy coccolith nhìn thấy dưới kính hiển vi điện tử.',
      'Hóa thạch hoa ở Liêu Ninh (Trung Quốc) và hạt phấn hoa trong trầm tích cho thấy thực vật có hoa lan rộng nhanh.',
      'Các lớp đá phiến đen trên toàn cầu ghi lại những sự kiện thiếu oxy đại dương.',
      'Vòng tăng trưởng ngày trên vỏ trai rudist ~70 triệu năm cho một năm 372 ngày.',
    ],
    reflectionQuestionsVi: [
      'Hoa và côn trùng thụ phấn đã “giúp nhau” tiến hóa như thế nào?',
      'Nếu mực nước biển cao như kỷ Phấn Trắng, bờ biển Việt Nam sẽ thay đổi ra sao?',
    ],
  },

  17: {
    scene: {
      landscapeVi:
        'Ngay sau va chạm: sóng thần quét quanh vịnh Mexico, mưa hạt thủy tinh nóng rơi khắp nơi, cháy rừng ở nhiều vùng. Sau đó là cảnh quan trơ trụi, nơi dương xỉ là cây mọc lại đầu tiên.',
      skyVi:
        'Bầu trời tối sầm vì bụi, bồ hóng và sol khí lưu huỳnh; quang hợp có thể gần như ngừng trong nhiều tháng đến vài năm.',
      temperatureVi:
        '“Mùa đông va chạm”: nhiệt độ trung bình có thể giảm hơn 10 °C — có mô hình cho tới vài chục độ — trong vài năm. Sau đó CO₂ từ vụ va chạm làm Trái Đất ấm lên.',
      dayLengthVi: 'Khoảng 23,5 giờ.',
    },
    organisms: [
      {
        scientificName: 'Ammonoidea',
        nameVi: 'Cúc đá (ammonit)',
        descriptionVi:
          'Sống sót qua nhiều đại tuyệt chủng trước đó nhưng biến mất hẳn ở ranh giới K–Pg, có lẽ vì ấu trùng trôi nổi của chúng phụ thuộc sinh vật phù du bị sụp đổ.',
      },
      {
        scientificName: 'Neornithes',
        nameVi: 'Chim hiện đại',
        descriptionVi:
          'Nhánh khủng long duy nhất sống sót. Những loài sống trên mặt đất, ăn hạt có lẽ có lợi thế khi rừng bị tàn phá (giả thuyết).',
      },
      {
        scientificName: 'Purgatorius',
        nameVi: 'Purgatorius',
        descriptionVi:
          'Thú có vú nhỏ leo cây xuất hiện ngay sau va chạm, được xem là gần với tổ tiên linh trưởng — họ hàng rất xa của chúng ta.',
      },
      {
        scientificName: 'Crocodylia',
        nameVi: 'Cá sấu',
        descriptionVi: 'Sống sót tốt hơn nhiều bò sát lớn khác — có thể nhờ trao đổi chất chậm và kiếm ăn trong môi trường nước ngọt.',
      },
      {
        scientificName: 'Polypodiopsida',
        nameVi: 'Dương xỉ',
        descriptionVi:
          'Bào tử dương xỉ tăng vọt ngay trên lớp ranh giới — dương xỉ là “người tiên phong” phủ xanh mặt đất bị tàn phá.',
      },
    ],
    continentsClimateVi:
      'Bản đồ đã khá giống hôm nay, nhưng Ấn Độ còn đang trôi giữa Ấn Độ Dương và Nam Mỹ chưa nối với Bắc Mỹ. Cùng lúc đó, bẫy bazan Deccan (Ấn Độ) phun trào trên diện rộng — vai trò của nó trong cuộc tuyệt chủng vẫn đang được tranh luận.',
    evidenceVi: [
      'Lớp sét mỏng giàu iridi (kim loại hiếm trên vỏ Trái Đất nhưng phổ biến trong tiểu hành tinh) nằm ở ranh giới K–Pg khắp thế giới — được Luis và Walter Alvarez công bố năm 1980.',
      'Thạch anh “sốc” (có vân biến dạng chỉ sinh ra dưới áp suất cực lớn) và hạt cầu thủy tinh trong lớp ranh giới.',
      'Hố Chicxulub bị chôn vùi dưới bán đảo Yucatán, được phát hiện qua dị thường trọng lực và từ trường; năm 2016 các nhà khoa học đã khoan lấy mẫu vành trong của hố.',
      'Định tuổi argon–argon cho vụ va chạm khoảng 66,0 triệu năm, trùng khớp với tuyệt chủng.',
    ],
    reflectionQuestionsVi: [
      'Vì sao những loài nhỏ, ăn tạp, sống trong hang hoặc ăn hạt lại dễ sống sót hơn?',
      'Nếu tiểu hành tinh trượt qua Trái Đất, thú có vú — và loài người — có trở thành nhóm thống trị không?',
    ],
  },

  18: {
    scene: {
      landscapeVi:
        'Rừng mưa nhiệt đới và cận nhiệt lan xa về phía cực. Ở Bắc Cực Canada (đảo Ellesmere, Axel Heiberg) có rừng thủy sam, cá sấu và rùa sinh sống.',
      skyVi: 'CO₂ cao gấp nhiều lần hôm nay, đặc biệt ở đầu thế Eocen.',
      temperatureVi:
        'Đầu thế Eocen là thời kỳ nóng nhất Đại Tân Sinh: trung bình toàn cầu cao hơn thời tiền công nghiệp khoảng 10–16 °C (ước tính). Sau đó Trái Đất nguội dần; cuối Eocen (~34 triệu năm) băng bắt đầu phủ Nam Cực.',
      dayLengthVi: 'Khoảng 23,7 giờ.',
    },
    organisms: [
      {
        scientificName: 'Pakicetus',
        nameVi: 'Pakicetus — tổ tiên cá voi',
        descriptionVi: 'Thú bốn chân cỡ con chó sống ven nước ở Pakistan khoảng 50 triệu năm trước, nhưng tai trong đã giống cá voi.',
      },
      {
        scientificName: 'Basilosaurus',
        nameVi: 'Cá voi cổ Basilosaurus',
        descriptionVi: 'Cá voi thân dài như rắn biển (~40–34 triệu năm), vẫn còn đôi chân sau bé xíu — dấu tích tổ tiên trên cạn.',
      },
      {
        scientificName: 'Gastornis',
        nameVi: 'Chim khổng lồ Gastornis',
        descriptionVi:
          'Chim không bay cao gần 2 m với chiếc mỏ đồ sộ. Từng được cho là kẻ săn mồi, nay nhiều bằng chứng cho thấy nó ăn thực vật.',
      },
      {
        scientificName: 'Eohippus',
        nameVi: 'Ngựa bình minh Eohippus',
        descriptionVi: 'Tổ tiên ngựa chỉ cỡ con chó nhỏ, chân có nhiều ngón, sống trong rừng và ăn lá mềm.',
      },
      {
        scientificName: 'Darwinius masillae',
        nameVi: 'Linh trưởng “Ida”',
        descriptionVi:
          'Linh trưởng sớm (~47 triệu năm) ở mỏ Messel (Đức), hóa thạch gần như nguyên vẹn đến cả lông và thức ăn trong bụng.',
      },
    ],
    continentsClimateVi:
      'Ấn Độ va vào châu Á, bắt đầu nâng dãy Himalaya và cao nguyên Tây Tạng. Úc tách khỏi Nam Cực; sau đó dòng hải lưu vòng quanh Nam Cực hình thành, cô lập châu lục này trong giá lạnh. Bắc Đại Tây Dương tiếp tục mở rộng.',
    evidenceVi: [
      'Đồng vị oxy trong vỏ trùng lỗ (foraminifera — sinh vật đơn bào có vỏ vôi) ở lõi khoan đáy biển là “nhiệt kế” cho đường cong khí hậu Đại Tân Sinh.',
      'Mỏ Messel (Đức, di sản thế giới) lưu hóa thạch nguyên vẹn đến cả màu lông côn trùng và lông chim.',
      'Xương mắt cá chân hình “ròng rọc kép” của cá voi cổ nối chúng với bộ guốc chẵn — họ hàng gần nhất còn sống là hà mã.',
      'Hóa thạch cá sấu, rùa và rừng thủy sam ở Bắc Cực chứng minh vùng cực từng ấm áp.',
    ],
    reflectionQuestionsVi: [
      'Cực đại nhiệt Paleocen – Eocen là một “phép thử tự nhiên” về việc thải carbon nhanh. Ta học được gì cho hôm nay?',
      'Tổ tiên cá voi từng đi trên cạn. Những bằng chứng nào cho thấy điều đó?',
    ],
  },

  19: {
    scene: {
      landscapeVi:
        'Đồng cỏ và xavan (đồng cỏ lác đác cây) mở rộng ở châu Phi, châu Á, Bắc Mỹ; đàn ngựa ba ngón và linh dương chạy trên thảo nguyên. Từ khoảng 8–6 triệu năm trước, các loài cỏ chịu nóng – khô (cỏ C4) lan rộng.',
      skyVi: 'CO₂ ước tính khoảng 300–600 ppm tùy thời điểm và phương pháp đo — gần với ngày nay hơn các kỷ trước.',
      temperatureVi:
        'Giữa thế Miocen (~17–15 triệu năm) ấm hơn hôm nay vài độ, sau đó nguội và khô dần. Băng Nam Cực đã tồn tại; băng lớn ở Greenland đến muộn hơn, gần cuối kỷ.',
      dayLengthVi: 'Khoảng 23,9 giờ — gần như hôm nay.',
    },
    organisms: [
      {
        scientificName: 'Sahelanthropus tchadensis',
        nameVi: 'Người Toumaï',
        descriptionVi:
          'Hộp sọ khoảng 7 triệu năm ở Chad — có thể là một trong những thành viên sớm nhất của dòng dõi loài người (còn tranh luận).',
      },
      {
        scientificName: 'Australopithecus afarensis',
        nameVi: 'Vượn người phương nam (“Lucy”)',
        descriptionVi: 'Đi bằng hai chân nhưng não còn nhỏ; bộ xương “Lucy” (~3,2 triệu năm, Ethiopia) nổi tiếng nhất.',
      },
      {
        scientificName: 'Hipparion',
        nameVi: 'Ngựa ba ngón',
        descriptionVi: 'Ngựa có một ngón chính và hai ngón phụ nhỏ, phổ biến trên đồng cỏ khắp châu Á, châu Âu, châu Phi.',
      },
      {
        scientificName: 'Deinotherium',
        nameVi: 'Voi ngà cong Deinotherium',
        descriptionVi: 'Họ hàng của voi với cặp ngà mọc ở hàm dưới, cong xuống phía sau như hai chiếc móc.',
      },
      {
        scientificName: 'Otodus megalodon',
        nameVi: 'Cá mập Megalodon',
        descriptionVi: 'Cá mập lớn nhất từng biết, sống khoảng 23–3,6 triệu năm trước; ta biết nó chủ yếu qua những chiếc răng to bằng bàn tay.',
      },
    ],
    continentsClimateVi:
      'Bản đồ gần như hôm nay. Himalaya và Tây Tạng nâng cao làm gió mùa châu Á mạnh lên — chính là nhịp mùa mưa – mùa khô của Việt Nam. Địa Trung Hải từng gần cạn khô (khủng hoảng mặn Messinian); cuối kỷ, eo đất Panama nối hai châu Mỹ, cho phép động vật hai bên di cư qua lại.',
    evidenceVi: [
      'Hộp sọ “Toumaï” (Chad, 2001) và bộ xương “Lucy” (Ethiopia, 1974).',
      'Dấu chân Laetoli (Tanzania, ~3,66 triệu năm) in rõ bước đi bằng hai chân trên tro núi lửa.',
      'Lớp muối dày hàng trăm mét đến hơn một km dưới đáy Địa Trung Hải là dấu vết biển này từng bốc hơi gần cạn.',
      'Đồng vị carbon trong men răng động vật ăn cỏ và trong đất cổ cho thấy cỏ C4 lan rộng khoảng 8–6 triệu năm trước.',
    ],
    reflectionQuestionsVi: [
      'Khí hậu khô hơn và đồng cỏ mở rộng có thể liên quan thế nào tới việc tổ tiên loài người đi bằng hai chân?',
      'Dãy Himalaya cao lên có liên quan gì tới mùa mưa ở Việt Nam?',
    ],
  },

  20: {
    scene: {
      landscapeVi:
        'Băng dày vài km phủ Bắc Mỹ và Bắc Âu. Thảo nguyên lạnh khô trải từ Tây Âu qua Siberia tới Alaska. Ở Đông Nam Á, thềm Biển Đông lộ ra thành đồng bằng rộng (Sundaland), có những dòng sông lớn chảy qua — có thể đi bộ từ Việt Nam sang Borneo.',
      skyVi:
        'CO₂ chỉ khoảng 180–190 ppm, thuộc mức thấp nhất trong hàng trăm nghìn năm; không khí nhiều bụi hơn hôm nay.',
      temperatureVi:
        'Trung bình toàn cầu thấp hơn thời tiền công nghiệp khoảng 6 °C. Việt Nam khi đó mát và khô hơn bây giờ.',
      dayLengthVi: 'Khoảng 24 giờ — như hôm nay.',
    },
    organisms: [
      {
        scientificName: 'Mammuthus primigenius',
        nameVi: 'Voi ma mút lông xoăn',
        descriptionVi: 'Voi phủ lông dày, tai nhỏ, sống trên thảo nguyên băng giá Bắc bán cầu; xác đông lạnh còn được tìm thấy ở Siberia.',
      },
      {
        scientificName: 'Coelodonta antiquitatis',
        nameVi: 'Tê giác lông',
        descriptionVi: 'Tê giác lông dày với sừng dài, sống cùng voi ma mút; tuyệt chủng khi băng hà kết thúc.',
      },
      {
        scientificName: 'Homo sapiens',
        nameVi: 'Người hiện đại',
        descriptionVi: 'Đã có mặt ở châu Phi, châu Á, châu Âu và Úc; dấu chân ở White Sands (Mỹ) gợi ý người đã tới châu Mỹ (còn tranh luận).',
      },
      {
        scientificName: 'Homo neanderthalensis',
        nameVi: 'Người Neanderthal',
        descriptionVi:
          'Họ hàng gần của chúng ta, tuyệt chủng khoảng 40.000 năm trước — nhưng một phần nhỏ gen của họ vẫn còn trong nhiều người ngày nay.',
      },
      {
        scientificName: 'Gigantopithecus blacki',
        nameVi: 'Vượn khổng lồ',
        descriptionVi:
          'Vượn lớn nhất từng tồn tại, sống ở miền nam Trung Quốc và Việt Nam (răng hóa thạch tìm thấy ở hang động Lạng Sơn); tuyệt chủng từ trước cực đại băng hà, khoảng 300–200 nghìn năm trước.',
      },
    ],
    continentsClimateVi:
      'Lục địa như hôm nay nhưng đường bờ biển khác hẳn: nước biển thấp hơn khoảng 120 m nên cầu đất Bering nối châu Á với châu Mỹ, Sundaland nối Đông Dương với Sumatra, Java, Borneo, và Úc nối với New Guinea. Kỷ Đệ Tứ có hàng chục chu kỳ băng hà – gian băng, mỗi chu kỳ gần đây dài khoảng 100.000 năm, do những thay đổi nhỏ của quỹ đạo và trục quay Trái Đất (chu kỳ Milankovitch).',
    evidenceVi: [
      'Bọt khí cổ trong lõi băng Nam Cực (Vostok, EPICA) cho thấy CO₂ khoảng 180–190 ppm ở cực đại băng hà và khoảng 280 ppm ở các thời kỳ gian băng.',
      'Đồng vị oxy trong vỏ trùng lỗ ở đáy biển ghi lại hàng chục chu kỳ băng hà.',
      'Rạn san hô cổ chìm sâu ngoài khơi Barbados và Tahiti cho thấy mực nước biển từng thấp hơn khoảng 120 m.',
      'Khảo sát địa chấn phát hiện những lòng sông cổ bị chôn vùi trên thềm Sunda, dưới đáy Biển Đông.',
      'Tảng đá lạc và đê băng tích (đống đá do sông băng đẩy tới) đánh dấu nơi băng từng vươn tới.',
    ],
    reflectionQuestionsVi: [
      'Nếu nước biển hạ 120 m, đường bờ biển gần nơi bạn sống sẽ dịch ra xa bao nhiêu?',
      'Vì sao chỉ một thay đổi rất nhỏ trong quỹ đạo Trái Đất lại có thể kích hoạt cả một thời kỳ băng hà?',
    ],
  },

  21: {
    scene: {
      landscapeVi:
        'Rừng, đồng cỏ, sa mạc, băng — và khoảng một nửa diện tích đất có thể sinh sống đã thành đồng ruộng, đồng cỏ chăn nuôi. Ban đêm, ánh đèn thành phố nhìn thấy được từ vũ trụ.',
      skyVi:
        'CO₂ hơn 420 ppm, cao nhất ít nhất trong vài trăm nghìn năm. Mặt Trăng cách khoảng 384.400 km và vẫn đang lùi xa khoảng 3,8 cm mỗi năm.',
      temperatureVi:
        'Trung bình toàn cầu khoảng 15 °C, đã ấm hơn thời tiền công nghiệp khoảng 1,2–1,3 °C (trung bình nhiều năm); theo WMO, năm 2024 lần đầu vượt mốc 1,5 °C.',
      dayLengthVi:
        '24 giờ, nhưng ngày vẫn đang dài ra rất chậm — trung bình khoảng 1,8 mili giây mỗi thế kỷ trong hơn 2.700 năm qua.',
    },
    organisms: [
      {
        scientificName: 'Homo sapiens',
        nameVi: 'Con người',
        descriptionVi: 'Hơn 8 tỷ người — một loài duy nhất đang thay đổi khí quyển, đại dương và bề mặt hành tinh.',
      },
      {
        scientificName: 'Gallus gallus domesticus',
        nameVi: 'Gà nhà',
        descriptionVi:
          'Hơn 20 tỷ con sống cùng lúc — nhiều nhất trong các loài chim. Xương gà có thể trở thành “hóa thạch chỉ thị” cho thời đại của chúng ta.',
      },
      {
        scientificName: 'Scleractinia',
        nameVi: 'San hô tạo rạn',
        descriptionVi: 'Xây nên rạn san hô — nơi ở của rất nhiều loài biển; đang bị tẩy trắng hàng loạt khi nước biển nóng lên.',
      },
      {
        scientificName: 'Prochlorococcus',
        nameVi: 'Vi khuẩn lam Prochlorococcus',
        descriptionVi:
          'Một trong những sinh vật quang hợp phổ biến nhất đại dương, nhỏ tới mức không thể thấy bằng mắt — họ hàng của những vi khuẩn lam đã tạo ra oxy cho hành tinh.',
      },
      {
        scientificName: 'Pseudoryx nghetinhensis',
        nameVi: 'Sao la',
        descriptionVi:
          'Loài thú lớn được khoa học phát hiện năm 1992 ở Vũ Quang (Hà Tĩnh), hiện cực kỳ nguy cấp — biểu tượng cho đa dạng sinh học Việt Nam.',
      },
    ],
    continentsClimateVi:
      'Bảy châu lục vẫn đang di chuyển: Đại Tây Dương rộng thêm vài cm mỗi năm, Ấn Độ vẫn ép vào châu Á và Himalaya vẫn cao lên. Khí hậu Holocen ổn định suốt khoảng 11.700 năm nay đang biến đổi nhanh; mực nước biển dâng khoảng 3–4 mm mỗi năm và đang tăng tốc — đồng bằng sông Cửu Long là một trong những vùng dễ bị tổn thương nhất.',
    evidenceVi: [
      'Đường cong Keeling: CO₂ được đo liên tục ở Mauna Loa (Hawaii) từ năm 1958.',
      'CO₂ tăng thêm nghèo carbon-13 và không có carbon-14 — “dấu vân tay” của nhiên liệu hóa thạch, vốn là carbon chôn vùi hàng triệu năm.',
      'Vệ tinh đo độ cao mặt biển từ năm 1993 và vệ tinh trọng lực GRACE đo khối lượng băng Greenland, Nam Cực đang mất đi.',
      'Tia laser bắn lên các gương phản xạ do Apollo đặt trên Mặt Trăng đo được Mặt Trăng lùi xa khoảng 3,8 cm mỗi năm.',
    ],
    reflectionQuestionsVi: [
      'Than đá kỷ Than Đá cần hàng chục triệu năm để hình thành, nhưng loài người đốt nó trong vài thế kỷ. Điều đó có ý nghĩa gì?',
      'Các nhà địa chất trong tương lai xa sẽ tìm thấy “lớp đá” nào ghi dấu thời đại của chúng ta?',
      'Bạn có thể làm gì để giảm lượng carbon mình thải ra?',
    ],
  },
}

/** Nội dung mở rộng cho một stage id (undefined nếu chưa có). */
export function getEarthStageGuide(stageId: number): EarthStageGuide | undefined {
  return EARTH_STAGE_GUIDES[stageId]
}
