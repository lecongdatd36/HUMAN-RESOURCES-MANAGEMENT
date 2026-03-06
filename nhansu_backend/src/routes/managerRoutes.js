const express = require('express');
const router = express.Router();
const managerCtrl = require('../controllers/managerController');
const { verifyToken, verifyManager } = require('../middlewares/authMiddleware');

/**
 * 🆕 ROUTES CHO TRƯỞNG PHÒNG
 * Base URL: /api/manager
 * Tất cả routes yêu cầu token + role MANAGER
 */

// 👤 Profile trưởng phòng
router.get('/profile', verifyToken, verifyManager, managerCtrl.getManagerProfile);

// 📋 Quản lý nhân viên trong phòng
router.get('/employees', verifyToken, verifyManager, managerCtrl.getMyDepartmentEmployees);
router.get('/employees/:id', verifyToken, verifyManager, managerCtrl.getEmployeeDetail);

// ⏰ Chấm công nhân viên
router.get('/attendance/:employeeId', verifyToken, verifyManager, managerCtrl.getEmployeeAttendance);

// 📈 Báo cáo phòng ban
router.get('/department/summary', verifyToken, verifyManager, managerCtrl.getDepartmentSummary);

// 📢 Thông báo phòng ban
router.post('/notifications', verifyToken, verifyManager, managerCtrl.createDepartmentNotification);
router.get('/notifications', verifyToken, verifyManager, managerCtrl.getDepartmentNotifications);

module.exports = router;
