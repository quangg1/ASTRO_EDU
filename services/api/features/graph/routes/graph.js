const express = require('express');
const { authMiddleware, requireRole } = require('../../../shared/jwtAuth');
const graph = require('../controllers/graphController');

const router = express.Router();

/** Public: node + hàng xóm nhóm theo loại (bài học, khái niệm, thiên thể…). `?urn=entity:planet-saturn` */
router.get('/neighbors', graph.neighbors);

/** Public: tìm kiếm hợp nhất trên mọi node. `?q=sao tho&kinds=entity,concept` */
router.get('/search', graph.search);

/** Public: toàn bộ đồ thị (snapshot) — client dùng làm bản offline / prefetch. */
router.get('/snapshot', graph.snapshot);

/** Studio: độ phủ + cạnh lưu tay. */
router.get('/stats', authMiddleware, requireRole('teacher', 'admin'), graph.stats);
router.get('/edges', authMiddleware, requireRole('teacher', 'admin'), graph.edgesTouching);
router.post('/edges', authMiddleware, requireRole('teacher', 'admin'), graph.addEdge);
router.delete('/edges', authMiddleware, requireRole('teacher', 'admin'), graph.removeEdge);

module.exports = router;
