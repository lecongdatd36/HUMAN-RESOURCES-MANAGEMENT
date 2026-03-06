const express = require('express');
const router = express.Router();
const multer = require('multer');
const employeeCtrl = require('../controllers/employeeController');
const { verifyToken, verifyRole, verifyAnyRole } = require('../middlewares/authMiddleware');

const upload = multer({ storage: multer.memoryStorage() });

// Đăng ký / đăng nhập
router.post('/register', employeeCtrl.register);
router.post('/login', employeeCtrl.login);

// 🔹 Đổi mật khẩu (cho tất cả nhân viên)
router.put('/change-password', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER'), employeeCtrl.changePassword);

// Hồ sơ nhân viên (cho tất cả nhân viên)
router.get('/profile', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER'), employeeCtrl.getProfile);
router.put('/profile', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER'), employeeCtrl.updateProfile);

// 🟢 Nhân viên xem bảng lương của chính họ
router.get('/payroll/my', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER'), employeeCtrl.getMyPayroll);

// Ảnh đại diện (cho tất cả nhân viên)
router.get('/avatar/:id', employeeCtrl.getAvatar);
router.post('/avatar', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER'), upload.single('image'), employeeCtrl.uploadAvatar);

module.exports = router;
