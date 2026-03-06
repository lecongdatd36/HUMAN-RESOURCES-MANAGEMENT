const express = require('express');
const router = express.Router();
const multer = require('multer');
const notificationController = require('../controllers/notificationController');
const { verifyToken, verifyManager } = require('../middlewares/authMiddleware');

const upload = multer({ storage: multer.memoryStorage() });

/**
 * MANAGER NOTIFICATION ROUTES
 * Tất cả routes yêu cầu: verifyToken + verifyManager
 */

// 📢 Tạo thông báo phòng ban
router.post('/notifications', verifyToken, verifyManager, upload.single('image'), notificationController.createDepartmentNotification);

// 📋 Xem thông báo phòng ban (Tổng + Phòng ban của mình)
router.get('/notifications', verifyToken, verifyManager, notificationController.getDepartmentNotifications);

// 🖼️ Lấy hình ảnh thông báo
router.get('/notifications/:id/image', notificationController.getNotificationImage);

// ✏️ Sửa thông báo
router.put('/notifications/:id', verifyToken, verifyManager, upload.single('image'), notificationController.updateNotification);

// 🗑️ Xóa thông báo
router.delete('/notifications/:id', verifyToken, verifyManager, notificationController.deleteNotification);

module.exports = router;
