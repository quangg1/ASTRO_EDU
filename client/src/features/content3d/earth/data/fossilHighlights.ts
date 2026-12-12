/**
 * Hóa thạch nổi bật theo từng giai đoạn của "Lịch sử sâu" Trái Đất.
 * - Nơi tìm thấy (lat/lng), vị trí lúc sinh vật sống (paleolat/paleolng, mô hình GPlates) và tuổi:
 *   Paleobiology Database (paleobiodb.org), một bản ghi có thật gần địa điểm nổi tiếng của loài.
 * - Ảnh: Wikimedia Commons / ESA (giấy phép tự do) → client/public/images/fossils → CDN; bắt buộc ghi công.
 * - Mô tả tiếng Việt: Cosmo Learn.
 */
import type { FossilGroupId } from '../lib/fossilGroups'

export type FossilHighlight = {
  id: string
  /** id giai đoạn trong earthHistoryData (9 = Cambri … 20 = Pleistocen). */
  stageId: number
  nameVi: string
  latin: string
  group: FossilGroupId
  siteVi: string
  whyVi: string
  lat: number
  lng: number
  paleolat: number
  paleolng: number
  maxMa: number
  minMa: number
  formation: string | null
  image: { path: string; credit: string; license: string; sourceUrl: string; noteVi: string | null }
}

