-- =====================================================
-- TẠO LẠI TOÀN BỘ DỮ LIỆU MẪU TỪ ĐẦU
-- Bao gồm: Nhân viên, Chấm công, Bảng lương
-- =====================================================

-- Nếu có lỗi transaction trước đó, rollback trước
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_stat_activity WHERE state = 'idle in transaction') THEN
        ROLLBACK;
    END IF;
END $$;

BEGIN;

-- 1️⃣ XÓA TẤT CẢ DỮ LIỆU CŨ
DELETE FROM payrolls;
DELETE FROM attendance_records;
DELETE FROM leave_requests;
DELETE FROM notification_reads;
DELETE FROM notifications;
DELETE FROM employees WHERE role != 'ADMIN';
DELETE FROM salary_grades;
DELETE FROM departments WHERE id NOT IN (SELECT DISTINCT department_id FROM employees WHERE role = 'ADMIN');

-- 2️⃣ TẠO PHÒNG BAN
-- Xóa phòng ban cũ (nếu có) và tạo mới
DELETE FROM departments WHERE name IN ('Phòng Kỹ Thuật', 'Phòng Kinh Doanh', 'Phòng Hành Chính');

INSERT INTO departments (name, manager_id) VALUES
    ('Phòng Kỹ Thuật', NULL),
    ('Phòng Kinh Doanh', NULL),
    ('Phòng Hành Chính', NULL);

-- 3️⃣ TẠO BẬC LƯƠNG
-- Xóa bậc lương cũ (nếu có) và tạo mới
DELETE FROM salary_grades WHERE grade_name IN ('Nhân viên', 'Chuyên viên', 'Trưởng phòng');

INSERT INTO salary_grades (grade_name, base_salary, coefficient, allowance) VALUES
    ('Nhân viên', 10000000, 1.0, 500000),
    ('Chuyên viên', 15000000, 1.2, 1000000),
    ('Trưởng phòng', 20000000, 1.5, 2000000);

-- 4️⃣ TẠO NHÂN VIÊN (10 người) - dùng subquery để lấy ID thực tế
-- Password: 123456 (hash đúng)
INSERT INTO employees (full_name, phone, email, password, department_id, role, status, join_date, salary_grade_id)
SELECT 
    full_name, phone, email, 
    '$2b$10$HJa6P7NVHCMy.zx3OtzF7.ItVcXTTOHrjdkun8q..NgspHPtUwx42',
    (SELECT id FROM departments WHERE name = dept_name LIMIT 1),
    role, 'approved', join_date::date,
    (SELECT id FROM salary_grades WHERE grade_name = grade_name_val LIMIT 1)
FROM (VALUES
    ('Nguyễn Văn A', '0901234567', 'nguyenvana@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2024-01-15', 'Nhân viên'),
    ('Trần Thị B', '0901234568', 'tranthib@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2024-02-01', 'Nhân viên'),
    ('Lê Văn C', '0901234569', 'levanc@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2024-03-01', 'Chuyên viên'),
    ('Phạm Thị D', '0901234570', 'phamthid@test.com', 'Phòng Kinh Doanh', 'EMPLOYEE', '2024-04-01', 'Nhân viên'),
    ('Hoàng Văn E', '0901234571', 'hoangvane@test.com', 'Phòng Kinh Doanh', 'EMPLOYEE', '2024-05-01', 'Chuyên viên'),
    ('Vũ Thị F', '0901234572', 'vuthif@test.com', 'Phòng Kinh Doanh', 'MANAGER', '2024-01-01', 'Trưởng phòng'),
    ('Đặng Văn G', '0901234573', 'dangvang@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2024-06-01', 'Nhân viên'),
    ('Bùi Thị H', '0901234574', 'buithih@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2024-07-01', 'Nhân viên'),
    ('Đỗ Văn I', '0901234575', 'dovani@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2024-08-01', 'Chuyên viên'),
    ('Lý Thị K', '0901234576', 'lythik@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2024-09-01', 'Chuyên viên')
) AS t(full_name, phone, email, dept_name, role, join_date, grade_name_val)
ON CONFLICT (email) DO NOTHING;

