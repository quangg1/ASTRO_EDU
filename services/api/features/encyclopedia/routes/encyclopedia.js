const express = require('express');
const { authMiddleware, requireRole } = require('../../../shared/jwtAuth');
const encyclopedia = require('../controllers/encyclopediaController');

const router = express.Router();

/** Public: danh sách bài (tóm tắt + số liệu, đủ cho trang mục lục và công cụ so sánh). */
router.get('/', encyclopedia.list);

/** Public: một bài đầy đủ. `/planet-saturn` */
router.get('/:id', encyclopedia.get);

/** Studio: ghi đè nội dung bài (kiểm bằng schema trong @galaxies/contracts). */
router.put('/:id', authMiddleware, requireRole('teacher', 'admin'), encyclopedia.save);

module.exports = router;
