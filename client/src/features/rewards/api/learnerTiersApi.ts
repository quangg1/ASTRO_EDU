import { hasClientSession } from '@/features/auth/public'
import { getApiPathBase } from '@/lib/apiConfig'
import { fetchGemWalletFromServer } from './gemsWalletApi'
import { FEATURE_COURSES } from '@/lib/featureFlags'

const API = `${getApiPathBase()}/gems`

export interface LearnerTierPerk {
  id: string
  labelVi: string
  highlight: boolean
  /** Chỉ có nghĩa khi bật Khóa học (giảm giá khi mua khóa). */
  coursesOnly?: boolean
}

export interface LearnerTierPublic {
  id: string
  order: number
  emoji: string
  nameVi: string
  taglineVi: string
  minGemsEarned: number
  maxGemsEarned: number | null
  checkoutDiscountPct: number
  /** Nội dung Khám phá được mở miễn phí ở hạng này. */
  freeShowcase?: Array<'story' | 'orbit'>
  perks: LearnerTierPerk[]
}

/** Quyền lợi hiển thị được lúc này — ẩn giảm giá khóa học khi Khóa học đang tắt. */
export function visibleTierPerks(tier: Pick<LearnerTierPublic, 'perks'>): LearnerTierPerk[] {
  return tier.perks.filter((perk) => FEATURE_COURSES || !perk.coursesOnly)
}

/** % giảm khi mua khóa — 0 khi Khóa học đang tắt. */
export function tierCheckoutDiscountPct(tier: Pick<LearnerTierPublic, 'checkoutDiscountPct'>): number {
  return FEATURE_COURSES ? tier.checkoutDiscountPct : 0
}

export interface LearnerTierProgress {
  current: LearnerTierPublic
  next: LearnerTierPublic | null
  gemsEarned: number
  gemsToNext: number
  progressPct: number
}

export interface LearnerTiersCatalog {
  tiers: LearnerTierPublic[]
  policyVi: string
}

export async function fetchLearnerTiersCatalog(): Promise<LearnerTiersCatalog | null> {
  try {
    const res = await fetch(`${API}/learner-tiers`, { cache: 'no-store' })
    const data = await res.json()
    if (!data?.success || !data?.data?.tiers) return null
    return {
      tiers: data.data.tiers as LearnerTierPublic[],
      policyVi: String(data.data.policyVi || ''),
    }
  } catch {
    return null
  }
}

/** Catalog + tiến độ user (nếu đăng nhập). */
export async function fetchLearnerTiersWithProgress(): Promise<{
  catalog: LearnerTiersCatalog
  progress: LearnerTierProgress | null
  gemBalance: number
} | null> {
  const catalog = await fetchLearnerTiersCatalog()
  if (!catalog) return null
  if (!hasClientSession()) {
    return { catalog, progress: null, gemBalance: 0 }
  }
  const wallet = await fetchGemWalletFromServer()
  return {
    catalog,
    progress: wallet?.learnerTier ?? null,
    gemBalance: wallet?.balance ?? 0,
  }
}

export function formatGemsEarnedRange(tier: LearnerTierPublic): string {
  if (tier.maxGemsEarned == null) {
    return `${tier.minGemsEarned.toLocaleString('vi-VN')}+ gem đã kiếm`
  }
  if (tier.minGemsEarned <= 0) {
    return `0 – ${tier.maxGemsEarned.toLocaleString('vi-VN')} gem`
  }
  return `${tier.minGemsEarned.toLocaleString('vi-VN')} – ${tier.maxGemsEarned.toLocaleString('vi-VN')} gem`
}
