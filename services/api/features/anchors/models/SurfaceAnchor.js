const mongoose = require('mongoose');

/**
 * Điểm neo trên bề mặt một thiên thể (`anchor:<bodyId>/<anchorId>`). Nội dung kiểm bằng zod
 * (`SurfaceAnchorSchema` trong @galaxies/contracts) trước khi ghi.
 *
 * origin: 'seed' = nạp từ data/anchors/*.json; 'cms' = đã sửa trong Studio, seed không ghi đè.
 */
const surfaceAnchorSchema = new mongoose.Schema(
  {
    bodyId: { type: String, required: true, index: true },
    anchorId: { type: String, required: true },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    kind: { type: String, required: true },
    titleVi: { type: String, required: true },
    titleEn: { type: String, required: true },
    blurbVi: { type: String, required: true },
    paragraphs: { type: [String], default: [] },
    stats: { type: [mongoose.Schema.Types.Mixed], default: [] },
    conceptIds: { type: [String], default: [] },
    article: { type: mongoose.Schema.Types.Mixed, default: null },
    missionEntityIds: { type: [String], default: [] },
    media: { type: [mongoose.Schema.Types.Mixed], default: [] },
    checks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    viewDistance: { type: Number, default: 1.8 },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true, index: true },
    origin: { type: String, enum: ['seed', 'cms'], default: 'seed' },
    seedHash: { type: String, default: null },
    revision: { type: Number, default: 1 },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true, minimize: false },
);

surfaceAnchorSchema.index({ bodyId: 1, anchorId: 1 }, { unique: true });

module.exports = mongoose.models.SurfaceAnchor || mongoose.model('SurfaceAnchor', surfaceAnchorSchema);
