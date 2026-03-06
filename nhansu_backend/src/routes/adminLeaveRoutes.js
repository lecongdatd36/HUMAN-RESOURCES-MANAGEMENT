const express = require('express');
const router = express.Router();
const leaveCtrl = require('../controllers/leaveController');
const { verifyToken, verifyAdmin } = require('../middlewares/authMiddleware');

/**
 * 📋 ROUTES CHO QUẢN LÝ NGHỈ PHÉP (ADMIN)
 * Base URL: /api/admin/leave-requests
 */

// 🟢 Xem tất cả đơn nghỉ phép
router.get(
  '/',
  verifyToken,
  verifyAdmin,
  leaveCtrl.getAllLeaveRequests
);

// 🟢 Duyệt/Từ chối đơn nghỉ phép
router.put(
  '/:id/approve',
  verifyToken,
  verifyAdmin,
  leaveCtrl.approveLeaveRequest
);

// 🟢 Thống kê đơn nghỉ phép
router.get(
  '/stats/summary',
  verifyToken,
  verifyAdmin,
  leaveCtrl.getLeaveRequestStats
);

// 🟢 Xem chi tiết đơn nghỉ phép
router.get(
  '/:id',
  verifyToken,
  verifyAdmin,
  leaveCtrl.getLeaveRequestDetail
);

module.exports = router;

