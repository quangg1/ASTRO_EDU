const { asyncController, ok, created } = require('../../../shared/http');
const graphService = require('../services/graphService');

module.exports = asyncController({
  async neighbors(req, res) {
    const { urn, kinds, types, limit } = req.query;
    // Đồ thị đổi chậm (cache 5 phút phía server) — cho CDN/trình duyệt giữ ngắn.
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return ok(res, { data: await graphService.neighbors({ urn, kinds, types, limit }) });
  },

  async search(req, res) {
    const { q, kinds, limit } = req.query;
    res.set('Cache-Control', 'public, max-age=60');
    return ok(res, { data: await graphService.search({ q, kinds, limit }) });
  },

  async stats(_req, res) {
    return ok(res, { data: await graphService.stats() });
  },

  async snapshot(_req, res) {
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    return ok(res, { data: await graphService.snapshot() });
  },

  async edgesTouching(req, res) {
    return ok(res, { data: await graphService.listEdgesTouching(req.query.urn) });
  },

  async addEdge(req, res) {
    const edge = await graphService.addEdge(req.body, { userId: req.user?.id || req.user?._id });
    return created(res, { data: edge });
  },

  async removeEdge(req, res) {
    return ok(res, { data: await graphService.removeEdge(req.body) });
  },
});
