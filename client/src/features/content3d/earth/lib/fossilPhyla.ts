/**
 * Chủng loại hóa thạch (ngành - phylum) dùng trong app.
 * Màu dùng cho legend và điểm 3D; nameVi + description cho chú thích UI.
 * Các phylum khác (từ PBDB) sẽ dùng tên gốc và mô tả "Nhóm sinh vật cổ."
 */

export interface PhylumInfo {
  nameVi: string
  description: string
  color: string
}

export const PHYLUM_INFO: Record<string, PhylumInfo> = {
  Arthropoda: {
    nameVi: 'Động vật Chân khớp',
    description: 'Côn trùng, giáp xác, nhện và bọ ba thùy (trilobite). Có bộ xương ngoài và chân phân đốt.',
    color: '#ff6b6b',
  },
  Mollusca: {
    nameVi: 'Động vật Thân mềm',
    description: 'Ốc, sò, mực, bạch tuộc. Thân mềm, nhiều loài có vỏ đá vôi.',
    color: '#4ecdc4',
  },
  Chordata: {
    nameVi: 'Động vật Có dây sống',
    description: 'Cá, lưỡng cư, bò sát, chim, thú. Có dây sống hoặc xương sống.',
    color: '#45b7d1',
  },
  Brachiopoda: {
    nameVi: 'Động vật Tay cuộn',
    description: 'Sinh vật biển hai mảnh vỏ, bám đáy. Rất phổ biến trong hóa thạch cổ.',
    color: '#f9ca24',
  },
  Echinodermata: {
    nameVi: 'Động vật Da gai',
    description: 'Sao biển, cầu gai, hải sâm. Cơ thể đối xứng tỏa tròn, thường có gai.',
    color: '#a55eea',
  },
  Cnidaria: {
    nameVi: 'Ruột khoang (Thích ty bào)',
    description: 'San hô, sứa, hải quỳ. Cơ thể đơn giản, có tế bào gai để bắt mồi.',
    color: '#ff9ff3',
  },
  Bryozoa: {
    nameVi: 'Động vật Hình rêu',
    description: 'Sống thành tập đoàn nhỏ bám đáy biển, trông như rêu. Phổ biến từ kỷ Ordovic.',
    color: '#26de81',
  },
  Porifera: {
    nameVi: 'Động vật Thân lỗ',
    description: 'Bọt biển — động vật đa bào đơn giản nhất, không có mô thật sự, sống bằng cách lọc nước.',
    color: '#00b894',
  },
  Foraminifera: {
    nameVi: 'Trùng lỗ',
    description: 'Sinh vật đơn bào (nguyên sinh) có vỏ, thường bằng đá vôi. Dùng để suy ra nhiệt độ và môi trường biển cổ.',
    color: '#fd79a8',
  },
  Radiolaria: {
    nameVi: 'Trùng phóng xạ',
    description: 'Sinh vật đơn bào (nguyên sinh) có bộ xương silica, trôi nổi ở biển.',
    color: '#e17055',
  },
  Angiospermae: {
    nameVi: 'Thực vật Hạt kín',
    description: 'Thực vật có hoa, hạt nằm trong quả. Lan rộng từ kỷ Phấn Trắng.',
    color: '#55efc4',
  },
  Pteridophyta: {
    nameVi: 'Dương xỉ',
    description: 'Dương xỉ, thực vật bào tử. Phổ biến trong các kỷ cổ.',
    color: '#00cec9',
  },
  Hemichordata: {
    nameVi: 'Động vật Nửa dây sống',
    description: 'Họ hàng gần của động vật có dây sống, sống ở biển (giun đầu mũi tên, bút đá — graptolite).',
    color: '#fab1a0',
  },
  Nematoda: {
    nameVi: 'Giun tròn',
    description: 'Giun tròn, ký sinh hoặc tự do. Ít hóa thạch do cơ thể mềm.',
    color: '#dfe6e9',
  },
  Tracheophyta: {
    nameVi: 'Thực vật có mạch',
    description: 'Thực vật có mạch dẫn nước: dương xỉ, cây hạt trần, cây có hoa. Lên cạn từ kỷ Silur–Devon.',
    color: '#34d399',
  },
  Bryophyta: {
    nameVi: 'Rêu',
    description: 'Thực vật nhỏ không có mạch dẫn, thuộc nhóm lên cạn sớm nhất.',
    color: '#86efac',
  },
  Annelida: {
    nameVi: 'Giun đốt',
    description: 'Giun nhiều đốt như giun đất, rươi. Ít hóa thạch vì thân mềm, chủ yếu để lại ống và dấu vết.',
    color: '#fca5a5',
  },
  Cyanobacteria: {
    nameVi: 'Vi khuẩn lam',
    description: 'Vi khuẩn quang hợp tạo oxy; xây nên stromatolite. Thủ phạm của Sự kiện Oxy hóa Lớn.',
    color: '#22d3ee',
  },
  Chlorophyta: {
    nameVi: 'Tảo lục',
    description: 'Tảo xanh — họ hàng của tổ tiên thực vật trên cạn.',
    color: '#4ade80',
  },
  Rhodophyta: {
    nameVi: 'Tảo đỏ',
    description: 'Tảo đỏ, nhiều loài tiết đá vôi góp phần xây rạn.',
    color: '#f472b6',
  },
  Retaria: {
    nameVi: 'Trùng lỗ & trùng phóng xạ',
    description: 'Nhóm sinh vật đơn bào có vỏ (trùng lỗ, trùng phóng xạ) — vi hóa thạch phổ biến trong trầm tích biển.',
    color: '#fd79a8',
  },
  default: {
    nameVi: 'Khác',
    description: 'Nhóm sinh vật cổ khác trong cơ sở dữ liệu hóa thạch.',
    color: '#9ca3af',
  },
}

/** Metadata từ API (MongoDB). Nếu có thì ưu tiên dùng thay PHYLUM_INFO. */
export type PhylumMetadataMap = Record<string, { nameVi: string; description: string; color: string }> | null

/** Màu theo phylum. Ưu tiên metadata từ MongoDB, fallback PHYLUM_INFO. */
export function getPhylumColor(phylum: string, metadata?: PhylumMetadataMap): string {
  if (metadata && metadata[phylum]?.color) return metadata[phylum].color
  return PHYLUM_INFO[phylum]?.color ?? PHYLUM_INFO.default.color
}

/** Thông tin hiển thị cho phylum (tên Việt + mô tả). Ưu tiên metadata từ MongoDB. */
export function getPhylumInfo(phylum: string, metadata?: PhylumMetadataMap): PhylumInfo {
  if (metadata && metadata[phylum]) {
    const m = metadata[phylum]
    return {
      nameVi: m.nameVi || phylum || 'Chưa xác định',
      description: m.description || PHYLUM_INFO.default.description,
      color: m.color || PHYLUM_INFO.default.color,
    }
  }
  return PHYLUM_INFO[phylum] ?? { ...PHYLUM_INFO.default, nameVi: phylum || 'Chưa xác định' }
}

/** Tên tiếng Việt ngắn của ngành, kèm tên khoa học nếu khác: "Chân khớp (Arthropoda)". */
export function phylumNameVi(phylum: string | null | undefined, metadata?: PhylumMetadataMap): string {
  const key = String(phylum ?? '').trim()
  if (!key) return 'Chưa xác định'
  const info = getPhylumInfo(key, metadata)
  if (!info.nameVi || info.nameVi === key) return key
  return `${info.nameVi} (${key})`
}
