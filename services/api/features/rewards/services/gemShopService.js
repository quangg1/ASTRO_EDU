const {
  countPaidPublishedCourses,
} = require('../../courses/services/courseCatalogService');
const { getPublicRuntimeSummary } = require('./gemRuntimeConfigService');
const { listVisiblePublic } = require('./shopCatalogService');
const { listLearnerTiersPublic } = require('../constants/learnerTiers');

const LEARNER_TIER_POLICY_VI =
  'Hạng tính trên tổng gem bạn đã kiếm (không giảm khi tiêu). Gem từ học và khám phá tối đa 200 mỗi ngày, mỗi bài chỉ thưởng một lần.';

function getLearnerTiers() {
  return { tiers: listLearnerTiersPublic(), policyVi: LEARNER_TIER_POLICY_VI };
}

/** Tab voucher chỉ có nghĩa khi trong hệ thống thực sự có khóa trả phí. */
async function getBootstrap() {
  const [paidCoursesCount, runtime] = await Promise.all([
    countPaidPublishedCourses(),
    getPublicRuntimeSummary(),
  ]);
  return { paidCoursesCount, voucherTabVisible: paidCoursesCount >= 1, ...runtime };
}

function listCatalogItems() {
  return listVisiblePublic();
}

module.exports = { getLearnerTiers, getBootstrap, listCatalogItems };