-- 5️⃣ TẠO DỮ LIỆU CHẤM CÔNG (Tháng 11 và 12/2024, đến ngày 12)
-- Lấy danh sách nhân viên đã được duyệt
DO $$
DECLARE
    emp RECORD;
    work_date DATE;
    check_in_time TIMESTAMP;
    check_out_time TIMESTAMP;
    day_of_week INTEGER;
    records_added INTEGER := 0;
BEGIN
    -- Tháng 11/2024
    FOR emp IN SELECT id FROM employees WHERE status = 'approved' AND role != 'ADMIN' LOOP
        FOR day IN 1..12 LOOP
            work_date := DATE '2024-11-01' + (day - 1);
            day_of_week := EXTRACT(DOW FROM work_date);
            
            -- Chỉ tạo cho thứ 2-6 (1-5)
            IF day_of_week >= 1 AND day_of_week <= 5 THEN
                check_in_time := work_date + TIME '07:00:00';
                check_out_time := work_date + TIME '17:00:00';
                
                INSERT INTO attendance_records (
                    employee_id, work_date, check_in, check_out,
                    total_hours, status, work_type, check_in_method
                ) VALUES (
                    emp.id, work_date, check_in_time, check_out_time,
                    8.0, 'completed', 'NORMAL', 'AUTO'
                ) ON CONFLICT DO NOTHING;
                
                records_added := records_added + 1;
            END IF;
        END LOOP;
    END LOOP;
    
    -- Tháng 12/2024
    FOR emp IN SELECT id FROM employees WHERE status = 'approved' AND role != 'ADMIN' LOOP
        FOR day IN 1..12 LOOP
            work_date := DATE '2024-12-01' + (day - 1);
            day_of_week := EXTRACT(DOW FROM work_date);
            
            -- Chỉ tạo cho thứ 2-6 (1-5)
            IF day_of_week >= 1 AND day_of_week <= 5 THEN
                check_in_time := work_date + TIME '07:00:00';
                check_out_time := work_date + TIME '17:00:00';
                
                INSERT INTO attendance_records (
                    employee_id, work_date, check_in, check_out,
                    total_hours, status, work_type, check_in_method
                ) VALUES (
                    emp.id, work_date, check_in_time, check_out_time,
                    8.0, 'completed', 'NORMAL', 'AUTO'
                ) ON CONFLICT DO NOTHING;
                
                records_added := records_added + 1;
            END IF;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE '✅ Đã thêm % bản ghi chấm công', records_added;
END $$;

-- 6️⃣ TẠO BẢNG LƯƠNG (Tháng 11 và 12/2024)
DO $$
DECLARE
    emp RECORD;
    month_val INTEGER;
    year_val INTEGER;
    summary RECORD;
    payroll_result RECORD;
    payrolls_created INTEGER := 0;
