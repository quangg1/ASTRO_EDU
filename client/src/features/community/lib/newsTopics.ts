/**
 * Chủ đề tin thiên văn — bản sao nhãn của
 * `services/api/features/community/constants/newsTopics.js` (khóa phải trùng).
 */
export type NewsTopicKey =
  | 'planets'
  | 'stars'
  | 'galaxies'
  | 'black-holes'
  | 'exoplanets'
  | 'missions'
  | 'earth'
  | 'sky-events'

export type NewsTopicMeta = {
  key: NewsTopicKey
  /** Nhãn đầy đủ (bộ lọc) */
  label: string
  /** Nhãn ngắn (badge trên thẻ) */
  short: string
  emoji: string
}

export const NEWS_TOPICS: NewsTopicMeta[] = [
  { key: 'planets', label: 'Hành tinh & Hệ Mặt Trời', short: 'Hệ Mặt Trời', emoji: '🪐' },
  { key: 'stars', label: 'Sao & tinh vân', short: 'Sao & tinh vân', emoji: '✨' },
  { key: 'galaxies', label: 'Thiên hà & vũ trụ học', short: 'Thiên hà', emoji: '🌌' },
  { key: 'black-holes', label: 'Hố đen & vũ trụ cực hạn', short: 'Hố đen', emoji: '🕳️' },
  { key: 'exoplanets', label: 'Ngoại hành tinh & sự sống', short: 'Ngoại hành tinh', emoji: '🌍' },
  { key: 'missions', label: 'Sứ mệnh & kính thiên văn', short: 'Sứ mệnh', emoji: '🛰️' },
  { key: 'earth', label: 'Trái Đất từ không gian', short: 'Trái Đất', emoji: '🌏' },
  { key: 'sky-events', label: 'Hiện tượng bầu trời', short: 'Bầu trời đêm', emoji: '🌠' },
]

const BY_KEY = new Map(NEWS_TOPICS.map((t) => [t.key as string, t]))

export function newsTopicMeta(key: string | null | undefined): NewsTopicMeta | null {
  if (!key) return null
  return BY_KEY.get(key) ?? null
}

export function isNewsTopicKey(key: string | null | undefined): key is NewsTopicKey {
  return Boolean(key && BY_KEY.has(key))
}
