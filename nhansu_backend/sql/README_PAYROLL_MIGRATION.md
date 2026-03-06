# HƯỚNG DẪN MIGRATION PAYROLL

## 📋 TÓM TẮT

Có 2 cách để thêm các cột mới vào bảng `payrolls`:

---

## 🎯 CÁCH 1: Script Tự Động (KHUYẾN NGHỊ)

**File:** `auto_add_payroll_columns.sql`

### Ưu điểm:
- ✅ Kiểm tra từng cột trước khi thêm
- ✅ Hiển thị kết quả chi tiết (cột nào đã thêm, cột nào đã tồn tại)
- ✅ Tự động cập nhật dữ liệu cũ
- ✅ Hiển thị tổng kết cuối cùng

### Cách dùng:
1. Mở **pgAdmin** hoặc **psql**
2. Kết nối đến database
3. Mở file `auto_add_payroll_columns.sql`
4. Chạy (F5 trong pgAdmin)
5. Xem kết quả trong tab **Messages** và **Data Output**

### Kết quả mẫu:
```
🔍 Bắt đầu kiểm tra và thêm các cột mới...
✅ Đã thêm cột: gross_salary
✅ Đã thêm cột: social_insurance
⏭️  Cột health_insurance đã tồn tại, bỏ qua
...
✅ Hoàn thành! Đã thêm 8 cột mới
📊 Tổng kết:
   - Cột mới được thêm: 8
   - Cột đã tồn tại: 2
```

---

## 🎯 CÁCH 2: Script Đơn Giản

**File:** `payroll_improvements.sql`

### Ưu điểm:
- ✅ Đơn giản, dễ hiểu
- ✅ Dùng `IF NOT EXISTS` nên an toàn

### Nhược điểm:
- ⚠️ Không hiển thị kết quả chi tiết
- ⚠️ Không biết cột nào đã có, cột nào mới thêm

### Cách dùng:
1. Mở **pgAdmin** hoặc **psql**
2. Kết nối đến database
3. Mở file `payroll_improvements.sql`
4. Chạy (F5 trong pgAdmin)

---

## 📊 CÁC CỘT SẼ ĐƯỢC THÊM

1. `gross_salary` - Lương gộp (trước khi trừ)
2. `net_salary` - Lương thực nhận (sau khi trừ)
3. `social_insurance` - BHXH (8% lương cơ bản)
4. `health_insurance` - BHYT (1.5% lương cơ bản)
5. `unemployment_insurance` - BHTN (1% lương cơ bản)
6. `personal_income_tax` - Thuế TNCN
7. `normal_hours` - Tổng giờ làm việc ngày thường
8. `overtime_hours` - Tổng giờ làm thêm
9. `weekend_hours` - Tổng giờ làm cuối tuần
10. `holiday_hours` - Tổng giờ làm ngày lễ

---

## ✅ KIỂM TRA SAU KHI CHẠY

Chạy file `check_payroll_columns.sql` để xem tất cả các cột trong bảng `payrolls`:

```sql
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'payrolls'
ORDER BY ordinal_position;
```

---

## ⚠️ LƯU Ý

1. **Backup database trước khi chạy** (khuyến nghị)
2. Cả 2 script đều an toàn, có thể chạy nhiều lần
3. Dữ liệu cũ sẽ được tự động cập nhật:
   - `gross_salary` = `total_salary` (nếu chưa có)
   - `net_salary` = `gross_salary` (tạm thời, sẽ tính lại khi tính lương mới)

---

## 🚀 SAU KHI CHẠY XONG

1. ✅ Kiểm tra các cột đã được thêm
2. ✅ Test tính lương cho một nhân viên
3. ✅ Xác nhận logic tính toán đúng

---

**Khuyến nghị:** Dùng **CÁCH 1** (`auto_add_payroll_columns.sql`) để có thông tin chi tiết hơn!

