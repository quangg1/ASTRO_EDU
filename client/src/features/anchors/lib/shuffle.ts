/**
 * Trộn thứ tự đáp án ổn định theo id câu hỏi (cùng câu → cùng thứ tự, không nhảy khi render lại),
 * để vị trí đáp án đúng trong dữ liệu không lộ ra cho người học.
 */
export function stableShuffle<T>(items: readonly T[], seedKey: string): Array<{ item: T; index: number }> {
  let h = 2166136261
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rand = () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 10_000) / 10_000
  }
  const out = items.map((item, index) => ({ item, index }))
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
