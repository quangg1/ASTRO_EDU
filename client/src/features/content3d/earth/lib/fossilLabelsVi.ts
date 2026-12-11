/**
 * Nhãn tiếng Việt cho trường môi trường PBDB (`taxon_environment` / `environment`) — từ vựng
 * PBDB tiếng Anh, ví dụ "marine", "terrestrial", "shallow subtidal", "reef, buildup or bioherm".
 * Không nhận ra → giữ nguyên chuỗi gốc (không bịa).
 */

const EXACT: Record<string, string> = {
  marine: 'Biển',
  'marine indet.': 'Biển (chưa rõ chi tiết)',
  brackish: 'Nước lợ',
  freshwater: 'Nước ngọt',
  terrestrial: 'Trên cạn',
  hypersaline: 'Nước siêu mặn',
  'marine, terrestrial': 'Biển và trên cạn',
  'marine,terrestrial': 'Biển và trên cạn',
  'marine and terrestrial': 'Biển và trên cạn',
  'freshwater, terrestrial': 'Nước ngọt và trên cạn',
  'brackish, freshwater': 'Nước lợ và nước ngọt',
  'carbonate indet.': 'Biển — trầm tích đá vôi (chưa rõ)',
  'siliciclastic indet.': 'Trầm tích vụn (chưa rõ)',
  'shallow subtidal': 'Biển nông dưới triều',
  'shallow subtidal indet.': 'Biển nông dưới triều',
  'deep subtidal': 'Biển sâu dưới triều',
  'deep subtidal indet.': 'Biển sâu dưới triều',
  'deep subtidal ramp': 'Dốc thềm biển sâu',
  'deep subtidal shelf': 'Thềm lục địa sâu',
  'offshore': 'Ngoài khơi',
  'offshore indet.': 'Ngoài khơi',
  'offshore shelf': 'Thềm lục địa ngoài khơi',
  'offshore ramp': 'Dốc thềm ngoài khơi',
  'transition zone/lower shoreface': 'Đới chuyển tiếp ven bờ',
  'marginal marine indet.': 'Ven biển',
  'coastal indet.': 'Ven biển',
  'peritidal': 'Vùng triều',
  'lagoonal': 'Đầm phá',
  'lagoonal/restricted shallow subtidal': 'Đầm phá / biển nông kín',
  'reef, buildup or bioherm': 'Rạn sinh vật',
  'perireef or subreef': 'Quanh rạn',
  'intrashelf/intraplatform reef': 'Rạn trong thềm',
  'platform/shelf-margin reef': 'Rạn rìa thềm',
  'slope/ramp reef': 'Rạn sườn dốc',
  'basinal (carbonate)': 'Bồn trũng biển sâu (đá vôi)',
  'basinal (siliciclastic)': 'Bồn trũng biển sâu (trầm tích vụn)',
  'basinal (siliceous)': 'Bồn trũng biển sâu (silica)',
  'deltaic indet.': 'Châu thổ',
  'delta plain': 'Đồng bằng châu thổ',
  'delta front': 'Rìa châu thổ',
  'prodelta': 'Tiền châu thổ',
  'estuary/bay': 'Cửa sông / vịnh',
  'foreshore': 'Bãi triều',
  'shoreface': 'Ven bờ',
  'sand shoal': 'Bãi cát ngầm',
  'fluvial indet.': 'Sông',
  'fluvial-lacustrine indet.': 'Sông – hồ',
  'channel': 'Lòng sông',
  'channel lag': 'Trầm tích đáy lòng sông',
  'coarse channel fill': 'Trầm tích lòng sông thô',
  'fine channel fill': 'Trầm tích lòng sông mịn',
  'floodplain': 'Bãi bồi',
  'crevasse splay': 'Bãi tràn đê sông',
  'levee': 'Đê tự nhiên ven sông',
  'wet floodplain': 'Bãi bồi ẩm',
  'dry floodplain': 'Bãi bồi khô',
  'lacustrine indet.': 'Hồ',
  'lacustrine - large': 'Hồ lớn',
  'lacustrine - small': 'Hồ nhỏ',
  'pond': 'Ao',
  'swamp': 'Đầm lầy',
  'mire/swamp': 'Đầm lầy than bùn',
  'terrestrial indet.': 'Trên cạn',
  'eolian indet.': 'Do gió (cồn cát)',
  'dune': 'Cồn cát',
  'cave': 'Hang động',
  'fissure fill': 'Khe nứt đá',
  'karst indet.': 'Vùng karst (đá vôi)',
  'tar': 'Hố nhựa đường',
  'spring': 'Mạch nước',
  'glacial': 'Băng hà',
}

const KEYWORDS: Array<[RegExp, string]> = [
  [/reef/i, 'Rạn sinh vật'],
  [/subtidal/i, 'Biển dưới triều'],
  [/offshore|basinal/i, 'Biển sâu / ngoài khơi'],
  [/shelf|ramp/i, 'Thềm biển'],
  [/delta/i, 'Châu thổ'],
  [/lagoon/i, 'Đầm phá'],
  [/fluvial|channel|river/i, 'Sông'],
  [/lacustrine|lake/i, 'Hồ'],
  [/floodplain/i, 'Bãi bồi'],
  [/swamp|mire/i, 'Đầm lầy'],
  [/eolian|dune/i, 'Cồn cát'],
  [/marine/i, 'Biển'],
  [/terrestrial/i, 'Trên cạn'],
]

export function fossilEnvironmentVi(raw: string | null | undefined): string | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const key = s.toLowerCase()
  if (EXACT[key]) return EXACT[key]
  for (const [re, vi] of KEYWORDS) {
    if (re.test(s)) return `${vi} (${s})`
  }
  return s
}

/**
 * Site id cho sự kiện `deep_history_site_opened` khi mở hóa thạch trong Lịch sử sâu Trái Đất.
 * Theo **ngành** (không theo từng mẫu PBDB) — thưởng việc khám phá một nhóm sinh vật mới,
 * tránh “cày” gem bằng cách bấm hàng nghìn chấm. Server chống trùng theo (entityId, siteId).
 */
export function fossilSiteIdForReward(phylum: string | null | undefined): string | null {
  const p = String(phylum ?? '').trim()
  if (!p) return null
  return `fossil-phylum:${p.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}
