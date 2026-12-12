#!/usr/bin/env node
/**
 * Sửa nội dung story tour trong showcase catalog (MongoDB):
 *   1. Artemis I chưa có model 3D → dùng chung model của Artemis II (cùng tên lửa SLS + tàu Orion).
 *   2. Tour Sao Mộc: thêm chặng Juno (tàu đang hoạt động) ngay sau Galileo.
 *   3. Tour Sao Hỏa: chặng cuối "các sứ mệnh hiện tại" bay tới tàu MRO thay vì chỉ quay vào hành tinh.
 *   4. Chú thích Artemis II: bỏ thì tương lai "sẽ là" (không phụ thuộc thời điểm đọc).
 *
 * Mặc định CHỈ IN thay đổi; thêm --apply để ghi:
 *   node scripts/patch-showcase-stories.js           # xem trước
 *   node scripts/patch-showcase-stories.js --apply   # ghi vào DB (MONGODB_URI trong services/api/.env)
 *
 * Chạy lại an toàn: bước nào đã áp dụng thì bỏ qua.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const { showcaseCatalogRepository } = require('../features/content3d/repositories/showcaseCatalogRepository');

const APPLY = process.argv.includes('--apply');

const JUNO_STEP = {
  entityId: 'sc-juno',
  captionVi:
    'Juno (từ 2016) bay quỹ đạo cực quanh Sao Mộc — đo trọng trường và từ trường, nhìn xuyên lớp mây để hiểu cấu trúc bên trong hành tinh khí khổng lồ.',
  durationSec: 9,
};
const MRO_CAPTION =
  'Tàu quỹ đạo MRO (từ 2006) chụp ảnh độ phân giải cao và chuyển dữ liệu cho xe tự hành — các sứ mệnh hiện nay tìm dấu vết sự sống cổ và chuẩn bị đưa mẫu đất đá về Trái Đất.';
const ARTEMIS2_CAPTION =
  'Artemis II là chuyến bay có người đầu tiên của chương trình, bay vòng quanh Mặt Trăng — bước đệm trước khi đưa phi hành gia hạ cánh lên bề mặt.';

function stepEntity(wp) {
  return String(wp?.entityId || '').trim();
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('Thiếu MONGODB_URI trong services/api/.env');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const parts = await showcaseCatalogRepository.loadBundleParts();
    const catalog = parts.catalog.map((c) => ({ ...c }));
    const stories = parts.stories.map((s) => ({ ...s, waypoints: (s.waypoints || []).map((w) => ({ ...w })) }));
    const changes = [];

    // 1. Model Artemis I
    const a1 = catalog.find((c) => c.id === 'sc-artemis1');
    const a2 = catalog.find((c) => c.id === 'sc-artemis2');
    if (a1 && a2 && !String(a1.modelUrl || '').trim() && String(a2.modelUrl || '').trim()) {
      a1.modelUrl = a2.modelUrl;
      changes.push(`sc-artemis1.modelUrl ← model của sc-artemis2 (${a2.modelUrl})`);
    }

    // 2. Juno sau Galileo trong tour Sao Mộc
    const jupiter = stories.find((s) => s.id === 'story-jupiter');
    if (jupiter && catalog.some((c) => c.id === 'sc-juno') && !jupiter.waypoints.some((w) => stepEntity(w) === 'sc-juno')) {
      const gi = jupiter.waypoints.findIndex((w) => stepEntity(w) === 'sc-galileo');
      jupiter.waypoints.splice(gi >= 0 ? gi + 1 : jupiter.waypoints.length, 0, { ...JUNO_STEP });
      changes.push(`story-jupiter: thêm chặng sc-juno ở vị trí ${gi >= 0 ? gi + 2 : jupiter.waypoints.length}`);
    }

    // 3. MRO cho chặng cuối tour Sao Hỏa
    const mars = stories.find((s) => s.id === 'story-mars');
    if (mars && catalog.some((c) => c.id === 'sc-mro') && !mars.waypoints.some((w) => stepEntity(w) === 'sc-mro')) {
      const last = mars.waypoints[mars.waypoints.length - 1];
      if (last && stepEntity(last) === 'planet-mars') {
        mars.waypoints[mars.waypoints.length - 1] = { entityId: 'sc-mro', captionVi: MRO_CAPTION, durationSec: last.durationSec || 9 };
        changes.push('story-mars: chặng cuối → sc-mro');
      }
    }

    // 4. Chú thích Artemis II
    const artemis = stories.find((s) => s.id === 'story-artemis');
    const a2step = artemis?.waypoints.find((w) => stepEntity(w) === 'sc-artemis2');
    if (a2step && /sẽ là/i.test(a2step.captionVi || '')) {
      changes.push(`story-artemis/sc-artemis2: "${a2step.captionVi}" → "${ARTEMIS2_CAPTION}"`);
      a2step.captionVi = ARTEMIS2_CAPTION;
    }

    if (!changes.length) {
      console.log('Không có gì cần sửa (đã áp dụng hoặc thiếu dữ liệu).');
      return;
    }
    console.log(`${APPLY ? 'Áp dụng' : 'Xem trước'} ${changes.length} thay đổi:`);
    for (const c of changes) console.log(' -', c);
    if (!APPLY) {
      console.log('\nChưa ghi gì. Chạy lại với --apply để ghi vào DB.');
      return;
    }
    await showcaseCatalogRepository.saveBundleParts({ catalog, orbits: parts.orbits, stories });
    console.log('Đã ghi. Danh mục trên site tự làm mới sau vài phút (hoặc tải lại trang).');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
