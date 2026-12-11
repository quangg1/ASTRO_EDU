const express = require('express');
const { authMiddleware, requireRole } = require('../../../shared/jwtAuth');
const anchors = require('../controllers/anchorController');

const router = express.Router();

/** Public: danh sách điểm neo (tóm tắt). `?body=planet-mars` để lọc theo thiên thể. */
router.get('/', anchors.list);

/** Public: một điểm neo đầy đủ (ảnh, đoạn văn, câu kiểm tra). `/planet-mars/jezero` */
router.get('/:bodyId/:anchorId', anchors.get);

/** Studio: ghi đè nội dung (kiểm bằng SurfaceAnchorSchema). */
router.put('/:bodyId/:anchorId', authMiddleware, requireRole('teacher', 'admin'), anchors.save);

module.exports = router;
