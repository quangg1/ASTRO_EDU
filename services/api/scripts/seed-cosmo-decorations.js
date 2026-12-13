#!/usr/bin/env node
/**
 * Thêm bộ khung trang trí thiên văn (tác phẩm gốc, sinh bằng client/scripts/gen-cosmo-decorations.mjs,
 * file đã nằm trên S3: decorations/categories/<slug>/overlays/*.svg) vào cửa hàng Gem.
 * Chỉ THÊM / cập nhật đúng 2 danh mục và 10 vật phẩm của bộ này — không đụng vật phẩm khác.
 *
 *   node scripts/seed-cosmo-decorations.js           # xem trước
 *   node scripts/seed-cosmo-decorations.js --apply   # ghi vào DB
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');
const BASE = 'https://astro-edu-media.s3.ap-southeast-1.amazonaws.com';

const SETS = [
  {
    slug: 'he-mat-troi',
    nameVi: 'Hệ Mặt Trời',
    subtitleVi: 'Vành đai, quỹ đạo và những vị khách của Mặt Trời',
    sortOrder: -20,
    items: [
      ['vanh_dai_sao_tho', 'Vành đai Sao Thổ', 0],
      ['quy_dao_hanh_tinh', 'Quỹ đạo hành tinh', 0],
      ['sao_choi', 'Sao chổi', 30],
      ['nhat_hoa', 'Vầng nhật hoa', 50],
      ['lo_den', 'Đĩa bồi tụ lỗ đen', 80],
    ],
  },
  {
    slug: 'bau-troi-dem',
    nameVi: 'Bầu trời đêm',
    subtitleVi: 'Chòm sao, sao băng và cực quang',
    sortOrder: -10,
    items: [
      ['vong_chom_sao', 'Vòng chòm sao', 0],
      ['pha_mat_trang', 'Các pha Mặt Trăng', 0],
      ['mua_sao_bang', 'Mưa sao băng', 30],
      ['cuc_quang', 'Cực quang', 50],
      ['tinh_van', 'Tinh vân', 80],
    ],
  },
];

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('Thiếu MONGODB_URI trong services/api/.env');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const catMod = require('../features/rewards/models/DecorationCategory');
    const itemMod = require('../features/rewards/models/ShopItem');
    const Category = catMod.default || catMod.DecorationCategory || catMod;
    const ShopItem = itemMod.default || itemMod.ShopItem || itemMod;

    for (const set of SETS) {
      const catExists = await Category.exists({ slug: set.slug });
      console.log(`${catExists ? 'Cập nhật' : 'Thêm'} danh mục ${set.slug} — ${set.nameVi}`);
      if (APPLY) {
        await Category.updateOne(
          { slug: set.slug },
          { $set: { nameVi: set.nameVi, subtitleVi: set.subtitleVi, sortOrder: set.sortOrder, visible: true } },
          { upsert: true },
        );
      }
      for (let i = 0; i < set.items.length; i++) {
        const [file, nameVi, price] = set.items[i];
        const skuId = `deco_${set.slug}_${file}`;
        const storageKey = `decorations/categories/${set.slug}/overlays/${file}.svg`;
        const url = `${BASE}/${storageKey}`;
        const exists = await ShopItem.exists({ skuId });
        console.log(`  ${exists ? 'cập nhật' : 'thêm'} ${skuId} — ${nameVi} — ${price} gem`);
        if (APPLY) {
          await ShopItem.updateOne(
            { skuId },
            {
              $set: {
                nameVi,
                descriptionVi: 'Khung động — thiết kế riêng của Cosmo Learn.',
                category: 'avatar_decoration',
                basePriceGem: price,
                visible: true,
                metadata: {
                  overlayUrl: url,
                  previewUrl: url,
                  decorationCategorySlug: set.slug,
                  sortOrder: i,
                  storageKey,
                  cdn: true,
                  sourceFilename: `${file}.svg`,
                  original: true,
                },
              },
            },
            { upsert: true },
          );
        }
      }
    }
    console.log(APPLY ? '\nĐã ghi.' : '\nChưa ghi gì. Chạy lại với --apply để ghi vào DB.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
