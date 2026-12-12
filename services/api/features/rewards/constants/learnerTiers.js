/**
 * Learner tiers — progression từ totalGemsEarned (gem đã kiếm, không trừ khi tiêu).
 * Perk checkout: một nguồn giảm / đơn (coupon | gem voucher | learner_tier).
 */

/**
 * `freeShowcase`: loại nội dung Khám phá được mở miễn phí ở hạng này.
 * Perk có `coursesOnly` chỉ có ý nghĩa khi bật Khóa học — client ẩn khi tắt.
 */
const LEARNER_TIERS = [
  {
    id: 'observer',
    order: 0,
    emoji: '🌑',
    nameVi: 'Người quan sát',
    taglineVi: 'Bắt đầu khám phá vũ trụ tri thức.',
    minGemsEarned: 0,
    maxGemsEarned: 99,
    checkoutDiscountPct: 0,
    freeShowcase: [],
    /** SKU trang trí tự unlock khi lên hạng (để trống nếu chưa seed). */
    decorationSkus: [],
    perks: [
      { id: 'baseline', labelVi: 'Học toàn bộ lộ trình và Khám phá 3D', highlight: false },
      { id: 'lesson_unlock', labelVi: 'Học bài về một thiên thể là mở luôn story và quỹ đạo của nó', highlight: false },
    ],
  },
  {
    id: 'navigator',
    order: 1,
    emoji: '🔭',
    nameVi: 'Hoa tiêu',
    taglineVi: 'Đã có thói quen học — khoảng 1–2 tuần học đều.',
    minGemsEarned: 100,
    maxGemsEarned: 499,
    checkoutDiscountPct: 0,
    freeShowcase: [],
    decorationSkus: ['tier_navigator_trail'],
    perks: [
      { id: 'badge', labelVi: 'Huy hiệu Hoa tiêu trên hồ sơ', highlight: true },
      { id: 'trail', labelVi: 'Mở khóa 1 hiệu ứng trail avatar', highlight: true },
    ],
  },
  {
    id: 'astronomer',
    order: 2,
    emoji: '🌟',
    nameVi: 'Nhà thiên văn',
    taglineVi: 'Người học bền bỉ — đã đi qua phần lớn lộ trình cơ bản.',
    minGemsEarned: 500,
    maxGemsEarned: 1499,
    checkoutDiscountPct: 5,
    freeShowcase: ['story'],
    decorationSkus: ['tier_astronomer_frame'],
    perks: [
      { id: 'free_story', labelVi: 'Mở miễn phí mọi story tour trong Khám phá', highlight: true },
      { id: 'frame', labelVi: 'Khung avatar Nhà thiên văn', highlight: true },
      { id: 'checkout_5', labelVi: 'Giảm 5% khóa trả phí (theo hạng, không trừ gem)', highlight: false, coursesOnly: true },
    ],
  },
  {
    id: 'pioneer',
    order: 3,
    emoji: '🚀',
    nameVi: 'Người tiên phong',
    taglineVi: 'Đã học sâu nhiều chủ đề, cả độ sâu Chuyên sâu.',
    minGemsEarned: 1500,
    maxGemsEarned: 3999,
    checkoutDiscountPct: 10,
    freeShowcase: ['story', 'orbit'],
    decorationSkus: ['tier_pioneer_cosmetic'],
    perks: [
      { id: 'free_orbit', labelVi: 'Mở miễn phí mọi quỹ đạo trong Khám phá', highlight: true },
      { id: 'cosmetic', labelVi: 'Trang trí Người tiên phong độc quyền', highlight: true },
      { id: 'beta', labelVi: 'Ưu tiên dùng thử tính năng mới (theo đợt mời)', highlight: false },
      { id: 'checkout_10', labelVi: 'Giảm 10% khóa trả phí (theo hạng, không trừ gem)', highlight: false, coursesOnly: true },
    ],
  },
  {
    id: 'voyager',
    order: 4,
    emoji: '✨',
    nameVi: 'Nhà du hành',
    taglineVi: 'Gần như hoàn thành toàn bộ lộ trình — hạt nhân của cộng đồng.',
    minGemsEarned: 4000,
    maxGemsEarned: null,
    checkoutDiscountPct: 15,
    freeShowcase: ['story', 'orbit'],
    decorationSkus: ['tier_voyager_badge'],
    perks: [
      { id: 'badge_v', labelVi: 'Huy hiệu Nhà du hành độc quyền', highlight: true },
      { id: 'featured', labelVi: 'Cơ hội được giới thiệu trên Cộng đồng', highlight: false },
      { id: 'checkout_15', labelVi: 'Giảm 15% khóa trả phí (theo hạng, không trừ gem)', highlight: false, coursesOnly: true },
    ],
  },
];

function getLearnerTierByEarned(totalGemsEarned) {
  const total = Math.max(0, Math.round(Number(totalGemsEarned) || 0));
  let current = LEARNER_TIERS[0];
  for (const tier of LEARNER_TIERS) {
    if (total >= tier.minGemsEarned) current = tier;
  }
  return current;
}

function getNextLearnerTier(tierId) {
  const idx = LEARNER_TIERS.findIndex((t) => t.id === tierId);
  if (idx < 0 || idx >= LEARNER_TIERS.length - 1) return null;
  return LEARNER_TIERS[idx + 1];
}

function getLearnerTierProgress(totalGemsEarned) {
  const total = Math.max(0, Math.round(Number(totalGemsEarned) || 0));
  const current = getLearnerTierByEarned(total);
  const next = getNextLearnerTier(current.id);
  if (!next) {
    return {
      current: formatTierPublic(current),
      next: null,
      gemsEarned: total,
      gemsToNext: 0,
      progressPct: 100,
    };
  }
  const span = next.minGemsEarned - current.minGemsEarned;
  const into = total - current.minGemsEarned;
  const progressPct = span > 0 ? Math.min(100, Math.round((into / span) * 100)) : 100;
  return {
    current: formatTierPublic(current),
    next: formatTierPublic(next),
    gemsEarned: total,
    gemsToNext: Math.max(0, next.minGemsEarned - total),
    progressPct,
  };
}

function formatTierPublic(tier) {
  return {
    id: tier.id,
    order: tier.order,
    emoji: tier.emoji,
    nameVi: tier.nameVi,
    taglineVi: tier.taglineVi,
    minGemsEarned: tier.minGemsEarned,
    maxGemsEarned: tier.maxGemsEarned,
    checkoutDiscountPct: tier.checkoutDiscountPct,
    freeShowcase: tier.freeShowcase || [],
    perks: tier.perks,
  };
}

function listLearnerTiersPublic() {
  return LEARNER_TIERS.map(formatTierPublic);
}

function compareTierOrder(aId, bId) {
  const a = LEARNER_TIERS.find((t) => t.id === aId);
  const b = LEARNER_TIERS.find((t) => t.id === bId);
  return (a?.order ?? 0) - (b?.order ?? 0);
}

module.exports = {
  LEARNER_TIERS,
  getLearnerTierByEarned,
  getNextLearnerTier,
  getLearnerTierProgress,
  listLearnerTiersPublic,
  formatTierPublic,
  compareTierOrder,
};
