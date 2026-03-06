-- =====================================================
-- TẠO LẠI DỮ LIỆU MẪU NĂM 2025 (ĐẦY ĐỦ THƯỞNG, PHẠT, BẢO HIỂM, THUẾ)
-- =====================================================

-- 1️⃣ XÓA TẤT CẢ DỮ LIỆU CŨ
DELETE FROM payrolls;
DELETE FROM attendance_records;
DELETE FROM leave_requests;
DELETE FROM notification_reads;
DELETE FROM notifications;
DELETE FROM employees WHERE role != 'ADMIN';
DELETE FROM salary_grades WHERE grade_name IN ('Nhân viên', 'Chuyên viên', 'Trưởng phòng');
DELETE FROM departments WHERE name IN ('Phòng Kỹ Thuật', 'Phòng Kinh Doanh', 'Phòng Hành Chính');

-- 2️⃣ TẠO PHÒNG BAN
INSERT INTO departments (name, manager_id) VALUES
    ('Phòng Kỹ Thuật', NULL),
    ('Phòng Kinh Doanh', NULL),
    ('Phòng Hành Chính', NULL)
ON CONFLICT DO NOTHING;

-- 3️⃣ TẠO BẬC LƯƠNG
INSERT INTO salary_grades (grade_name, base_salary, coefficient, allowance) VALUES
    ('Nhân viên', 10000000, 1.0, 500000),
    ('Chuyên viên', 15000000, 1.2, 1000000),
    ('Trưởng phòng', 20000000, 1.5, 2000000)
ON CONFLICT DO NOTHING;

-- 4️⃣ TẠO NHÂN VIÊN (10 người, join_date khác nhau để có thâm niên khác nhau)
-- Password: 123456
INSERT INTO employees (full_name, phone, email, password, department_id, role, status, join_date, salary_grade_id)
SELECT 
    full_name, phone, email, 
    '$2b$10$HJa6P7NVHCMy.zx3OtzF7.ItVcXTTOHrjdkun8q..NgspHPtUwx42',
    (SELECT id FROM departments WHERE name = dept_name LIMIT 1),
    role, 'approved', join_date::date,
    (SELECT id FROM salary_grades WHERE grade_name = grade_name_val LIMIT 1)
FROM (VALUES
    ('Nguyễn Văn A', '0901234567', 'nguyenvana@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2022-01-15', 'Nhân viên'),
    ('Trần Thị B', '0901234568', 'tranthib@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2023-02-01', 'Nhân viên'),
    ('Lê Văn C', '0901234569', 'levanc@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2021-03-01', 'Chuyên viên'),
    ('Phạm Thị D', '0901234570', 'phamthid@test.com', 'Phòng Kinh Doanh', 'EMPLOYEE', '2024-04-01', 'Nhân viên'),
    ('Hoàng Văn E', '0901234571', 'hoangvane@test.com', 'Phòng Kinh Doanh', 'EMPLOYEE', '2020-05-01', 'Chuyên viên'),
    ('Vũ Thị F', '0901234572', 'vuthif@test.com', 'Phòng Kinh Doanh', 'MANAGER', '2019-01-01', 'Trưởng phòng'),
    ('Đặng Văn G', '0901234573', 'dangvang@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2023-06-01', 'Nhân viên'),
    ('Bùi Thị H', '0901234574', 'buithih@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2024-07-01', 'Nhân viên'),
    ('Đỗ Văn I', '0901234575', 'dovani@test.com', 'Phòng Hành Chính', 'EMPLOYEE', '2022-08-01', 'Chuyên viên'),
    ('Lý Thị K', '0901234576', 'lythik@test.com', 'Phòng Kỹ Thuật', 'EMPLOYEE', '2021-09-01', 'Chuyên viên')
) AS t(full_name, phone, email, dept_name, role, join_date, grade_name_val)
ON CONFLICT (email) DO NOTHING;

-- 5️⃣ TẠO CHẤM CÔNG THÁNG 1/2025 (22 ngày làm việc, có đi trễ, làm thêm giờ, cuối tuần)
DO $$
DECLARE
    emp RECORD;
    current_work_date DATE;
    check_in_time TIME;
    check_out_time TIME;
    total_hours DECIMAL;
    work_type_val TEXT;
    status_val TEXT;
    note_val TEXT;
    day_of_week INTEGER;
    day_num INTEGER;
    late_count INTEGER := 0;
    ot_count INTEGER := 0;
    weekend_count INTEGER := 0;
