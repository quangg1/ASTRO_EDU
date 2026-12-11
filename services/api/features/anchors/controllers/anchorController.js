const { asyncController, ok } = require('../../../shared/http');
const anchors = require('../services/anchorService');

module.exports = asyncController({
  async list(req, res) {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return ok(res, { data: await anchors.list({ body: req.query.body }) });
  },

  async get(req, res) {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return ok(res, { data: await anchors.get(req.params.bodyId, req.params.anchorId) });
  },

  async save(req, res) {
    const anchor = await anchors.saveFromStudio(req.params.bodyId, req.params.anchorId, req.body, {
      userId: req.user?.id || req.user?._id,
    });
    return ok(res, { data: anchor });
  },
});
