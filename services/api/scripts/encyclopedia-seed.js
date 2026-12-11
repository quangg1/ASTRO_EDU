#!/usr/bin/env node
/**
 * Nạp bài bách khoa từ data/encyclopedia/*.json vào collection encyclopediaarticles.
 *
 *   node scripts/encyclopedia-seed.js            # dry-run: kiểm schema + cho biết bài nào sẽ thêm/cập nhật
 *   node scripts/encyclopedia-seed.js --apply-db # ghi vào Mongo (MONGODB_URI)
 *
 * Bài đã sửa trong Studio (origin 'cms') không bao giờ bị ghi đè. Server cũng tự chạy bước này khi khởi động.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const encyclopedia = require('../features/encyclopedia/services/encyclopediaService');

async function main() {
  const apply = process.argv.includes('--apply-db');
  const seeds = encyclopedia._readSeedArticles();
  console.log(`seed hợp lệ: ${seeds.map((s) => s.article.id).join(', ')}`);
  if (!process.env.MONGODB_URI) {
    console.log('Không có MONGODB_URI — chỉ kiểm schema.');
    return;
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const plan = await encyclopedia.syncSeed({ dryRun: !apply });
    for (const p of plan) console.log(`${apply ? '[db]' : '[dry]'} ${p.id}: ${p.action}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
