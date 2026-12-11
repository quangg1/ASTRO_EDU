const { BaseRepository } = require('../../../shared/db/BaseRepository');
const KnowledgeEdge = require('../models/KnowledgeEdge');

class KnowledgeEdgeRepository extends BaseRepository {
  constructor() {
    super(KnowledgeEdge);
  }

  listAll() {
    return this.findMany({}, { sort: { createdAt: 1 }, limit: 20000 });
  }

  listTouching(urn) {
    return this.findMany({ $or: [{ from: urn }, { to: urn }] }, { sort: { createdAt: -1 }, limit: 500 });
  }

  upsertEdge({ from, to, type, source, weight, reviewed, createdBy }) {
    return this.upsert(
      { from, to, type },
      { $set: { source, weight, reviewed, createdBy } },
    );
  }

  removeEdge({ from, to, type }) {
    return this.deleteMany({ from, to, type });
  }
}

module.exports = { knowledgeEdgeRepository: new KnowledgeEdgeRepository() };
