-- Migration: Thêm tính năng quản lý phát lương
-- Tác giả: System
-- Ngày: 2025

-- 1. Thêm các cột mới vào bảng payrolls
ALTER TABLE payrolls 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'PENDING' 
  CHECK (payment_status IN ('PENDING', 'PAID', 'CANCELLED')),
ADD COLUMN IF NOT EXISTS payment_date DATE,
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) 
  CHECK (payment_method IN ('BANK_TRANSFER', 'CASH', 'MOBILE_BANKING')),
ADD COLUMN IF NOT EXISTS payment_note TEXT,
ADD COLUMN IF NOT EXISTS normal_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS overtime_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS weekend_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS holiday_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS late_penalty DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS manual_checkin_penalty DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS manual_checkout_penalty DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- 2. Tạo index để tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_payrolls_payment_status ON payrolls(payment_status);
CREATE INDEX IF NOT EXISTS idx_payrolls_month_year ON payrolls(month, year);
CREATE INDEX IF NOT EXISTS idx_payrolls_employee_month_year ON payrolls(employee_id, month, year);

-- 3. Tạo trigger để tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_payroll_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_payroll_updated_at ON payrolls;
CREATE TRIGGER trigger_update_payroll_updated_at
  BEFORE UPDATE ON payrolls
  FOR EACH ROW
  EXECUTE FUNCTION update_payroll_updated_at();

-- 4. Cập nhật dữ liệu cũ (nếu có) - đặt trạng thái PENDING cho các bản ghi cũ
UPDATE payrolls 
SET payment_status = 'PENDING' 
WHERE payment_status IS NULL;

-- 5. Comment cho các cột mới
COMMENT ON COLUMN payrolls.payment_status IS 'Trạng thái thanh toán: PENDING, PAID, CANCELLED';
COMMENT ON COLUMN payrolls.payment_date IS 'Ngày phát lương';
COMMENT ON COLUMN payrolls.payment_method IS 'Phương thức thanh toán: BANK_TRANSFER, CASH, MOBILE_BANKING';
COMMENT ON COLUMN payrolls.payment_note IS 'Ghi chú về việc phát lương';
COMMENT ON COLUMN payrolls.normal_salary IS 'Lương ngày thường';
COMMENT ON COLUMN payrolls.overtime_salary IS 'Lương làm thêm giờ';
COMMENT ON COLUMN payrolls.weekend_salary IS 'Lương cuối tuần';
COMMENT ON COLUMN payrolls.holiday_salary IS 'Lương ngày lễ';
COMMENT ON COLUMN payrolls.late_penalty IS 'Tổng phạt đi trễ';
COMMENT ON COLUMN payrolls.manual_checkin_penalty IS 'Tổng phạt check-in thủ công';
COMMENT ON COLUMN payrolls.manual_checkout_penalty IS 'Tổng phạt check-out thủ công';





