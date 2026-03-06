-- 📋 Bảng quản lý đơn nghỉ phép
CREATE TABLE IF NOT EXISTS leave_requests (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type VARCHAR(50) NOT NULL DEFAULT 'ANNUAL', -- ANNUAL, SICK, PERSONAL, UNPAID
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL, -- Số ngày nghỉ
    reason TEXT NOT NULL, -- Lý do nghỉ phép
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, CANCELLED
    approved_by INTEGER REFERENCES employees(id) ON DELETE SET NULL, -- Người duyệt (Manager hoặc Admin)
    approved_at TIMESTAMP, -- Thời gian duyệt
    rejection_reason TEXT, -- Lý do từ chối (nếu bị reject)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Ràng buộc
    CONSTRAINT check_dates CHECK (end_date >= start_date),
    CONSTRAINT check_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
    CONSTRAINT check_leave_type CHECK (leave_type IN ('ANNUAL', 'SICK', 'PERSONAL', 'UNPAID'))
);

-- 📊 Index để tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_approved_by ON leave_requests(approved_by);

-- 🔄 Trigger để tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_leave_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_leave_requests_updated_at
    BEFORE UPDATE ON leave_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_leave_requests_updated_at();

-- 📝 Comment cho các cột
COMMENT ON TABLE leave_requests IS 'Bảng quản lý đơn nghỉ phép của nhân viên';
COMMENT ON COLUMN leave_requests.leave_type IS 'Loại nghỉ phép: ANNUAL (phép năm), SICK (nghỉ ốm), PERSONAL (nghỉ cá nhân), UNPAID (nghỉ không lương)';
COMMENT ON COLUMN leave_requests.status IS 'Trạng thái: PENDING (chờ duyệt), APPROVED (đã duyệt), REJECTED (từ chối), CANCELLED (đã hủy)';
COMMENT ON COLUMN leave_requests.total_days IS 'Tổng số ngày nghỉ (tính cả cuối tuần)';