BEGIN
    -- Duyệt qua từng nhân viên
    FOR emp IN 
        SELECT id, full_name
        FROM employees
        WHERE role != 'ADMIN' AND status = 'approved'
        ORDER BY id
    LOOP
        -- Tạo 22 ngày làm việc trong tháng 1/2025
        FOR day_num IN 1..31 LOOP
            current_work_date := DATE '2025-01-01' + (day_num - 1);
            day_of_week := EXTRACT(DOW FROM current_work_date); -- 0=CN, 1=T2, ..., 6=T7
            
            -- Bỏ qua Chủ nhật (0)
            IF day_of_week = 0 THEN
                CONTINUE;
            END IF;
            
            -- Thứ 7 (6) = cuối tuần
            IF day_of_week = 6 THEN
                work_type_val := 'WEEKEND';
                check_in_time := '08:00:00';
                check_out_time := '17:00:00';
                total_hours := 8.0;
                status_val := 'completed';
                note_val := 'Làm cuối tuần';
                weekend_count := weekend_count + 1;
            -- Ngày thường
            ELSE
                -- Một số ngày đi trễ (ngẫu nhiên)
                IF late_count < 3 AND (day_num % 7 = 0 OR day_num % 11 = 0) THEN
                    work_type_val := 'NORMAL';
                    check_in_time := '07:30:00'; -- Trễ 30 phút
                    check_out_time := '17:30:00';
                    total_hours := 9.0;
                    status_val := 'completed';
                    note_val := 'Đi trễ';
                    late_count := late_count + 1;
                -- Một số ngày làm thêm giờ
                ELSIF ot_count < 4 AND (day_num % 5 = 0 OR day_num % 9 = 0) THEN
                    work_type_val := 'OVERTIME';
                    check_in_time := '07:00:00';
                    check_out_time := '19:00:00'; -- Làm thêm 2 giờ
                    total_hours := 11.0;
                    status_val := 'completed';
                    note_val := 'Làm thêm giờ';
                    ot_count := ot_count + 1;
                -- Ngày bình thường
                ELSE
                    work_type_val := 'NORMAL';
                    check_in_time := '07:00:00';
                    check_out_time := '17:00:00';
                    total_hours := 8.0;
                    status_val := 'completed';
                    note_val := NULL;
                END IF;
            END IF;
            
            -- Chỉ tạo tối đa 22 ngày làm việc
            IF (SELECT COUNT(*) FROM attendance_records ar WHERE ar.employee_id = emp.id AND EXTRACT(MONTH FROM ar.work_date) = 1 AND EXTRACT(YEAR FROM ar.work_date) = 2025) >= 22 THEN
                EXIT;
            END IF;
            
            -- Chèn bản ghi chấm công
            INSERT INTO attendance_records (
                employee_id, work_date, check_in, check_out, 
                total_hours, status, work_type, note
            ) VALUES (
                emp.id, current_work_date, 
                (current_work_date + check_in_time)::timestamp,
                (current_work_date + check_out_time)::timestamp,
                total_hours, status_val, work_type_val, note_val
            ) ON CONFLICT DO NOTHING;
        END LOOP;
        
        -- Reset counters cho nhân viên tiếp theo
        late_count := 0;
        ot_count := 0;
        weekend_count := 0;
    END LOOP;
    
    RAISE NOTICE '✅ Đã tạo chấm công tháng 1/2025';
END $$;

-- 6️⃣ TÍNH LƯƠNG THÁNG 1/2025 (ĐẦY ĐỦ THƯỞNG, PHẠT, BẢO HIỂM, THUẾ)
DO $$
DECLARE
    emp RECORD;
    month_val INTEGER := 1;
    year_val INTEGER := 2025;
    summary RECORD;
    base_sal DECIMAL;
    coeff DECIMAL;
    allowance DECIMAL;
    join_date_val DATE;
    years_worked INTEGER;
    seniority_rate DECIMAL;
    seniority_bonus DECIMAL;
    hourly_rate DECIMAL;
    normal_hours DECIMAL;
    normal_salary DECIMAL;
    overtime_hours DECIMAL;
    overtime_salary DECIMAL;
    weekend_hours DECIMAL;
    weekend_salary DECIMAL;
    holiday_hours DECIMAL;
    holiday_salary DECIMAL;
    late_penalty DECIMAL;
    gross_salary DECIMAL;
    social_ins DECIMAL;
    health_ins DECIMAL;
    unemp_ins DECIMAL;
    total_ins DECIMAL;
    taxable_income DECIMAL;
    personal_income_tax DECIMAL;
    net_salary DECIMAL;
    payrolls_created INTEGER := 0;
