#!/usr/bin/env node
/**
 * Nạp điểm neo bề mặt từ data/anchors/<bodyId>.json vào collection surfaceanchors.
 *
 *   node scripts/anchors-seed.js            # dry-run: kiểm schema + cho biết điểm nào sẽ thêm/cập nhật
 *   node scripts/anchors-seed.js --apply-db # ghi vào Mongo (MONGODB_URI)
 *
 * Điểm đã sửa trong Studio (origin 'cms') không bao giờ bị ghi đè. Server cũng tự chạy bước này khi khởi động.
 * Ảnh: scripts/anchors-media.js.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const anchors = require('../features/anchors/services/anchorService');

async function main() {
  const apply = process.argv.includes('--apply-db');
  const sets = anchors._readSeedSets();
  for (const s of sets) console.log(`seed ${s.bodyId}: ${s.anchors.length} điểm`);
  if (!process.env.MONGODB_URI) {
    console.log('Không có MONGODB_URI — chỉ kiểm schema.');
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const plan = await anchors.syncSeed({ dryRun: !apply });
    const counts = plan.reduce((acc, p) => ({ ...acc, [p.action]: (acc[p.action] || 0) + 1 }), {});
    console.log(`${apply ? '[db]' : '[dry]'} ${JSON.stringify(counts)}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
