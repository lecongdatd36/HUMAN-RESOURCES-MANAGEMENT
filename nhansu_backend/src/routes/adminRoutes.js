const express = require('express');
const router = express.Router();
const adminCtrl = require('../controllers/adminController');

console.log('🔧 Loading adminRoutes.js...');
console.log('  adminCtrl.updateEmployee:', typeof adminCtrl.updateEmployee);

// 🟢 Đăng nhập admin
router.post('/login', adminCtrl.login);

// 🟢 Danh sách nhân viên
router.get('/employees', adminCtrl.getEmployees);

// 🟢 Duyệt nhân viên (phải đứng TRƯỚC route /:id)
router.put('/employees/:id/approve', adminCtrl.approveEmployee);

// 🟢 Cập nhật thông tin nhân viên (phòng ban, vai trò)
router.put('/employees/:id', adminCtrl.updateEmployee);

// 🟢 Lấy danh sách bậc lương
router.get('/salary-grades', adminCtrl.getSalaryGrades);

// 🟢 Gán bậc lương cho nhân viên
router.post('/salary-grades/assign', adminCtrl.assignSalaryGrade);

// 🟢 Xoá nhân viên
router.delete('/employees/:id', adminCtrl.deleteEmployee);

console.log('✅ Admin routes registered: 7 routes');

module.exports = router;
