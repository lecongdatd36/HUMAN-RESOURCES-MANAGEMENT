const express = require('express');
const router = express.Router();
const multer = require('multer');
const notificationController = require('../controllers/notificationController');
const { verifyToken, verifyAdmin } = require('../middlewares/authMiddleware');

const upload = multer({ storage: multer.memoryStorage() });

/**
 * ADMIN NOTIFICATION ROUTES
 * Tất cả routes yêu cầu: verifyToken + verifyAdmin
 */

// 📢 Tạo thông báo toàn công ty
router.post('/notifications', verifyToken, verifyAdmin, upload.single('image'), notificationController.createCompanyNotification);

// 📋 Xem tất cả thông báo
router.get('/notifications', verifyToken, verifyAdmin, notificationController.getAllNotifications);

// 🖼️ Lấy hình ảnh thông báo
router.get('/notifications/:id/image', notificationController.getNotificationImage);

// ✏️ Sửa thông báo
router.put('/notifications/:id', verifyToken, verifyAdmin, upload.single('image'), notificationController.updateNotification);

// 🗑️ Xóa thông báo
router.delete('/notifications/:id', verifyToken, verifyAdmin, notificationController.deleteNotification);

module.exports = router;
