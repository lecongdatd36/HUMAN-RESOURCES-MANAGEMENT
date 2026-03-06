const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./db/pool');

// ===============================
//  Import các routes
// ===============================
const employeeRoutes = require('./routes/employeeRoutes');
const adminRoutes = require('./routes/adminRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes'); //  mới thêm
const payrollRoutes = require('./routes/payrollRoutes');
const managerRoutes = require('./routes/managerRoutes'); //  Routes cho trưởng phòng
const adminNotificationRoutes = require('./routes/adminNotificationRoutes'); //  Thông báo Admin
const managerNotificationRoutes = require('./routes/managerNotificationRoutes'); //  Thông báo Manager
const employeeNotificationRoutes = require('./routes/employeeNotificationRoutes'); //  Thông báo Employee
const salaryGradeRoutes = require('./routes/salaryGradeRoutes'); //  Bậc lương
const leaveRoutes = require('./routes/leaveRoutes'); //  Nghỉ phép (Employee)
const adminLeaveRoutes = require('./routes/adminLeaveRoutes'); //  Nghỉ phép (Admin)
const managerLeaveRoutes = require('./routes/managerLeaveRoutes'); //  Nghỉ phép (Manager)
const chatRoutes = require('./routes/chatRoutes'); //  Chat nội bộ
const faqRoutes = require('./routes/faqRoutes'); //  FAQ nội bộ
const app = express();

// ===============================
//  Middleware cơ bản
// ===============================
app.use(cors());
app.use(express.json());

//  Static files - Serve trước API routes
app.use(express.static(path.join(__dirname, '../public')));
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/admin', express.static(path.join(__dirname, '../public/admin')));

// Redirect /admin/pages/login.html → /admin/login.html (vì login.html không nằm trong pages)
app.get('/admin/pages/login.html', (req, res) => {
    res.redirect('/admin/login.html');
});

// ===============================
//  Khai báo các API routes
// ===============================
app.use('/api/employee', employeeRoutes);      // Đăng ký / đăng nhập nhân viên
app.use('/api/admin', adminRoutes);            // Quản trị (duyệt, xem danh sách)
app.use('/api/department', departmentRoutes);  // CRUD phòng ban
app.use('/api/attendance', attendanceRoutes);  //  Quản lý chấm công (QR, checkin/out)
app.use('/api/payroll', payrollRoutes);
app.use('/api/manager', managerRoutes);        //  API cho trưởng phòng

//  Notification routes
app.use('/api/admin', adminNotificationRoutes);       // Admin tạo thông báo toàn công ty
app.use('/api/manager', managerNotificationRoutes);   // Manager tạo thông báo phòng ban
app.use('/api/employee', employeeNotificationRoutes); // Employee xem thông báo

//  Salary Grade routes (đổi từ /api/admin sang /api để frontend gọi đúng)
app.use('/api/salary-grades', salaryGradeRoutes);     // Admin quản lý bậc lương

//  Leave Request routes
app.use('/api/employee/leave-requests', leaveRoutes);     // Employee tạo/xem/hủy đơn nghỉ phép
app.use('/api/admin/leave-requests', adminLeaveRoutes);   // Admin xem/duyệt tất cả đơn nghỉ phép
app.use('/api/manager/leave-requests', managerLeaveRoutes); // Manager xem/duyệt đơn nghỉ phép phòng ban

//  Chat routes
app.use('/api/chat', chatRoutes);                         // Chat nội bộ

//  FAQ routes
app.use('/api/faq', faqRoutes);                           // FAQ nội bộ (search nhanh)

console.log(' Admin routes loaded:', adminRoutes.stack ? adminRoutes.stack.length + ' routes' : 'OK');

// ===============================
//  Export cho server.js sử dụng
// ===============================
module.exports = app;
