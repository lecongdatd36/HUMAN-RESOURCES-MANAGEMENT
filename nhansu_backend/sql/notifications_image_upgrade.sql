-- =====================================================
-- MIGRATION: Thêm cột image vào bảng notifications
-- Chạy file này trong pgAdmin hoặc psql để hỗ trợ hình ảnh cho thông báo
-- =====================================================

-- Thêm cột image vào bảng notifications
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS image BYTEA;

-- Comment cho cột mới
COMMENT ON COLUMN notifications.image IS 'Hình ảnh đính kèm thông báo (binary data)';

-- ✅ Hoàn thành! Bây giờ bạn có thể upload hình ảnh khi tạo thông báo.

