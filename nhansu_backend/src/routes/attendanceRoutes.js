const express = require('express');
const router = express.Router();

const attendanceCtrl = require('../controllers/attendanceController');
const { verifyToken, verifyRole, verifyAnyRole, verifyAdmin } = require('../middlewares/authMiddleware');

// ==========================================
// 👷 NHÂN VIÊN
// ==========================================

// 🟢 Nhân viên quét mã QR để chấm công (cho cả EMPLOYEE và MANAGER)
router.post(
  '/scan/:code',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER'),
  attendanceCtrl.scanQR
);

// 🟢 Nhân viên xem lịch sử chấm công (cho cả EMPLOYEE và MANAGER)
router.get(
  '/my',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER'),
  attendanceCtrl.getMyAttendance
);

// ==========================================
// 🧑‍💼 ADMIN
// ==========================================

// 🟢 Admin tạo mã QR thủ công (CŨ)
router.post(
  '/session',
  verifyToken,
  verifyAdmin,
  attendanceCtrl.createSession
);

// 🆕 Admin tạo QR thủ công (MỚI - cho trường hợp đặc biệt)
router.post(
  '/manual-session',
  verifyToken,
  verifyAdmin,
  attendanceCtrl.createManualSession
);

// 🟢 Admin xem mã QR hiện tại (IN hoặc OUT)
router.get(
  '/current',
  verifyToken,
  verifyAdmin,
  attendanceCtrl.getCurrentQR
);

// 🟢 Admin xem toàn bộ bản ghi chấm công
router.get(
  '/all',
  verifyToken,
  verifyAdmin,
  attendanceCtrl.getAllAttendance
);

// 🔄 Admin: Tạo bản ghi vắng mặt cho nhân viên chưa có bản ghi
router.post(
  '/ensure-records',
  verifyToken,
  verifyAdmin,
  attendanceCtrl.ensureAttendanceRecords
);

module.exports = router;
