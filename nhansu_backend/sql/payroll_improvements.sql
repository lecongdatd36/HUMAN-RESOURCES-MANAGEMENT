-- =====================================================
-- CẢI THIỆN LOGIC TÍNH LƯƠNG - THÊM BHXH, BHYT, BHTN, THUẾ TNCN
-- =====================================================
-- 
-- ⚠️ LƯU Ý: File này dùng cách đơn giản (IF NOT EXISTS)
-- Nếu muốn script thông minh hơn (kiểm tra và báo cáo), dùng file:
-- auto_add_payroll_columns.sql
-- =====================================================

-- 1️⃣ Thêm các cột mới cho BHXH, BHYT, BHTN, Thuế TNCN
ALTER TABLE payrolls 
ADD COLUMN IF NOT EXISTS gross_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS social_insurance DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS health_insurance DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS unemployment_insurance DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS personal_income_tax DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS net_salary DECIMAL(15,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS normal_hours DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS overtime_hours DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS weekend_hours DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS holiday_hours DECIMAL(10,2) DEFAULT 0;

-- 2️⃣ Thêm comment cho các cột
COMMENT ON COLUMN payrolls.gross_salary IS 'Lương gộp (trước khi trừ BHXH, BHYT, BHTN, thuế)';
COMMENT ON COLUMN payrolls.social_insurance IS 'Bảo hiểm xã hội (8% lương cơ bản)';
COMMENT ON COLUMN payrolls.health_insurance IS 'Bảo hiểm y tế (1.5% lương cơ bản)';
COMMENT ON COLUMN payrolls.unemployment_insurance IS 'Bảo hiểm thất nghiệp (1% lương cơ bản)';
COMMENT ON COLUMN payrolls.personal_income_tax IS 'Thuế thu nhập cá nhân (theo bậc thuế)';
COMMENT ON COLUMN payrolls.net_salary IS 'Lương thực nhận (gross - BHXH - BHYT - BHTN - thuế)';
COMMENT ON COLUMN payrolls.normal_hours IS 'Tổng số giờ làm việc ngày thường';
COMMENT ON COLUMN payrolls.overtime_hours IS 'Tổng số giờ làm thêm';
COMMENT ON COLUMN payrolls.weekend_hours IS 'Tổng số giờ làm cuối tuần';
COMMENT ON COLUMN payrolls.holiday_hours IS 'Tổng số giờ làm ngày lễ';

-- 3️⃣ Cập nhật total_salary để trỏ đến gross_salary (tương thích ngược)
-- Nếu gross_salary = 0 thì dùng total_salary cũ
UPDATE payrolls 
SET gross_salary = total_salary 
WHERE gross_salary = 0 AND total_salary > 0;

-- 4️⃣ Cập nhật net_salary = gross_salary nếu chưa có (tương thích ngược)
UPDATE payrolls 
SET net_salary = gross_salary 
WHERE net_salary = 0 AND gross_salary > 0;

-- =====================================================
-- HƯỚNG DẪN: Copy code này vào pgAdmin và chạy (F5)
-- =====================================================

