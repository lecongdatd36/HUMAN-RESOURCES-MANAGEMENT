# 📁 Cấu trúc Admin Panel - Đã tổ chức lại

## 🎯 Cấu trúc thư mục mới (Organized Structure)

```
public/admin/
├── index.html                    # 🏠 Dashboard (trang chủ)
├── login.html                    # 🔐 Trang đăng nhập
│
├── pages/                        # 📄 Các trang quản lý
│   ├── employees.html           # Quản lý nhân viên
│   ├── departments.html         # Quản lý phòng ban
│   ├── attendance.html          # Quản lý chấm công (với QR Code display)
│   └── payroll.html             # Quản lý lương
│
├── assets/                       # 🎨 Tài nguyên tùy chỉnh
│   └── js/                      # Custom JavaScript files
│       ├── auth.js              # Authentication logic
│       ├── login.js             # Login handler
│       ├── dashboard.js         # Dashboard stats
│       ├── employees.js         # Employees management
│       ├── departments.js       # Departments CRUD
│       ├── attendance.js        # Attendance & QR Code generation
│       └── payroll.js           # Payroll display
│
├── css/                          # 🎨 Styles
│   ├── sb-admin-2.min.css       # Template styles
│   └── sb-admin-2.css           # (unminified)
│
├── js/                           # 📦 Template scripts
│   ├── sb-admin-2.min.js        # Template JavaScript
│   └── demo/                    # Demo charts/tables
│
├── vendor/                       # 📚 Third-party libraries
│   ├── bootstrap/               # Bootstrap 4
│   ├── jquery/                  # jQuery
│   ├── fontawesome-free/        # FontAwesome icons
│   ├── datatables/              # DataTables plugin
│   ├── jquery-easing/           # jQuery Easing
│   └── chart.js/                # Chart.js
│
├── img/                          # 🖼️ Images
├── scss/                         # 💅 SCSS source files
├── update-paths.ps1             # 🔧 Script tự động cập nhật paths
└── README_STRUCTURE.md          # 📖 File này
```

## ✨ Cải tiến so với cấu trúc cũ

