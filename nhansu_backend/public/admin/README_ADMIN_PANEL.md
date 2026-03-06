# Admin Panel - Hệ thống Quản lý Nhân Sự

## 🎉 Tổng quan
Admin Panel đã được tích hợp hoàn chỉnh sử dụng template **StartBootstrap SB Admin 2** với đầy đủ các tính năng quản lý nhân sự.

## 🌐 Truy cập Admin Panel
- **URL**: http://localhost:3000/admin
- **Trang đăng nhập**: http://localhost:3000/admin/login.html

## 🔐 Đăng nhập Admin
Để đăng nhập, bạn cần có tài khoản admin trong database. Nếu chưa có, chạy SQL sau:

```sql
-- Tạo bảng admins nếu chưa có
CREATE TABLE IF NOT EXISTS admins (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Thêm admin mẫu (password: admin123)
INSERT INTO admins (email, password) 
VALUES ('admin@example.com', '$2b$10$vI8aWBnW3fID.ZQ4/zo1G.q1lRps.9cGLcZEiGDMVr5yUJ1sgtzem');
```

**Tài khoản mẫu:**
- Email: `admin@example.com`
- Password: `admin123`

## 📋 Các tính năng đã tích hợp

### 1. **Dashboard** (`/admin/index.html`)
- Thống kê tổng quan:
  - Tổng số nhân viên
  - Nhân viên chờ duyệt
  - Số lượng phòng ban
  - Chấm công hôm nay
- Các nút thao tác nhanh đến từng module

### 2. **Quản lý Nhân viên** (`/admin/employees.html`)
- Xem danh sách tất cả nhân viên
- Hiển thị thông tin: ID, Họ tên, Email, SĐT, Phòng ban, Chức vụ, Trạng thái
- **Duyệt nhân viên** chờ phê duyệt (gửi email tự động khi duyệt)
- Lọc và tìm kiếm với DataTables
- **API endpoint**: `GET /api/admin/employees`, `PUT /api/admin/employees/:id/approve`

### 3. **Quản lý Phòng ban** (`/admin/departments.html`)
- CRUD đầy đủ (Thêm, Sửa, Xóa)
- Hiển thị danh sách phòng ban với mô tả
- Modal form cho thêm/sửa
- **API endpoints**: 
  - `GET /api/department` - Lấy danh sách
  - `POST /api/department` - Thêm mới
  - `PUT /api/department/:id` - Cập nhật
  - `DELETE /api/department/:id` - Xóa

### 4. **Quản lý Chấm công** (`/admin/attendance.html`)
- Hiển thị QR Code hiện tại (Check-In và Check-Out)
- **Tạo QR Code thủ công** (cho trường hợp cần tạo ngay lập tức)
- Xem lịch sử chấm công của tất cả nhân viên
- Hiển thị: Giờ vào, Giờ ra, Tổng giờ làm việc, Ghi chú
- Auto-refresh QR codes mỗi 30 giây
- **API endpoints**:
  - `GET /api/attendance/qr/current?type=IN/OUT` - Lấy QR hiện tại
  - `POST /api/attendance/session` - Tạo QR thủ công
  - `GET /api/attendance/all` - Lịch sử chấm công

### 5. **Quản lý Lương** (`/admin/payroll.html`)
- Lọc bảng lương theo tháng/năm
- Hiển thị chi tiết:
  - Ngày đi trễ, Ngày làm thêm giờ
  - Lương cơ bản, Phạt, Thưởng OT
  - Tổng lương (tính toán tự động)
- Format tiền tệ VNĐ chuẩn
- **API endpoints**:
  - `GET /api/payroll?month=X&year=Y` - Lấy bảng lương theo tháng
  - `POST /api/payroll/calculate/:employee_id?month=X&year=Y` - Tính lương cho nhân viên

## 🎨 Giao diện & Tính năng UX

### Sidebar Navigation
- Logo và branding tùy chỉnh (icon users-cog)
- Menu điều hướng rõ ràng với icons FontAwesome
- Highlight trang hiện tại
- Toggle sidebar responsive

### Topbar
- Hiển thị tên admin đã đăng nhập
- Nút đăng xuất (xóa token và redirect về login)

### Authentication
- JWT token được lưu trong `localStorage`
- Tự động redirect về login nếu chưa đăng nhập
- Xử lý 401/403 responses (tự động logout)
- Auth middleware kiểm tra trên mọi trang (trừ login)

### DataTables
- Phân trang, tìm kiếm, sắp xếp
- Ngôn ngữ tiếng Việt
- Responsive design

### Forms & Modals
- Bootstrap modals cho thêm/sửa
- Form validation
- Alert messages sau khi thực hiện action