BEGIN
    -- Tính lương cho tháng 11 và 12
    FOR month_val IN 11, 12 LOOP
        year_val := 2024;
        
        FOR emp IN 
            SELECT e.id, e.salary_grade_id, sg.base_salary, sg.coefficient, sg.allowance
            FROM employees e
            LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
            WHERE e.status = 'approved' AND e.role != 'ADMIN'
        LOOP
            -- Lấy summary chấm công
            SELECT 
                COUNT(*) FILTER (WHERE note = 'Đi trễ') AS late_days,
                COUNT(*) FILTER (WHERE note LIKE '%Làm thêm giờ%' OR work_type = 'OVERTIME') AS ot_days,
                COALESCE(SUM(total_hours), 0) AS total_hours
            INTO summary
            FROM attendance_records
            WHERE employee_id = emp.id
              AND EXTRACT(MONTH FROM work_date) = month_val
              AND EXTRACT(YEAR FROM work_date) = year_val;
            
            -- Tính lương (đơn giản)
            IF summary.total_hours > 0 THEN
                -- Tính các thành phần
                DECLARE
                    base_sal DECIMAL := COALESCE(emp.base_salary, 10000000);
                    coeff DECIMAL := COALESCE(emp.coefficient, 1.0);
                    allowance DECIMAL := COALESCE(emp.allowance, 0);
                    normal_hours DECIMAL := summary.total_hours;
                    normal_salary DECIMAL := (base_sal * coeff * normal_hours) / 176;
                    late_penalty DECIMAL := (summary.late_days * 20000);
                    gross_salary DECIMAL := normal_salary + allowance - late_penalty;
                    social_ins DECIMAL := (base_sal * coeff) * 0.08;
                    health_ins DECIMAL := (base_sal * coeff) * 0.015;
                    unemp_ins DECIMAL := (base_sal * coeff) * 0.01;
                    total_ins DECIMAL := social_ins + health_ins + unemp_ins;
                    net_salary DECIMAL := gross_salary - total_ins;
                BEGIN
                    INSERT INTO payrolls (
                        employee_id, month, year, total_hours, late_days, ot_days,
                        base_salary, seniority_bonus, total_salary, gross_salary,
                        normal_salary, overtime_salary, weekend_salary, holiday_salary,
                        late_penalty, manual_checkin_penalty, manual_checkout_penalty,
                        normal_hours, overtime_hours, weekend_hours, holiday_hours,
                        social_insurance, health_insurance, unemployment_insurance,
                        personal_income_tax, net_salary,
                        payment_status
                    ) VALUES (
                        emp.id, month_val, year_val, summary.total_hours, 
                        COALESCE(summary.late_days, 0), COALESCE(summary.ot_days, 0),
                        base_sal, 0, gross_salary, gross_salary,
                        normal_salary, 0, 0, 0,
                        late_penalty, 0, 0,
                        normal_hours, 0, 0, 0,
                        social_ins, health_ins, unemp_ins,
                        0, net_salary,
                        'PENDING'
                    ) ON CONFLICT DO NOTHING;
                    
                    payrolls_created := payrolls_created + 1;
                END;
            END IF;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE '✅ Đã tạo % bảng lương', payrolls_created;
END $$;

COMMIT;

-- 7️⃣ KIỂM TRA KẾT QUẢ
SELECT '📊 TỔNG KẾT DỮ LIỆU' as "Thông tin";

SELECT 
    (SELECT COUNT(*) FROM employees WHERE role != 'ADMIN') as "Số nhân viên",
    (SELECT COUNT(*) FROM attendance_records) as "Số bản ghi chấm công",
    (SELECT COUNT(*) FROM payrolls) as "Số bảng lương",
    (SELECT COUNT(*) FROM departments) as "Số phòng ban",
    (SELECT COUNT(*) FROM salary_grades) as "Số bậc lương";

-- 8️⃣ XEM CHI TIẾT
SELECT '📋 DANH SÁCH NHÂN VIÊN' as "Thông tin";
SELECT 
    e.id,
    e.full_name as "Họ tên",
    d.name as "Phòng ban",
    sg.grade_name as "Bậc lương",
    e.status as "Trạng thái"
FROM employees e
LEFT JOIN departments d ON e.department_id = d.id
LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
WHERE e.role != 'ADMIN'
ORDER BY e.id;

SELECT '📅 CHẤM CÔNG (10 bản ghi đầu)' as "Thông tin";
SELECT 
    ar.id,
    e.full_name as "Nhân viên",
    ar.work_date as "Ngày",
    ar.check_in::time as "Check-in",
    ar.check_out::time as "Check-out",
    ar.total_hours as "Giờ làm"
FROM attendance_records ar
JOIN employees e ON e.id = ar.employee_id
ORDER BY ar.work_date DESC
LIMIT 10;

SELECT '💰 BẢNG LƯƠNG' as "Thông tin";
SELECT 
    p.id,
    e.full_name as "Nhân viên",
    p.month || '/' || p.year as "Tháng/Năm",
    p.gross_salary as "Lương gộp",
    p.net_salary as "Lương thực nhận",
    p.payment_status as "Trạng thái"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
ORDER BY p.year DESC, p.month DESC, e.full_name;

-- =====================================================
-- HƯỚNG DẪN: Copy toàn bộ code trên và chạy trong pgAdmin (F5)
-- =====================================================