### 1. **Phân tách rõ ràng**
- **pages/**: Tất cả HTML pages quản lý ở một chỗ
- **assets/js/**: Custom JavaScript tách biệt khỏi vendor code
- **vendor/**: Third-party libraries không bị lẫn với code tự viết

### 2. **Dễ bảo trì**
- Tìm file nhanh hơn (phân loại theo chức năng)
- Dễ thêm trang mới (chỉ cần thêm vào pages/)
- Dễ debug (biết chính xác file custom JS nào đang chạy)

### 3. **Paths convention**
- **Từ root (index.html, login.html)**: Paths thẳng (`vendor/`, `css/`, `assets/js/`)
- **Từ pages/*.html**: Paths tương đối (`../vendor/`, `../css/`, `../assets/js/`)

## 🆕 Tính năng mới: Hiển thị QR Code

### Vấn đề trước đây
❌ QR Code chỉ là string text trong database
❌ Không thể scan được từ màn hình admin
❌ Phải dùng công cụ bên ngoài để tạo QR image

### Giải pháp mới
✅ Sử dụng **qrcode.js** library từ CDN
✅ QR Code được render thành **canvas image** có thể scan
✅ Nút **"Tải QR"** để download QR code dưới dạng PNG
✅ Hiển thị trực quan mã QR code + thời gian hết hạn

### Cách hoạt động

1. **Load QR từ API**:
   ```javascript
   GET /api/attendance/qr/current?type=IN
   GET /api/attendance/qr/current?type=OUT
   ```

2. **Generate QR Image**:
   ```javascript
   const scanUrl = `${window.location.origin}/api/attendance/scan/${qrCode}`;
   QRCode.toCanvas(canvas, scanUrl, { width: 250 });
   ```

3. **Display trong card**:
   - Canvas element hiển thị QR code
   - Text hiển thị mã code
   - Text hiển thị thời gian hết hạn
   - Button download QR dưới dạng PNG

### Sử dụng QR Code

**Cho Admin**:
1. Vào trang **Chấm công** (`/admin/pages/attendance.html`)
2. Xem QR Code Check-In và Check-Out
3. Click "Tải QR" để download và in ra giấy
4. Hoặc hiển thị trực tiếp trên màn hình để nhân viên scan

**Cho Nhân viên**:
1. Mở app di động
2. Scan QR Code từ màn hình admin hoặc giấy in
3. App gọi API `/api/attendance/scan/{code}`
4. Backend ghi nhận check-in/check-out

## 🔗 Navigation Flow

```
/admin/
  ├── index.html (Dashboard)
  │     ├──> pages/employees.html
  │     ├──> pages/departments.html
  │     ├──> pages/attendance.html  ⭐ QR Code Display
  │     └──> pages/payroll.html
  │
  └── login.html ──login success──> index.html
```

## 🚀 Quick Start

### 1. Truy cập Admin Panel
```
http://localhost:3000/admin/
```
Tự động redirect về dashboard hoặc login

### 2. Đăng nhập
```
http://localhost:3000/admin/login.html
```
- Email: `admin@gmail.com`
- Password: (password bạn đã set trong database)

### 3. Xem QR Code
```
http://localhost:3000/admin/pages/attendance.html
```
- QR Check-In hiển thị bên trái (màu xanh lá)
- QR Check-Out hiển thị bên phải (màu xanh dương)
- Auto-refresh mỗi 30 giây

## 🔧 Script hỗ trợ

### update-paths.ps1
Script PowerShell để tự động cập nhật paths sau khi di chuyển files.

**Chức năng**:
- Sửa tất cả paths trong HTML files
- Cập nhật href/src từ root -> relative paths
- Cập nhật navigation links

**Chạy script**:
```powershell
cd e:\DOANCHUYENNGANH\nhansu_backend\public\admin
.\update-paths.ps1
```

## 📝 Thêm trang mới

### Bước 1: Tạo HTML file trong pages/
```html
<!-- pages/new-page.html -->
<!DOCTYPE html>
<html lang="vi">
<head>
    <!-- CSS với ../ prefix -->
    <link href="../vendor/fontawesome-free/css/all.min.css" rel="stylesheet">
    <link href="../css/sb-admin-2.min.css" rel="stylesheet">
</head>
<body>
    <!-- Sidebar navigation -->
    <a class="nav-link" href="../index.html">Dashboard</a>
    <a class="nav-link" href="employees.html">Nhân viên</a>
    
    <!-- Scripts với ../ prefix -->
    <script src="../vendor/jquery/jquery.min.js"></script>
    <script src="../assets/js/auth.js"></script>
    <script src="../assets/js/new-page.js"></script>
</body>
</html>
```

### Bước 2: Tạo JavaScript file trong assets/js/
```javascript
// assets/js/new-page.js
$(document).ready(() => {
    // Your code here
});
```

### Bước 3: Thêm link trong sidebar
Cập nhật tất cả HTML files (index.html, pages/*.html) để thêm menu item mới.

## 📊 Dependencies

### Core Libraries (vendor/)
- **jQuery 3.x**: DOM manipulation
- **Bootstrap 4.x**: UI framework
- **FontAwesome 5.x**: Icons
- **DataTables**: Table với search/sort/pagination
- **Chart.js**: Biểu đồ (sẵn sàng nếu cần)

### External CDN
- **QRCode.js**: Generate QR codes (từ jsDelivr CDN)
  ```html
  <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
  ```

## 🎨 Customization

### Thay đổi màu sắc
Sửa trong `css/sb-admin-2.css` hoặc `scss/_variables.scss`:
```scss
$primary: #4e73df;    // Màu primary
$success: #1cc88a;    // Màu success (QR Check-In)
$info: #36b9cc;       // Màu info (QR Check-Out)
```

### Thay đổi logo
Sửa trong sidebar của mỗi HTML file:
```html
<div class="sidebar-brand-icon rotate-n-15">
    <i class="fas fa-users-cog"></i> <!-- Đổi icon này -->
</div>
<div class="sidebar-brand-text mx-3">
    Quản lý Nhân Sự <!-- Đổi text này -->
</div>
```

## 🐛 Troubleshooting

### QR Code không hiển thị
1. Kiểm tra console browser có lỗi không
2. Đảm bảo qrcode.js đã load (check Network tab)
3. Đảm bảo API `/api/attendance/qr/current` trả về data hợp lệ

### Paths bị lỗi sau khi move files
Chạy lại script:
```powershell
.\update-paths.ps1
```

### DataTable không load
Kiểm tra:
- jQuery đã load chưa
- datatables.min.js đã load chưa
- API endpoint trả về array không

## 📖 Tài liệu liên quan

- [README_ADMIN_PANEL.md](README_ADMIN_PANEL.md) - Hướng dẫn sử dụng đầy đủ
- [StartBootstrap SB Admin 2 Docs](https://startbootstrap.com/theme/sb-admin-2)
- [QRCode.js Documentation](https://davidshimjs.github.io/qrcodejs/)
- [DataTables Documentation](https://datatables.net/)

---

**Cập nhật**: 05/11/2025  
**Phiên bản**: 2.0 (Reorganized)
