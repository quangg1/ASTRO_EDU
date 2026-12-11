const { BaseRepository } = require('../../../shared/db/BaseRepository');
const EncyclopediaArticle = require('../models/EncyclopediaArticle');

const SUMMARY_FIELDS = 'id titleVi titleEn kickerVi leadVi facts reviewedAt';

class EncyclopediaArticleRepository extends BaseRepository {
  constructor() {
    super(EncyclopediaArticle);
  }

  listPublishedSummaries() {
    return this.findMany({ published: true }, { projection: SUMMARY_FIELDS });
  }

  /** Đủ để dựng cạnh đồ thị: tiêu đề + concept trong mục/câu hỏi. */
  listPublishedForGraph() {
    return this.findMany({ published: true }, { projection: 'id titleVi kickerVi sections checks' });
  }

  findPublished(id) {
    return this.findOne({ id, published: true });
  }

  findAnyById(id) {
    return this.findOne({ id });
  }

  listSeedState() {
    return this.findMany({}, { projection: 'id origin seedHash revision' });
  }

  upsertById(id, set, { incRevision = true } = {}) {
    const update = { $set: set };
    if (incRevision) update.$inc = { revision: 1 };
    return this.upsert({ id }, update);
  }
}

module.exports = { encyclopediaArticleRepository: new EncyclopediaArticleRepository() };
