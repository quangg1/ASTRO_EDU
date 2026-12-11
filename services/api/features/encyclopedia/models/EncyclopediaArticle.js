const mongoose = require('mongoose');

/**
 * Bài bách khoa (`article:<entityId>`). Nội dung kiểm bằng zod (`parseEncyclopediaArticle` trong
 * @galaxies/contracts) trước khi ghi, nên các khối lồng nhau lưu dạng Mixed.
 *
 * origin: 'seed' = nạp từ data/encyclopedia/*.json (script/khởi động có thể cập nhật lại);
 *         'cms'  = đã sửa trong Studio — seed không bao giờ ghi đè.
 */
const encyclopediaArticleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    titleVi: { type: String, required: true },
    titleEn: { type: String, required: true },
    kickerVi: { type: String, required: true },
    leadVi: { type: String, required: true },
    facts: { type: mongoose.Schema.Types.Mixed, required: true },
    sections: { type: mongoose.Schema.Types.Mixed, required: true },
    checks: { type: mongoose.Schema.Types.Mixed, required: true },
    timeline: { type: [mongoose.Schema.Types.Mixed], default: [] },
    sources: { type: [mongoose.Schema.Types.Mixed], default: [] },
    /** Ngày số liệu/nội dung được rà lại (contract: `updatedAt`). */
    reviewedAt: { type: String, required: true },
    published: { type: Boolean, default: true, index: true },
    origin: { type: String, enum: ['seed', 'cms'], default: 'seed' },
    /** Hash nội dung file seed lần nạp gần nhất — để biết file đã đổi. */
    seedHash: { type: String, default: null },
    revision: { type: Number, default: 1 },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, minimize: false },
);

module.exports =
  mongoose.models.EncyclopediaArticle || mongoose.model('EncyclopediaArticle', encyclopediaArticleSchema);
