-- ============================================
-- 🗑️ XÓA BỎ HOÀN TOÀN BẢNG POSITIONS
-- ============================================
-- Lý do: Bảng positions không có tác dụng thực tế trong hệ thống
-- Chỉ dùng để hiển thị, không ảnh hưởng logic nghiệp vụ

-- Bước 1: Xóa cột position_id trong bảng employees
ALTER TABLE employees DROP COLUMN IF EXISTS position_id;

-- Bước 2: Xóa bảng positions
DROP TABLE IF EXISTS positions CASCADE;

-- ✅ HOÀN TẤT
-- Sau khi chạy migration này, hệ thống không còn sử dụng positions nữa
