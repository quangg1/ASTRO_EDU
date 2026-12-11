const { BaseRepository } = require('../../../shared/db/BaseRepository');
const SurfaceAnchor = require('../models/SurfaceAnchor');

const SORT = { bodyId: 1, order: 1, anchorId: 1 };

class SurfaceAnchorRepository extends BaseRepository {
  constructor() {
    super(SurfaceAnchor);
  }

  listPublished(filter = {}) {
    return this.findMany({ ...filter, published: true }, { sort: SORT, limit: 2000 });
  }

  findPublished(bodyId, anchorId) {
    return this.findOne({ bodyId, anchorId, published: true });
  }

  findAny(bodyId, anchorId) {
    return this.findOne({ bodyId, anchorId });
  }

  countForBody(bodyId) {
    return this.count({ bodyId });
  }

  listSeedState() {
    return this.findMany({}, { projection: 'bodyId anchorId origin seedHash revision' });
  }

  upsertAnchor(bodyId, anchorId, set) {
    return this.upsert({ bodyId, anchorId }, { $set: set });
  }
}

module.exports = { surfaceAnchorRepository: new SurfaceAnchorRepository() };
