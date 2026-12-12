/** Hạng thám hiểm theo tổng số dấu trong Sổ thám hiểm. */
export const PASSPORT_RANKS = [
  { min: 0, name: 'Tân binh' },
  { min: 5, name: 'Nhà thám hiểm' },
  { min: 15, name: 'Hoa tiêu vũ trụ' },
  { min: 35, name: 'Nhà du hành' },
  { min: 70, name: 'Huyền thoại thiên hà' },
] as const

export type PassportRank = (typeof PASSPORT_RANKS)[number]

export function passportRank(total: number): { rank: PassportRank; next: PassportRank | null; progressPct: number } {
  let index = 0
  PASSPORT_RANKS.forEach((r, i) => {
    if (total >= r.min) index = i
  })
  const rank = PASSPORT_RANKS[index]
  const next = PASSPORT_RANKS[index + 1] ?? null
  const progressPct = next ? Math.round(((total - rank.min) / (next.min - rank.min)) * 100) : 100
  return { rank, next, progressPct }
}
