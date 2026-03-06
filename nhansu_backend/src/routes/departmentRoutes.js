const express = require('express');
const router = express.Router();
const departmentCtrl = require('../controllers/departmentController');

// 🟢 Lấy danh sách
router.get('/', departmentCtrl.getDepartments);

// 🟢 Thêm phòng ban
router.post('/', departmentCtrl.createDepartment);

// 🟢 Sửa phòng ban
router.put('/:id', departmentCtrl.updateDepartment);

// 🟢 Xóa phòng ban
router.delete('/:id', departmentCtrl.deleteDepartment);

// 🟢 Chỉ định trưởng phòng
router.put('/:id/assign-manager', departmentCtrl.assignManager);

// 🟢 Lấy danh sách nhân viên đã duyệt (để dropdown chọn manager)
router.get('/approved-employees', departmentCtrl.getApprovedEmployees);

module.exports = router;