export const FOSSIL_HIGHLIGHTS: readonly FossilHighlight[] = [
  {
    id: "anomalocaris",
    stageId: 9,
    nameVi: "Anomalocaris",
    latin: "Anomalocaris",
    group: "arthropod",
    siteVi: "Trừng Giang, Vân Nam (Trung Quốc)",
    whyVi: "Một trong những kẻ săn mồi lớn đầu tiên của Trái Đất — dài tới gần nửa mét khi đa số động vật khác chỉ cỡ vài cm. Hóa thạch Trừng Giang giữ được cả phần mềm.",
    lat: 24.8,
    lng: 102.583,
    paleolat: 3.78,
    paleolng: 74.41,
    maxMa: 521,
    minMa: 516,
    formation: "Yuanshan",
    image: {
      path: "/images/fossils/anomalocaris.webp",
      credit: "Chris Woodrich",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Anomalocaris_canadensis_(TMP_2023.003.0003),_Royal_Tyrrell_Museum,_Drumheller,_Alberta,_2025-07-13.jpg",
      noteVi: null
    }
  },
  {
    id: "hallucigenia",
    stageId: 9,
    nameVi: "Hallucigenia",
    latin: "Hallucigenia",
    group: "arthropod",
    siteVi: "Đá phiến Burgess, British Columbia (Canada)",
    whyVi: "Sinh vật nhiều gai kỳ lạ — các nhà khoa học từng dựng ngược nó, tưởng gai là chân. Họ hàng xa của giun nhung ngày nay.",
    lat: 51.438,
    lng: -116.472,
    paleolat: 37.6,
    paleolng: -120.16,
    maxMa: 509.7,
    minMa: 505.3,
    formation: "Burgess Shale",
    image: {
      path: "/images/fossils/hallucigenia.webp",
      credit: "Han Zeng",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:USNM_PAL_83935_Hallucigenia_sparsa_Image_1.jpg",
      noteVi: null
    }
  },
  {
    id: "olenellus",
    stageId: 9,
    nameVi: "Bọ ba thùy Olenellus",
    latin: "Olenellus",
    group: "arthropod",
    siteVi: "British Columbia (Canada)",
    whyVi: "Bọ ba thùy là một trong những động vật đầu tiên có mắt phức hợp làm bằng tinh thể canxit. Olenellus sống ở đầu kỷ Cambri và được dùng để định tuổi đá.",
    lat: 49.594,
    lng: -115.694,
    paleolat: 40.91,
    paleolng: -130.41,
    maxMa: 514.5,
    minMa: 506.5,
    formation: "Eager",
    image: {
      path: "/images/fossils/olenellus.webp",
      credit: "Jonathan Chen",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Olenellus_NMNH.jpg",
      noteVi: null
    }
  },
  {
    id: "isotelus",
    stageId: 10,
    nameVi: "Bọ ba thùy Isotelus",
    latin: "Isotelus maximus",
    group: "arthropod",
    siteVi: "Ontario (Canada)",
    whyVi: "Bọ ba thùy lớn của kỷ Ordovic; một loài trong chi này dài hơn 70 cm — bọ ba thùy lớn nhất từng được biết.",
    lat: 43.667,
    lng: -79.417,
    paleolat: -22.72,
    paleolng: -106.4,
    maxMa: 449.6,
    minMa: 443.1,
    formation: "Georgian Bay",
    image: {
      path: "/images/fossils/isotelus.webp",
      credit: "Chris Woodrich",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Isotelus_rex_(TMP_2009.003.0003),_Royal_Tyrrell_Museum,_Drumheller,_Alberta,_2025-07-13.jpg",
      noteVi: null
    }
  },
  {
    id: "endoceras",
    stageId: 10,
    nameVi: "Ốc anh vũ vỏ thẳng Endoceras",
    latin: "Endoceras proteiforme",
    group: "mollusc",
    siteVi: "Ontario (Canada)",
    whyVi: "Vỏ hình nón thẳng có thể dài vài mét — kẻ săn mồi lớn nhất biển Ordovic, họ hàng xa của ốc anh vũ và mực ngày nay.",
    lat: 44.433,
    lng: -78.783,
    paleolat: -15.04,
    paleolng: -106.83,
    maxMa: 453.8,
    minMa: 451,
    formation: "Verulam",
    image: {
      path: "/images/fossils/endoceras.webp",
      credit: "Ghedoghedo",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Endoceras.JPG",
      noteVi: null
    }
  },
  {
    id: "didymograptus",
    stageId: 10,
    nameVi: "Bút đá Didymograptus",
    latin: "Didymograptus murchisoni",
    group: "plankton",
    siteVi: "Xứ Wales (Vương quốc Anh)",
    whyVi: "Bút đá (graptolit) sống thành tập đoàn trôi nổi. Chúng tiến hóa nhanh nên mỗi loài đánh dấu một khoảng thời gian ngắn — \"đồng hồ\" để định tuổi đá Ordovic.",
    lat: 52.241,
    lng: -3.38,
    paleolat: -46.61,
    paleolng: -88.07,
    maxMa: 469.4,
    minMa: 458.2,
    formation: "Gilwern Volcanic",
    image: {
      path: "/images/fossils/didymograptus.webp",
      credit: "kevinzim / Kevin Walsh, retouched by Verisimilus",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Didymograptus_murchisoni_small.jpg",
      noteVi: null
    }
  },
  {
    id: "tiktaalik",
    stageId: 11,
    nameVi: "Tiktaalik",
    latin: "Tiktaalik roseae",
    group: "fish",
    siteVi: "Đảo Ellesmere, Nunavut (Canada)",
    whyVi: "Mắt xích giữa cá và động vật bốn chân: có vây nhưng bên trong là xương giống cánh tay, cổ cử động được. Lúc sống nó ở gần xích đạo — nay hóa thạch nằm ở vùng Bắc Cực.",
    lat: 77.9,
    lng: -86.16,
    paleolat: -0.25,
    paleolng: -31.8,
    maxMa: 382.31,
    minMa: 372.15,
    formation: "Fram",
    image: {
      path: "/images/fossils/tiktaalik.webp",
      credit: "Eduard Solà",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tiktaalik_Chicago.JPG",
      noteVi: null
    }
  },
  {
    id: "dunkleosteus",
    stageId: 11,
    nameVi: "Cá giáp Dunkleosteus",
    latin: "Dunkleosteus raveri",
    group: "fish",
    siteVi: "Ohio (Hoa Kỳ)",
    whyVi: "Cá săn mồi bọc giáp dài nhiều mét, không có răng thật mà có các phiến xương sắc như lưỡi kéo.",
    lat: 41.405,
    lng: -82.595,
    paleolat: -33.76,
    paleolng: -48.3,
    maxMa: 372.15,
    minMa: 358.86,
    formation: "Ohio Shale",
    image: {
      path: "/images/fossils/dunkleosteus.webp",
      credit: "James St. John",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Dunkleosteus_terrelli_(fossil_fish)_(Cleveland_Shale_Member,_Ohio_Shale,_Upper_Devonian;_Rocky_River_Valley,_Cleveland,_Ohio,_USA)_21_(34001200911).jpg",
      noteVi: null
    }
  },
  {
    id: "euryspirifer",
    stageId: 11,
    nameVi: "Tay cuộn Euryspirifer",
    latin: "Euryspirifer",
    group: "shell",
    siteVi: "Miền Bắc Việt Nam (hệ tầng Bản Nguồn)",
    whyVi: "Tay cuộn có vỏ \"xòe cánh\" rộng, phổ biến ở biển nông kỷ Devon. Hóa thạch tay cuộn ở miền Bắc cho thấy vùng đất này từng là đáy biển ấm, nằm gần xích đạo.",
    lat: 21.183,
    lng: 105.067,
    paleolat: 1.43,
    paleolng: 87.54,
    maxMa: 413.02,
    minMa: 410.62,
    formation: "Ban Nguon",
    image: {
      path: "/images/fossils/euryspirifer.webp",
      credit: "MspreilsCN",
      license: "CC0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Fossils_of_Euryspirifer_in_Guangxi.jpg",
      noteVi: "Ảnh mẫu ở Quảng Tây (Trung Quốc), giáp Việt Nam"
    }
  },
  {
    id: "meganeura",
    stageId: 12,
    nameVi: "Chuồn chuồn khổng lồ Meganeura",
    latin: "Meganeura monyi",
    group: "arthropod",
    siteVi: "Commentry (Pháp)",
    whyVi: "Côn trùng bay lớn nhất từng được biết, sải cánh khoảng 70 cm. Khí quyển giàu oxy của kỷ Than Đá có thể đã giúp côn trùng lớn đến vậy.",
    lat: 46.29,
    lng: 2.75,
    paleolat: 0.35,
    paleolng: 16.76,
    maxMa: 303.7,
    minMa: 298.9,
    formation: "Commentry Shales",
    image: {
      path: "/images/fossils/meganeura.webp",
      credit: "Gaëlle Doitteau & Sandra DAILLIE",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Meganeura_monyi_MNHN_R51142_1.jpg",
      noteVi: null
    }
  },
  {
    id: "arthropleura",
    stageId: 12,
    nameVi: "Rết khổng lồ Arthropleura",
    latin: "Arthropleura cristata",
    group: "arthropod",
    siteVi: "Pennsylvania (Hoa Kỳ)",
    whyVi: "Động vật chân khớp lớn nhất từng sống trên cạn, dài tới khoảng 2,5 m, bò dưới tán rừng kỷ Than Đá.",
    lat: 40.798,
    lng: -80.475,
    paleolat: -8.85,
    paleolng: -18.96,
    maxMa: 309.8,
    minMa: 307.4,
    formation: "Kittanning",
    image: {
      path: "/images/fossils/arthropleura.webp",
      credit: "Mickaël Lhéritier, Gregory D. Edgecombe, Russell J. Garwood, Adrien Buisson, Alexis Gerbe, Nicolás Mongiardino Koch, Jean Vannier, Gilles Escarguel, Jérome Adri",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Arthropleura_sp._MNHN.F.SOT002122.jpg",
      noteVi: null
    }
  },
  {
    id: "lepidodendron",
    stageId: 12,
    nameVi: "Cây vảy Lepidodendron",
    latin: "Lepidodendron",
    group: "plant",
    siteVi: "Joggins, Nova Scotia (Canada)",
    whyVi: "Cây thân gỗ cao tới 30–40 m, họ hàng của thạch tùng nhỏ bé ngày nay. Rừng của chúng bị vùi lấp tạo nên phần lớn than đá mà con người khai thác.",
    lat: 45.699,
    lng: -64.451,
    paleolat: -13.31,
    paleolng: -10.29,
    maxMa: 318.7,
    minMa: 316.9,
    formation: "Joggins",
    image: {
      path: "/images/fossils/lepidodendron.webp",
      credit: "Falconaumanni",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Lepidodendron_reconstrucci%C3%B3n.jpg",
      noteVi: null
    }
  },
  {
    id: "lystrosaurus",
    stageId: 13,
    nameVi: "Lystrosaurus",
    latin: "Lystrosaurus murrayi",
    group: "reptile",
    siteVi: "Bồn Karoo (Nam Phi)",
    whyVi: "Loài ăn cỏ cỡ con lợn, họ hàng xa của thú, sống sót qua đại tuyệt chủng Permi–Tam Điệp rồi trở nên cực kỳ phổ biến. Hóa thạch có ở Nam Phi, Ấn Độ và Nam Cực — bằng chứng các lục địa từng nối liền.",
    lat: -31.183,
    lng: 24.95,
    paleolat: -50.13,
    paleolng: -13.06,
    maxMa: 251.902,
    minMa: 250.8,
    formation: "Katberg",
    image: {
      path: "/images/fossils/lystrosaurus.webp",
      credit: "Rama",
      license: "CC BY-SA 2.0 fr",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Lystrosaurus_hedini_IMG_4469.jpg",
      noteVi: null
    }
  },
  {
    id: "hindeodus",
    stageId: 13,
    nameVi: "Răng nón Hindeodus parvus",
    latin: "Hindeodus parvus",
    group: "fish",
    siteVi: "Mai Sơn (Meishan), Chiết Giang (Trung Quốc)",
    whyVi: "Vi hóa thạch \"răng nón\" (conodont). Lần xuất hiện đầu tiên của loài này ở Meishan được chọn làm \"cột mốc vàng\" quốc tế cho ranh giới Permi–Tam Điệp.",
    lat: 31,
    lng: 120,
    paleolat: -7,
    paleolng: 117.27,
    maxMa: 251.902,
    minMa: 251.1,
    formation: "Qinglong",
    image: {
      path: "/images/fossils/hindeodus.webp",
      credit: "Muhui Zhang, Haishui Jiang, Mark A. Purnell, Xulong Lai",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Hindeodus_elements.jpg",
      noteVi: null
    }
  },
  {
    id: "eoraptor",
    stageId: 14,
    nameVi: "Eoraptor",
    latin: "Eoraptor lunensis",
    group: "reptile",
    siteVi: "Ischigualasto, San Juan (Argentina)",
    whyVi: "Một trong những khủng long sớm nhất, dài khoảng 1 m — khi đó khủng long còn nhỏ và chưa thống trị.",
    lat: -31.101,
    lng: -68.905,
    paleolat: -37.31,
    paleolng: -27.45,
    maxMa: 233.6,
    minMa: 227.3,
    formation: "Ischigualasto",
    image: {
      path: "/images/fossils/eoraptor.webp",
      credit: "Rjcastillo",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Eoraptor_Lunensis_20250105.jpg",
      noteVi: null
    }
  },
  {
    id: "coelophysis",
    stageId: 14,
    nameVi: "Coelophysis",
    latin: "Coelophysis",
    group: "reptile",
    siteVi: "Ghost Ranch, New Mexico (Hoa Kỳ)",
    whyVi: "Khủng long ăn thịt nhỏ, nhanh nhẹn. Hàng trăm bộ xương được tìm thấy cùng một chỗ ở Ghost Ranch.",
    lat: 36.332,
    lng: -106.473,
    paleolat: 10.64,
    paleolng: -35.12,
    maxMa: 227.3,
    minMa: 205.7,
    formation: "Chinle",
    image: {
      path: "/images/fossils/coelophysis.webp",
      credit: "James St. John",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Coelophysis_bauri_mount.jpg",
      noteVi: null
    }
  },
  {
    id: "archaeopteryx",
    stageId: 15,
    nameVi: "Chim thủy tổ Archaeopteryx",
    latin: "Archaeopteryx lithographica",
    group: "reptile",
    siteVi: "Solnhofen, Bayern (Đức)",
    whyVi: "Nửa chim nửa khủng long: có lông vũ và cánh nhưng vẫn có răng, ngón có vuốt và đuôi xương dài.",
    lat: 48.893,
    lng: 10.99,
    paleolat: 32.05,
    paleolng: 23.76,
    maxMa: 149.2,
    minMa: 145.06,
    formation: "Solnhofen",
    image: {
      path: "/images/fossils/archaeopteryx.webp",
      credit: "H. Raab (User: Vesta)",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Archaeopteryx_lithographica_(Berlin_specimen).jpg",
      noteVi: null
    }
  },
  {
    id: "stegosaurus",
    stageId: 15,
    nameVi: "Stegosaurus",
    latin: "Stegosaurus",
    group: "reptile",
    siteVi: "Hệ tầng Morrison, Colorado (Hoa Kỳ)",
    whyVi: "Khủng long ăn cỏ với hàng phiến xương trên lưng và đuôi có gai; bộ não chỉ cỡ quả óc chó.",
    lat: 39.676,
    lng: -105.193,
    paleolat: 26.24,
    paleolng: -40.91,
    maxMa: 152.21,
    minMa: 145.06,
    formation: "Morrison",
    image: {
      path: "/images/fossils/stegosaurus.webp",
      credit: "Susannah Maidment et al. & Natural History Museum, London",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Journal.pone.0138352.g001A.jpg",
      noteVi: null
    }
  },
  {
    id: "giraffatitan",
    stageId: 15,
    nameVi: "Giraffatitan",
    latin: "Giraffatitan brancai",
    group: "reptile",
    siteVi: "Tendaguru (Tanzania)",
    whyVi: "Khủng long cổ dài khổng lồ — bộ xương dựng ở bảo tàng Berlin cao hơn 13 m, một trong những bộ xương khủng long cao nhất thế giới.",
    lat: -9.68,
    lng: 39.214,
    paleolat: -37.94,
    paleolng: 31.27,
    maxMa: 152.21,
    minMa: 149.2,
    formation: "Tendaguru",
    image: {
      path: "/images/fossils/giraffatitan.webp",
      credit: "Shadowgate from Novara, ITALY",
      license: "CC BY 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Museum_f%C3%BCr_Naturkunde_(36556352434).jpg",
      noteVi: null
    }
  },
  {
    id: "archaefructus",
    stageId: 16,
    nameVi: "Archaefructus — hoa cổ",
    latin: "Archaefructus liaoningensis",
    group: "plant",
    siteVi: "Liêu Ninh (Trung Quốc)",
    whyVi: "Một trong những thực vật có hoa sớm nhất, sống trong nước, hoa còn rất đơn giản.",
    lat: 41.615,
    lng: 120.835,
    paleolat: 41.74,
    paleolng: 128.6,
    maxMa: 125.77,
    minMa: 121.4,
    formation: "Yixian",
    image: {
      path: "/images/fossils/archaefructus.webp",
      credit: "Jonathan Chen",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Archaefructus_liaoningensis_BMNHC.jpg",
      noteVi: null
    }
  },
  {
    id: "ichthyovenator",
    stageId: 16,
    nameVi: "Ichthyovenator",
    latin: "Ichthyovenator laosensis",
    group: "reptile",
    siteVi: "Savannakhet (Lào)",
    whyVi: "Khủng long ăn cá họ spinosaurid có cánh buồm trên lưng — một trong những bộ xương spinosaurid đầy đủ nhất ở châu Á, tìm thấy rất gần Việt Nam.",
    lat: 16.32,
    lng: 105.67,
    paleolat: 12.18,
    paleolng: 126.68,
    maxMa: 121.4,
    minMa: 113.2,
    formation: "Grès supérieurs",
    image: {
      path: "/images/fossils/ichthyovenator.webp",
      credit: "★Kumiko★",
      license: "CC BY-SA 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Ichthyovenator_laosensis_skeletal_mount_NMNS.jpg",
      noteVi: null
    }
  },
  {
    id: "mosasaurus",
    stageId: 16,
    nameVi: "Thằn lằn biển Mosasaurus",
    latin: "Mosasaurus",
    group: "reptile",
    siteVi: "Maastricht (Hà Lan)",
    whyVi: "Bò sát biển dài hơn 10 m. Mẫu đầu tiên đào được ở mỏ đá gần Maastricht thế kỷ 18 — một trong những hóa thạch khiến con người lần đầu nghĩ đến chuyện loài có thể tuyệt chủng.",
    lat: 50.85,
    lng: 5.7,
    paleolat: 38.45,
    paleolng: 15.1,
    maxMa: 72.2,
    minMa: 66,
    formation: "Gulpen",
    image: {
      path: "/images/fossils/mosasaurus.webp",
      credit: "Ghedoghedo",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Mosasaurus_hoffmannii_-_skeleton.jpg",
      noteVi: null
    }
  },
  {
    id: "tyrannosaurus",
    stageId: 17,
    nameVi: "Khủng long bạo chúa T. rex",
    latin: "Tyrannosaurus rex",
    group: "reptile",
    siteVi: "Hell Creek, Montana (Hoa Kỳ)",
    whyVi: "Sống trong vài triệu năm cuối cùng trước va chạm Chicxulub. Lúc đó vùng Montana nằm xa hơn về phía bắc so với hôm nay.",
    lat: 47.733,
    lng: -106.256,
    paleolat: 58.33,
    paleolng: -64.26,
    maxMa: 72.2,
    minMa: 66,
    formation: "Hell Creek",
    image: {
      path: "/images/fossils/tyrannosaurus.webp",
      credit: "ScottRobertAnselmo",
      license: "CC BY-SA 3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tyrannosaurus_Rex_Holotype.jpg",
      noteVi: null
    }
  },
  {
    id: "triceratops",
    stageId: 17,
    nameVi: "Khủng long ba sừng Triceratops",
    latin: "Triceratops",
    group: "reptile",
    siteVi: "Hell Creek, Montana (Hoa Kỳ)",
    whyVi: "Một trong những khủng long cuối cùng — hóa thạch nằm trong những lớp đá ngay bên dưới ranh giới K–Pg.",
    lat: 47.721,
    lng: -106.526,
    paleolat: 58.49,
    paleolng: -63.87,
    maxMa: 72.2,
    minMa: 66,
    formation: "Hell Creek",
    image: {
      path: "/images/fossils/triceratops.webp",
      credit: "IJReid",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Triceratops_herd_AM.jpg",
      noteVi: null
    }
  },
  {
    id: "darwinius",
    stageId: 18,
    nameVi: "Darwinius masillae (\"Ida\")",
    latin: "Darwinius masillae",
    group: "mammal",
    siteVi: "Mỏ Messel, Hessen (Đức)",
    whyVi: "Bộ xương linh trưởng cổ gần như nguyên vẹn, còn cả đường viền lông và thức ăn trong dạ dày. Mỏ Messel là di sản thế giới UNESCO.",
    lat: 49.933,
    lng: 8.733,
    paleolat: 42.07,
    paleolng: 14.18,
    maxMa: 48.07,
    minMa: 41.03,
    formation: "Messel",
    image: {
      path: "/images/fossils/darwinius.webp",
      credit: "Jens L. Franzen, Philip D. Gingerich, Jörg Habersetzer1, Jørn H. Hurum, Wighart von Koenigswald, B. Holly Smith",
      license: "CC BY-SA 2.5",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Darwinius_masillae_PMO_214.214.jpg",
      noteVi: null
    }
  },
  {
    id: "basilosaurus",
    stageId: 18,
    nameVi: "Cá voi cổ Basilosaurus",
    latin: "Basilosaurus isis",
    group: "mammal",
    siteVi: "Wadi Al-Hitan, Fayum (Ai Cập)",
    whyVi: "Cá voi cổ dài khoảng 15–18 m nhưng vẫn còn đôi chân sau tí hon — bằng chứng cá voi tiến hóa từ thú sống trên cạn. \"Thung lũng Cá voi\" giữa sa mạc là di sản UNESCO.",
    lat: 29.259,
    lng: 30.036,
    paleolat: 18.96,
    paleolng: 31.55,
    maxMa: 37.71,
    minMa: 33.9,
    formation: "Gehannam",
    image: {
      path: "/images/fossils/basilosaurus.webp",
      credit: "Tim from Washington, D.C., United States of America",
      license: "CC BY-SA 2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Basilosaurus_cetoides_(1).jpg",
      noteVi: null
    }
  },
  {
    id: "australopithecus",
    stageId: 19,
    nameVi: "\"Lucy\" — Australopithecus afarensis",
    latin: "Australopithecus afarensis",
    group: "mammal",
    siteVi: "Hadar, Afar (Ethiopia)",
    whyVi: "Bộ xương người vượn khoảng 3,2 triệu năm tuổi, đi thẳng bằng hai chân nhưng bộ não chỉ lớn hơn của tinh tinh một chút.",
    lat: 11.09,
    lng: 40.59,
    paleolat: 10.2,
    paleolng: 40.47,
    maxMa: 3.6,
    minMa: 2.58,
    formation: "Hadar",
    image: {
      path: "/images/fossils/australopithecus.webp",
      credit: "120",
      license: "CC BY 2.5",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Reconstruction_of_the_fossil_skeleton_of_%22Lucy%22_the_Australopithecus_afarensis.jpg",
      noteVi: null
    }
  },
  {
    id: "megalodon",
    stageId: 19,
    nameVi: "Cá mập Megalodon",
    latin: "Otodus megalodon",
    group: "fish",
    siteVi: "North Carolina (Hoa Kỳ)",
    whyVi: "Cá mập lớn nhất từng sống, ước tính dài khoảng 15 m hoặc hơn; răng to bằng bàn tay người.",
    lat: 35.4,
    lng: -76.8,
    paleolat: 37.3,
    paleolng: -68.62,
    maxMa: 23.04,
    minMa: 13.82,
    formation: "Pungo River",
    image: {
      path: "/images/fossils/megalodon.webp",
      credit: "JJonahJackalope",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Megalodon_jaw,_Tellus_Science_Museum.jpg",
      noteVi: null
    }
  },
  {
    id: "mammoth",
    stageId: 20,
    nameVi: "Voi ma mút lông xoăn",
    latin: "Mammuthus primigenius",
    group: "mammal",
    siteVi: "Alaska (Hoa Kỳ)",
    whyVi: "Thích nghi với băng hà cuối: lông dày, tai nhỏ. Một quần thể nhỏ trên đảo Wrangel còn sống tới khoảng 4.000 năm trước.",
    lat: 64.838,
    lng: -147.716,
    paleolat: 65.14,
    paleolng: -147.58,
    maxMa: 2.58,
    minMa: 0.0117,
    formation: null,
    image: {
      path: "/images/fossils/mammoth.webp",
      credit: "Lou.gruber",
      license: "Public domain",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Siegsdorfer_Mammut.jpg",
      noteVi: null
    }
  },
  {
    id: "gigantopithecus",
    stageId: 20,
    nameVi: "Vượn khổng lồ Gigantopithecus",
    latin: "Gigantopithecus blacki",
    group: "mammal",
    siteVi: "Quảng Tây (Trung Quốc), sát biên giới Việt Nam",
    whyVi: "Loài vượn lớn nhất từng sống, có thể cao tới khoảng 3 m. Chỉ biết qua răng và xương hàm — răng của nó cũng được tìm thấy ở hang Thẩm Khuyên (Lạng Sơn).",
    lat: 22.275,
    lng: 107.501,
    paleolat: 22.03,
    paleolng: 107.41,
    maxMa: 2.58,
    minMa: 0.774,
    formation: null,
    image: {
      path: "/images/fossils/gigantopithecus.webp",
      credit: "Jonathan Chen",
      license: "CC BY-SA 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Gigantopithecus_UIMNH_(cropped).jpg",
      noteVi: null
    }
  },
  {
    id: "homo-erectus",
    stageId: 20,
    nameVi: "Người đứng thẳng — Người Java",
    latin: "Homo erectus",
    group: "mammal",
    siteVi: "Trinil, Đông Java (Indonesia)",
    whyVi: "Mẫu Homo erectus đầu tiên được phát hiện (năm 1891). Đây là loài người đầu tiên rời châu Phi và lan khắp châu Á.",
    lat: -7.367,
    lng: 111.35,
    paleolat: -7.37,
    paleolng: 111.35,
    maxMa: 1.8,
    minMa: 0.129,
    formation: null,
    image: {
      path: "/images/fossils/homo-erectus.webp",
      credit: "Eduard Pop et al.",
      license: "CC BY 4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Java_Man_holotype.jpg",
      noteVi: null
    }
  }
]