## 📁 Cấu trúc Files Admin

```
public/admin/
├── index.html              # Dashboard (trang chủ)
├── login.html              # Trang đăng nhập
├── employees.html          # Quản lý nhân viên
├── departments.html        # Quản lý phòng ban
├── attendance.html         # Quản lý chấm công
├── payroll.html            # Quản lý lương
├── css/                    # Styles (SB Admin 2)
├── js/
│   ├── auth.js            # Authentication logic
│   ├── login.js           # Login handler
│   ├── dashboard.js       # Dashboard stats
│   ├── employees.js       # Employees page logic
│   ├── departments.js     # Departments CRUD
│   ├── attendance.js      # Attendance management
│   ├── payroll.js         # Payroll display
│   └── sb-admin-2.min.js  # Template scripts
└── vendor/                # jQuery, Bootstrap, FontAwesome, DataTables
```

## 🔧 Backend Routes đã cấu hình

```javascript
// Static files
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/admin', express.static(path.join(__dirname, '../public/admin')));

// API routes
app.use('/api/admin', adminRoutes);           // Admin login, employees
app.use('/api/employee', employeeRoutes);     // Employee self-service
app.use('/api/department', departmentRoutes); // Department CRUD
app.use('/api/attendance', attendanceRoutes); // Attendance & QR
app.use('/api/payroll', payrollRoutes);       // Payroll calculation
```

## 🚀 Hướng dẫn sử dụng

### Bước 1: Đảm bảo database đang chạy
Kiểm tra `.env` có đúng `DATABASE_URL` và database đã được migrate.

### Bước 2: Khởi động server
```bash
cd e:\DOANCHUYENNGANH\nhansu_backend
npm start
```

### Bước 3: Truy cập Admin Panel
1. Mở trình duyệt: http://localhost:3000/admin/login.html
2. Đăng nhập với tài khoản admin
3. Sau khi đăng nhập thành công, redirect tới Dashboard

### Bước 4: Sử dụng các chức năng
- **Dashboard**: Xem thống kê tổng quan
- **Nhân viên**: Duyệt nhân viên mới đăng ký
- **Phòng ban**: Thêm/sửa/xóa phòng ban
- **Chấm công**: Tạo QR code, xem lịch sử
- **Lương**: Xem bảng lương theo tháng

## 🔒 Bảo mật

- Tất cả API calls đều gửi JWT token trong header `Authorization: Bearer <token>`
- Backend có middleware `authMiddleware.js` để verify token
- Token được lưu trong `localStorage` (client-side)
- Tự động logout khi token hết hạn hoặc invalid

## 🎯 Các API cần có middleware bảo mật

Đảm bảo các routes sau đã áp dụng `authMiddleware`:

```javascript
// adminRoutes.js
const { verifyAdmin } = require('../middlewares/authMiddleware');

router.get('/employees', verifyAdmin, adminCtrl.getEmployees);
router.put('/employees/:id/approve', verifyAdmin, adminCtrl.approveEmployee);
```

## 📝 Ghi chú kỹ thuật

1. **Template**: StartBootstrap SB Admin 2 (Bootstrap 4)
2. **JavaScript**: Vanilla JS + jQuery
3. **DataTables**: Cho bảng dữ liệu
4. **FontAwesome**: Icons
5. **Chart.js**: Có sẵn trong template (có thể mở rộng cho biểu đồ)

## 🔄 Tự động refresh

- Dashboard stats: refresh mỗi 30 giây
- QR codes trong trang Chấm công: refresh mỗi 30 giây

## 🐛 Troubleshooting

### Không đăng nhập được
- Kiểm tra database có bảng `admins` và tài khoản admin chưa
- Kiểm tra `JWT_SECRET` trong `.env`
- Xem console browser để debug lỗi API

### DataTable không load
- Kiểm tra API endpoint trả về đúng format (array)
- Xem console browser có lỗi JavaScript không

### Không tạo được QR code
- Kiểm tra route `/api/attendance/session` đã được define chưa
- Xem log server có lỗi không

## ✅ Hoàn thành

Tất cả các tính năng admin đã được tích hợp đầy đủ vào template StartBootstrap SB Admin 2. Bạn có thể:
- ✅ Đăng nhập admin
- ✅ Xem dashboard với thống kê
- ✅ Quản lý nhân viên (xem, duyệt)
- ✅ CRUD phòng ban
- ✅ Quản lý chấm công & QR code
- ✅ Xem bảng lương theo tháng

---

**Phát triển bởi**: Hệ thống Quản lý Nhân Sự  
**Template**: StartBootstrap SB Admin 2  
**Ngày hoàn thành**: 05/11/2025
