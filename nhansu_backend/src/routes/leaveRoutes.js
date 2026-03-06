const express = require('express');
const router = express.Router();
const leaveCtrl = require('../controllers/leaveController');
const { verifyToken, verifyAnyRole } = require('../middlewares/authMiddleware');

/**
 * 📋 ROUTES CHO QUẢN LÝ NGHỈ PHÉP (EMPLOYEE)
 * Base URL: /api/employee/leave-requests
 */

// 🟢 Tạo đơn nghỉ phép
router.post(
  '/',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER'),
  leaveCtrl.createLeaveRequest
);

// 🟢 Xem đơn nghỉ phép của mình
router.get(
  '/my',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER'),
  leaveCtrl.getMyLeaveRequests
);

// 🟢 Hủy đơn nghỉ phép của mình
router.put(
  '/:id/cancel',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER'),
  leaveCtrl.cancelLeaveRequest
);

// 🟢 Xem chi tiết đơn nghỉ phép
router.get(
  '/:id',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'),
  leaveCtrl.getLeaveRequestDetail
);

module.exports = router;

