-- =====================================================
-- BỔ SUNG CHẤM CÔNG THỦ CÔNG & PHÂN LOẠI CA LÀM VIỆC
-- =====================================================

-- 1️⃣ Thêm cột work_type vào attendance_records
ALTER TABLE attendance_records 
ADD COLUMN IF NOT EXISTS work_type VARCHAR(20) DEFAULT 'NORMAL';
-- 'NORMAL': Ngày thường (Thứ 2-6)
-- 'OVERTIME': Làm thêm giờ (check-out sau 17:00)
-- 'WEEKEND': Làm thứ 7, chủ nhật
-- 'HOLIDAY': Làm ngày lễ

-- 2️⃣ Thêm cột check_in_method (phân biệt tự động/thủ công)
ALTER TABLE attendance_records 
ADD COLUMN IF NOT EXISTS check_in_method VARCHAR(20) DEFAULT 'AUTO';
-- 'AUTO': QR tự động
-- 'MANUAL': QR thủ công (admin tạo)

-- 3️⃣ Thêm cột is_manual vào attendance_sessions (đánh dấu QR thủ công)
ALTER TABLE attendance_sessions
ADD COLUMN IF NOT EXISTS is_manual BOOLEAN DEFAULT false;

-- 4️⃣ Thêm cột created_by vào attendance_sessions (admin nào tạo)
ALTER TABLE attendance_sessions
ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES employees(id);

-- 5️⃣ Thêm comment
COMMENT ON COLUMN attendance_records.work_type IS 'Loại ca: NORMAL/OVERTIME/WEEKEND/HOLIDAY';
COMMENT ON COLUMN attendance_records.check_in_method IS 'Phương thức: AUTO/MANUAL';
COMMENT ON COLUMN attendance_sessions.is_manual IS 'QR thủ công do admin tạo';

-- 6️⃣ Tạo index
CREATE INDEX IF NOT EXISTS idx_attendance_work_type ON attendance_records(work_type);
CREATE INDEX IF NOT EXISTS idx_attendance_method ON attendance_records(check_in_method);

-- 7️⃣ Hiển thị cấu trúc mới
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'attendance_records'
ORDER BY ordinal_position;

-- =====================================================
-- HƯỚNG DẪN: Copy code này vào pgAdmin và chạy (F5)
-- =====================================================
