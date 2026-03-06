-- =====================================================
-- BẢNG CHAT NỘI BỘ
-- =====================================================

-- 1️⃣ Tạo bảng messages
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    receiver_id INTEGER REFERENCES employees(id) ON DELETE CASCADE, -- NULL = group chat
    conversation_id VARCHAR(100), -- ID cuộc trò chuyện (1-1 hoặc group)
    message_text TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'TEXT', -- TEXT, IMAGE, FILE
    file_url VARCHAR(500), -- URL file nếu là IMAGE hoặc FILE
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Ràng buộc
    CONSTRAINT check_message_type CHECK (message_type IN ('TEXT', 'IMAGE', 'FILE')),
    CONSTRAINT check_receiver_or_group CHECK (receiver_id IS NOT NULL OR conversation_id IS NOT NULL)
);

-- 2️⃣ Tạo bảng conversations (quản lý cuộc trò chuyện)
CREATE TABLE IF NOT EXISTS conversations (
    id VARCHAR(100) PRIMARY KEY, -- Format: "user1_user2" (sorted) hoặc "group_xxx"
    type VARCHAR(20) NOT NULL DEFAULT 'DIRECT', -- DIRECT, GROUP
    name VARCHAR(255), -- Tên group (nếu là group chat)
    created_by INTEGER REFERENCES employees(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_conversation_type CHECK (type IN ('DIRECT', 'GROUP'))
);

-- 3️⃣ Tạo bảng conversation_participants (người tham gia)
CREATE TABLE IF NOT EXISTS conversation_participants (
    id SERIAL PRIMARY KEY,
    conversation_id VARCHAR(100) NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_read_at TIMESTAMP, -- Thời gian đọc tin nhắn cuối cùng
    is_muted BOOLEAN DEFAULT false,
    
    UNIQUE(conversation_id, employee_id)
);

-- 4️⃣ Tạo index để tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_employee ON conversation_participants(employee_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_conversation ON conversation_participants(conversation_id);

-- 5️⃣ Trigger để tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_messages_updated_at();

CREATE OR REPLACE FUNCTION update_conversations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_conversations_updated_at();

-- 6️⃣ Function để tạo conversation_id cho chat 1-1
CREATE OR REPLACE FUNCTION generate_conversation_id(user1_id INTEGER, user2_id INTEGER)
RETURNS VARCHAR(100) AS $$
BEGIN
    -- Sắp xếp ID để đảm bảo conversation_id luôn giống nhau cho 2 người
    IF user1_id < user2_id THEN
        RETURN user1_id || '_' || user2_id;
    ELSE
        RETURN user2_id || '_' || user1_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 7️⃣ Comments
COMMENT ON TABLE messages IS 'Bảng lưu trữ tin nhắn chat nội bộ';
COMMENT ON TABLE conversations IS 'Bảng quản lý cuộc trò chuyện (1-1 hoặc group)';
COMMENT ON TABLE conversation_participants IS 'Bảng quản lý người tham gia cuộc trò chuyện';

-- =====================================================
-- HƯỚNG DẪN: Copy code này vào pgAdmin và chạy (F5)
-- =====================================================


