-- =====================================================
-- SỬA FOREIGN KEY CHO CHAT ĐỂ HỖ TRỢ ADMIN
-- =====================================================
-- Vấn đề: Admin không có trong bảng employees, nhưng messages có foreign key
-- Giải pháp: Xóa foreign key constraint và chỉ giữ kiểm tra ở application level

-- 1️⃣ Xóa foreign key constraint trên sender_id và receiver_id
ALTER TABLE messages 
    DROP CONSTRAINT IF EXISTS messages_sender_id_fkey;

ALTER TABLE messages 
    DROP CONSTRAINT IF EXISTS messages_receiver_id_fkey;

-- 2️⃣ Xóa foreign key constraint trên conversation_participants.employee_id
ALTER TABLE conversation_participants 
    DROP CONSTRAINT IF EXISTS conversation_participants_employee_id_fkey;

-- 3️⃣ Xóa foreign key constraint trên conversations.created_by (nếu có)
ALTER TABLE conversations 
    DROP CONSTRAINT IF EXISTS conversations_created_by_fkey;

-- 4️⃣ Thêm comment để giải thích
COMMENT ON COLUMN messages.sender_id IS 'ID người gửi (có thể là admin_id hoặc employee_id)';
COMMENT ON COLUMN messages.receiver_id IS 'ID người nhận (có thể là admin_id hoặc employee_id, NULL = group chat)';

-- =====================================================
-- HƯỚNG DẪN: Copy code này vào pgAdmin và chạy (F5)
-- =====================================================

