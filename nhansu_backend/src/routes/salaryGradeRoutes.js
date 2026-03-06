const express = require('express');
const router = express.Router();
const salaryGradeController = require('../controllers/salaryGradeController');
const { verifyToken, verifyAdmin } = require('../middlewares/authMiddleware');

// 📋 Lấy tất cả bậc lương
router.get('/salary-grades', verifyToken, verifyAdmin, salaryGradeController.getAllGrades);

// 📋 Lấy bậc lương theo ID
router.get('/salary-grades/:id', verifyToken, verifyAdmin, salaryGradeController.getGradeById);

// ➕ Tạo bậc lương mới
router.post('/salary-grades', verifyToken, verifyAdmin, salaryGradeController.createGrade);

// ✏️ Cập nhật bậc lương
router.put('/salary-grades/:id', verifyToken, verifyAdmin, salaryGradeController.updateGrade);

// 🗑️ Xóa bậc lương
router.delete('/salary-grades/:id', verifyToken, verifyAdmin, salaryGradeController.deleteGrade);

// 👥 Gán bậc lương cho nhân viên
router.post('/salary-grades/assign', verifyToken, verifyAdmin, salaryGradeController.assignGradeToEmployee);

// 📊 Lấy nhân viên theo bậc
router.get('/salary-grades/:gradeId/employees', verifyToken, verifyAdmin, salaryGradeController.getEmployeesByGrade);

// 📊 Thống kê bậc lương
router.get('/salary-grades/statistics/summary', verifyToken, verifyAdmin, salaryGradeController.getGradeStatistics);

module.exports = router;
