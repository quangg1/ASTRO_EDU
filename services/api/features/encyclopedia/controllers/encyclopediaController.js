const { asyncController, ok } = require('../../../shared/http');
const encyclopedia = require('../services/encyclopediaService');

module.exports = asyncController({
  async list(_req, res) {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return ok(res, { data: await encyclopedia.list() });
  },

  async get(req, res) {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return ok(res, { data: await encyclopedia.get(req.params.id) });
  },

  async save(req, res) {
    const article = await encyclopedia.saveFromStudio(req.params.id, req.body, {
      userId: req.user?.id || req.user?._id,
    });
    return ok(res, { data: article });
  },
});
