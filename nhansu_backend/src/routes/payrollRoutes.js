const express = require('express');
const router = express.Router();
const payrollCtrl = require('../controllers/payrollController');
const { verifyToken, verifyRole } = require('../middlewares/authMiddleware');

// =======================================
// 🧮 ROUTES TÍNH LƯƠNG
// =======================================

// 🟢 Tính lương cho 1 nhân viên (theo tháng & năm)
router.post(
  '/calculate/:employee_id',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.calculateForEmployee
);

// 🟢 Xem danh sách bảng lương theo tháng (có thể filter theo status)
router.get(
  '/monthly',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.getMonthlyPayrolls
);

// 💰 Đánh dấu đã phát lương
router.post(
  '/:id/mark-paid',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.markAsPaid
);

// 📋 Xem chi tiết breakdown lương
router.get(
  '/:id/details',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.getPayrollDetails
);

// 🔄 Hủy trạng thái thanh toán
router.post(
  '/:id/cancel',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.cancelPayment
);

// 💵 Trả lương cho một nhân viên
router.post(
  '/:id/pay',
  verifyToken,
  verifyRole('ADMIN'),
  payrollCtrl.paySalary
);

// 💵 Trả lương hàng loạt (Đã tắt - chỉ trả từng người)
// router.post(
//   '/batch-pay',
//   verifyToken,
//   verifyRole('ADMIN'),
//   payrollCtrl.paySalaryBatch
// );

module.exports = router;