BEGIN
    RAISE NOTICE '🔄 Đang tính lương tháng %/%', month_val, year_val;
    
    FOR emp IN 
        SELECT 
            e.id,
            e.join_date,
            e.salary_grade_id,
            COALESCE(sg.base_salary, 10000000) as base_salary,
            COALESCE(sg.coefficient, 1.0) as coefficient,
            COALESCE(sg.allowance, 0) as allowance
        FROM employees e
        LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
        WHERE e.status = 'approved' 
          AND e.role != 'ADMIN'
          AND e.salary_grade_id IS NOT NULL
    LOOP
        -- Lấy summary chấm công
        SELECT 
            COUNT(*) FILTER (WHERE status = 'completed' AND work_type = 'NORMAL' AND check_out IS NOT NULL) AS normal_days,
            COUNT(*) FILTER (WHERE status = 'completed' AND work_type = 'OVERTIME' AND check_out IS NOT NULL) AS ot_days,
            COUNT(*) FILTER (WHERE status = 'completed' AND work_type = 'WEEKEND' AND check_out IS NOT NULL) AS weekend_days,
            COUNT(*) FILTER (WHERE status = 'completed' AND work_type = 'HOLIDAY' AND check_out IS NOT NULL) AS holiday_days,
            COUNT(*) FILTER (WHERE note = 'Đi trễ' OR note LIKE '%trễ%') AS late_days,
            COALESCE(SUM(total_hours) FILTER (WHERE status = 'completed' AND work_type = 'NORMAL' AND check_out IS NOT NULL), 0) AS normal_hours_sum,
            COALESCE(SUM(total_hours) FILTER (WHERE status = 'completed' AND work_type = 'OVERTIME' AND check_out IS NOT NULL), 0) AS overtime_hours_sum,
            COALESCE(SUM(total_hours) FILTER (WHERE status = 'completed' AND work_type = 'WEEKEND' AND check_out IS NOT NULL), 0) AS weekend_hours_sum,
            COALESCE(SUM(total_hours) FILTER (WHERE status = 'completed' AND work_type = 'HOLIDAY' AND check_out IS NOT NULL), 0) AS holiday_hours_sum,
            COALESCE(SUM(total_hours) FILTER (WHERE status = 'completed' AND check_out IS NOT NULL), 0) AS total_hours_sum
        INTO summary
        FROM attendance_records
        WHERE employee_id = emp.id
          AND EXTRACT(MONTH FROM work_date) = month_val
          AND EXTRACT(YEAR FROM work_date) = year_val;
        
        -- Chỉ tính lương nếu có giờ làm việc
        IF summary.total_hours_sum > 0 THEN
            base_sal := emp.base_salary;
            coeff := emp.coefficient;
            allowance := emp.allowance;
            join_date_val := emp.join_date;
            
            -- Tính thâm niên (số năm làm việc)
            years_worked := EXTRACT(YEAR FROM AGE(DATE(year_val || '-' || LPAD(month_val::TEXT, 2, '0') || '-01'), join_date_val));
            
            -- Thưởng thâm niên: 5% (1-3 năm), 10% (3-5 năm), 15% (5+ năm)
            IF years_worked >= 5 THEN
                seniority_rate := 0.15;
            ELSIF years_worked >= 3 THEN
                seniority_rate := 0.10;
            ELSIF years_worked >= 1 THEN
                seniority_rate := 0.05;
            ELSE
                seniority_rate := 0;
            END IF;
            seniority_bonus := (base_sal * coeff) * seniority_rate;
            
            -- Tính lương/giờ chuẩn (22 ngày × 8 giờ = 176 giờ/tháng)
            hourly_rate := (base_sal * coeff) / 176.0;
            
            -- Tính lương theo từng loại
            normal_hours := COALESCE(summary.normal_hours_sum, 0);
            normal_salary := normal_hours * hourly_rate;
            
            overtime_hours := COALESCE(summary.overtime_hours_sum, 0);
            overtime_salary := overtime_hours * hourly_rate * 1.5; -- Làm thêm × 1.5
            
            weekend_hours := COALESCE(summary.weekend_hours_sum, 0);
            weekend_salary := weekend_hours * hourly_rate * 1.5; -- Cuối tuần × 1.5
            
            holiday_hours := COALESCE(summary.holiday_hours_sum, 0);
            holiday_salary := holiday_hours * hourly_rate * 2.0; -- Ngày lễ × 2.0
            
            -- Phạt đi trễ: 20,000 VNĐ/ngày
            late_penalty := COALESCE(summary.late_days, 0) * 20000;
            
            -- Lương gộp = Lương các ca + Thưởng thâm niên + Phụ cấp - Phạt
            gross_salary := normal_salary + overtime_salary + weekend_salary + holiday_salary + seniority_bonus + allowance - late_penalty;
            
            -- Các khoản bảo hiểm (tính trên lương cơ bản × hệ số)
            social_ins := (base_sal * coeff) * 0.08;      -- BHXH: 8%
            health_ins := (base_sal * coeff) * 0.015;     -- BHYT: 1.5%
            unemp_ins := (base_sal * coeff) * 0.01;       -- BHTN: 1%
            total_ins := social_ins + health_ins + unemp_ins;
            
            -- Thuế thu nhập cá nhân (7 bậc thuế)
            taxable_income := GREATEST(0, gross_salary - total_ins - 11000000); -- Trừ 11 triệu miễn thuế
            IF taxable_income <= 0 THEN
                personal_income_tax := 0;
            ELSIF taxable_income <= 5000000 THEN
                personal_income_tax := taxable_income * 0.05;
            ELSIF taxable_income <= 10000000 THEN
                personal_income_tax := 250000 + (taxable_income - 5000000) * 0.10;
            ELSIF taxable_income <= 18000000 THEN
                personal_income_tax := 750000 + (taxable_income - 10000000) * 0.15;
            ELSIF taxable_income <= 32000000 THEN
                personal_income_tax := 1950000 + (taxable_income - 18000000) * 0.20;
            ELSIF taxable_income <= 52000000 THEN
                personal_income_tax := 4750000 + (taxable_income - 32000000) * 0.25;
            ELSIF taxable_income <= 80000000 THEN
                personal_income_tax := 9750000 + (taxable_income - 52000000) * 0.30;
            ELSE
                personal_income_tax := 18150000 + (taxable_income - 80000000) * 0.35;
            END IF;
            
            -- Lương thực nhận = Lương gộp - Bảo hiểm - Thuế
            net_salary := GREATEST(0, gross_salary - total_ins - personal_income_tax);
            
            -- Chèn vào bảng lương
            INSERT INTO payrolls (
                employee_id, month, year, 
                total_hours, late_days, ot_days,
                base_salary, seniority_bonus, 
                total_salary, gross_salary,
                normal_salary, overtime_salary, weekend_salary, holiday_salary,
                late_penalty, manual_checkin_penalty, manual_checkout_penalty,
                normal_hours, overtime_hours, weekend_hours, holiday_hours,
                social_insurance, health_insurance, unemployment_insurance,
                personal_income_tax, net_salary,
                payment_status
            ) VALUES (
                emp.id, month_val, year_val,
                summary.total_hours_sum,
                COALESCE(summary.late_days, 0),
                COALESCE(summary.ot_days, 0) + COALESCE(summary.weekend_days, 0) + COALESCE(summary.holiday_days, 0),
                base_sal, seniority_bonus,
                gross_salary, gross_salary,
                normal_salary, overtime_salary, weekend_salary, holiday_salary,
                late_penalty, 0, 0,
                normal_hours, overtime_hours, weekend_hours, holiday_hours,
                social_ins, health_ins, unemp_ins,
                personal_income_tax, net_salary,
                'PENDING'
            ) ON CONFLICT DO NOTHING;
            
            payrolls_created := payrolls_created + 1;
        END IF;
    END LOOP;
    
    RAISE NOTICE '✅ Đã tạo % bảng lương', payrolls_created;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ Lỗi: %', SQLERRM;
