const mongoose = require('mongoose');
const { EDGE_TYPES, EDGE_SOURCES } = require('@galaxies/contracts');

/**
 * Cạnh do người (Studio) hoặc máy (ai-suggested) thêm, ngoài các cạnh projector tự suy ra
 * từ dữ liệu sẵn có. URN: xem packages/contracts/src/urn.ts.
 */
const knowledgeEdgeSchema = new mongoose.Schema(
  {
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    type: { type: String, enum: [...EDGE_TYPES], required: true },
    source: { type: String, enum: [...EDGE_SOURCES], default: 'cms' },
    weight: { type: Number, min: 0, max: 1, default: 1 },
    /** ai-suggested chỉ hiện cho học viên khi đã duyệt. */
    reviewed: { type: Boolean, default: true },
    createdBy: { type: String, default: null },
  },
  { timestamps: true },
);

knowledgeEdgeSchema.index({ from: 1, to: 1, type: 1 }, { unique: true });

module.exports = mongoose.models.KnowledgeEdge || mongoose.model('KnowledgeEdge', knowledgeEdgeSchema);
