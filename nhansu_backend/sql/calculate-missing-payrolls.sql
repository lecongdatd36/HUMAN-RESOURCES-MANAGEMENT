-- =====================================================
-- TÍNH LƯƠNG CHO TẤT CẢ NHÂN VIÊN CÓ CHẤM CÔNG
-- =====================================================

DO $$
DECLARE
    emp RECORD;
    month_val INTEGER;
    year_val INTEGER := 2024;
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
    existing_payroll_id INTEGER;
BEGIN
    -- Duyệt qua tháng 11 và 12
    FOR month_val IN SELECT unnest(ARRAY[11, 12]) LOOP
        RAISE NOTICE '🔄 Đang xử lý tháng %/%', month_val, year_val;
        
        -- Duyệt qua từng nhân viên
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
            -- Kiểm tra xem đã có bảng lương chưa
            SELECT id INTO existing_payroll_id
            FROM payrolls
            WHERE employee_id = emp.id
              AND month = month_val
              AND year = year_val;
            
            -- Nếu đã có thì bỏ qua
            IF existing_payroll_id IS NOT NULL THEN
                CONTINUE;
            END IF;
            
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
                
                -- Tính thâm niên
                years_worked := EXTRACT(YEAR FROM AGE(DATE(year_val || '-' || LPAD(month_val::TEXT, 2, '0') || '-01'), join_date_val));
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
                
                -- Tính lương/giờ
                hourly_rate := (base_sal * coeff) / 176.0; -- 22 ngày × 8 giờ
                
                -- Tính lương theo từng loại
                normal_hours := COALESCE(summary.normal_hours_sum, 0);
                normal_salary := normal_hours * hourly_rate;
                
                overtime_hours := COALESCE(summary.overtime_hours_sum, 0);
                overtime_salary := overtime_hours * hourly_rate * 1.5;
                
                weekend_hours := COALESCE(summary.weekend_hours_sum, 0);
                weekend_salary := weekend_hours * hourly_rate * 1.5;
                
                holiday_hours := COALESCE(summary.holiday_hours_sum, 0);
                holiday_salary := holiday_hours * hourly_rate * 2.0;
                
                -- Phạt đi trễ
                late_penalty := COALESCE(summary.late_days, 0) * 20000;
                
                -- Lương gộp
                gross_salary := normal_salary + overtime_salary + weekend_salary + holiday_salary + seniority_bonus + allowance - late_penalty;
                
                -- Các khoản bảo hiểm (tính trên lương cơ bản × hệ số)
                social_ins := (base_sal * coeff) * 0.08;
                health_ins := (base_sal * coeff) * 0.015;
                unemp_ins := (base_sal * coeff) * 0.01;
                total_ins := social_ins + health_ins + unemp_ins;
                
                -- Thuế thu nhập cá nhân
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
                
                -- Lương thực nhận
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
    END LOOP;
    
    RAISE NOTICE '✅ Đã tạo % bảng lương', payrolls_created;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ Lỗi: %', SQLERRM;
END $$;

-- Kiểm tra kết quả
SELECT 
    '📊 KẾT QUẢ' as "Thông tin",
    COUNT(*) as "Số bảng lương",
    COUNT(DISTINCT employee_id) as "Số nhân viên",
    SUM(gross_salary) as "Tổng lương gộp",
    SUM(net_salary) as "Tổng lương thực nhận"
FROM payrolls
WHERE year = 2024 AND month IN (11, 12);

-- Xem chi tiết
SELECT 
    e.full_name as "Nhân viên",
    p.month || '/' || p.year as "Tháng/Năm",
    p.gross_salary as "Lương gộp",
    p.net_salary as "Lương thực nhận",
    p.payment_status as "Trạng thái"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
WHERE p.year = 2024 AND p.month IN (11, 12)
ORDER BY p.month DESC, e.full_name;