/** Mốc thời gian (triệu năm trước) của từng giai đoạn trong earthHistoryData — để ghép theo thời gian. */
const STAGE_TIME_MA: Record<number, number> = {
  9: 540, 10: 450, 11: 380, 12: 320, 13: 252, 14: 230, 15: 150, 16: 100, 17: 66, 18: 50, 19: 10, 20: 0.02,
}

export function fossilHighlightsForStage(stageId: number): FossilHighlight[] {
  return FOSSIL_HIGHLIGHTS.filter((h) => h.stageId === stageId)
}

/**
 * Theo mốc thời gian của giai đoạn đang xem (Lịch sử sâu dùng "beat" của phần tường thuật — mã khác
 * earthHistoryData, nhưng cùng mốc thời gian).
 */
export function fossilHighlightsForTime(timeMa: number): FossilHighlight[] {
  return FOSSIL_HIGHLIGHTS.filter((h) => {
    const t = STAGE_TIME_MA[h.stageId]
    return t != null && Math.abs(t - timeMa) <= Math.max(0.05, t * 0.02)
  })
}

/** Quãng đường (km, theo đường tròn lớn) từ vị trí lúc sinh vật sống tới nơi hóa thạch nằm hôm nay. */
export function fossilDriftKm(h: Pick<FossilHighlight, 'lat' | 'lng' | 'paleolat' | 'paleolng'>): number {
  const r = Math.PI / 180
  const x =
    Math.sin(((h.lat - h.paleolat) * r) / 2) ** 2 +
    Math.cos(h.paleolat * r) * Math.cos(h.lat * r) * Math.sin(((h.lng - h.paleolng) * r) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(x))
}
