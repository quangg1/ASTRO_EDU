const {
  showcaseEntityContentRepository,
} = require('../repositories/showcaseEntityContentRepository');
const catalogService = require('./showcaseCatalogService');
const skyTargetService = require('./skyTargetService');
const { CONSTELLATION_TARGET_IDS } = require('../constants/constellationTargetIds');

const ENTITY_SET_TTL_MS = 5 * 60_000;
let entityIdSetCache = null; // { at, set }

/**
 * API công khai của content3d cho các feature khác (mở khóa bằng gem, agent):
 * đọc nội dung 3D mà không cần chạm vào model của feature này.
 */
function getEntityContent(entityId) {
  return showcaseEntityContentRepository.findByEntityId(entityId);
}

/** panelConfig do Studio entity lưu trong catalog bundle (không nằm ở ShowcaseEntityContent). */
async function getEntityPanelConfig(entityId) {
  const bundle = await catalogService.getBundle();
  const id = String(entityId || '').trim();
  const row = (bundle?.catalog || []).find((entry) => String(entry?.id || '').trim() === id);
  return row?.panelConfig ?? null;
}

function getCatalogBundle() {
  return catalogService.getBundle();
}

/**
 * Mã thực thể có thật trong Khám phá: catalog 3D, quỹ đạo, mục tiêu bầu trời và
 * 88 chòm sao. Thưởng gem cho "khám phá" chỉ tính trên tập này; từng ngôi sao lẻ
 * (`star-hip-*`) vẫn được đóng dấu hộ chiếu nhưng không cộng gem.
 * @returns {Promise<Set<string>>}
 */
async function getRewardableEntityIdSet() {
  if (entityIdSetCache && Date.now() - entityIdSetCache.at < ENTITY_SET_TTL_MS) {
    return entityIdSetCache.set;
  }
  const [bundle, sky] = await Promise.all([
    catalogService.getBundle().catch(() => null),
    skyTargetService.getPublicCatalog().catch(() => null),
  ]);
  const set = new Set(CONSTELLATION_TARGET_IDS);
  for (const row of [...(bundle?.catalog || []), ...(bundle?.orbits || []), ...(sky?.targets || [])]) {
    const id = String(row?.id || '').trim();
    if (id) set.add(id);
  }
  // Không có catalog (lỗi DB) thì không giữ cache để lần sau đọc lại.
  if (bundle) entityIdSetCache = { at: Date.now(), set };
  return set;
}

module.exports = { getEntityContent, getEntityPanelConfig, getCatalogBundle, getRewardableEntityIdSet };
