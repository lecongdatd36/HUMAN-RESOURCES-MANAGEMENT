const express = require('express');
const router = express.Router();
const leaveCtrl = require('../controllers/leaveController');
const { verifyToken, verifyManager } = require('../middlewares/authMiddleware');

/**
 * 📋 ROUTES CHO QUẢN LÝ NGHỈ PHÉP (MANAGER)
 * Base URL: /api/manager/leave-requests
 */

// 🟢 Xem đơn nghỉ phép của nhân viên trong phòng
router.get(
  '/',
  verifyToken,
  verifyManager,
  leaveCtrl.getDepartmentLeaveRequests
);

// 🟢 Manager duyệt/từ chối đơn nghỉ phép
router.put(
  '/:id/approve',
  verifyToken,
  verifyManager,
  leaveCtrl.approveLeaveRequest
);

// 🟢 Thống kê đơn nghỉ phép phòng ban
router.get(
  '/stats/summary',
  verifyToken,
  verifyManager,
  leaveCtrl.getLeaveRequestStats
);

// 🟢 Xem chi tiết đơn nghỉ phép
router.get(
  '/:id',
  verifyToken,
  verifyManager,
  leaveCtrl.getLeaveRequestDetail
);

module.exports = router;