END $$;

-- 7️⃣ KIỂM TRA KẾT QUẢ
SELECT '📊 TỔNG KẾT DỮ LIỆU NĂM 2025' as "Thông tin";

SELECT 
    (SELECT COUNT(*) FROM employees WHERE role != 'ADMIN') as "Số nhân viên",
    (SELECT COUNT(*) FROM attendance_records WHERE EXTRACT(YEAR FROM work_date) = 2025) as "Số bản ghi chấm công",
    (SELECT COUNT(*) FROM payrolls WHERE year = 2025) as "Số bảng lương",
    (SELECT COUNT(*) FROM departments) as "Số phòng ban",
    (SELECT COUNT(*) FROM salary_grades) as "Số bậc lương";

-- 8️⃣ XEM CHI TIẾT BẢNG LƯƠNG (CÓ ĐẦY ĐỦ THƯỞNG, PHẠT, BẢO HIỂM, THUẾ)
SELECT '💰 BẢNG LƯƠNG THÁNG 1/2025' as "Thông tin";
SELECT 
    e.full_name as "Nhân viên",
    sg.grade_name as "Bậc lương",
    p.gross_salary as "Lương gộp",
    p.seniority_bonus as "Thưởng thâm niên",
    p.overtime_salary + p.weekend_salary as "Thưởng làm thêm",
    p.late_penalty as "Phạt đi trễ",
    p.social_insurance + p.health_insurance + p.unemployment_insurance as "Tổng bảo hiểm",
    p.personal_income_tax as "Thuế TNCN",
    p.net_salary as "Lương thực nhận",
    p.payment_status as "Trạng thái"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
WHERE p.year = 2025 AND p.month = 1
ORDER BY e.full_name;

-- =====================================================
-- HƯỚNG DẪN: Copy toàn bộ code trên và chạy trong pgAdmin (F5)
-- Dữ liệu sẽ có đầy đủ: thưởng thâm niên, phạt đi trễ, làm thêm giờ, bảo hiểm, thuế
-- =====================================================

