const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyToken } = require('../middlewares/authMiddleware');

/**
 * EMPLOYEE NOTIFICATION ROUTES
 * Tất cả routes yêu cầu: verifyToken (chỉ cần là nhân viên)
 */

// 📋 Xem thông báo của mình (Tổng + Phòng ban)
router.get('/notifications', verifyToken, notificationController.getMyNotifications);

// 🖼️ Lấy hình ảnh thông báo
router.get('/notifications/:id/image', notificationController.getNotificationImage);

// ✅ Đánh dấu đã đọc
router.post('/notifications/:id/read', verifyToken, notificationController.markAsRead);

// 📊 Số thông báo chưa đọc
router.get('/notifications/unread-count', verifyToken, notificationController.getUnreadCount);

module.exports = router;
