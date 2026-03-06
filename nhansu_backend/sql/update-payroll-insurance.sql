-- =====================================================
-- CẬP NHẬT LẠI BẢO HIỂM CHO CÁC BẢNG LƯƠNG ĐÃ CÓ
-- =====================================================

DO $$
DECLARE
    payroll_rec RECORD;
    base_sal DECIMAL;
    coeff DECIMAL;
    social_ins DECIMAL;
    health_ins DECIMAL;
    unemp_ins DECIMAL;
    total_ins DECIMAL;
    gross_sal DECIMAL;
    taxable_income DECIMAL;
    personal_income_tax DECIMAL;
    net_sal DECIMAL;
    updated_count INTEGER := 0;
BEGIN
    -- Duyệt qua tất cả bảng lương
    FOR payroll_rec IN 
        SELECT 
            p.id,
            p.employee_id,
            p.gross_salary,
            p.base_salary,
            e.salary_grade_id,
            sg.base_salary as grade_base_salary,
            sg.coefficient
        FROM payrolls p
        JOIN employees e ON e.id = p.employee_id
        LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
        WHERE p.year = 2025
          AND (p.social_insurance IS NULL OR p.social_insurance = 0)
    LOOP
        -- Lấy lương cơ bản và hệ số
        IF payroll_rec.grade_base_salary IS NOT NULL AND payroll_rec.coefficient IS NOT NULL THEN
            base_sal := payroll_rec.grade_base_salary;
            coeff := payroll_rec.coefficient;
        ELSIF payroll_rec.base_salary IS NOT NULL THEN
            base_sal := payroll_rec.base_salary;
            coeff := 1.0;
        ELSE
            base_sal := 10000000; -- Mặc định 10 triệu
            coeff := 1.0;
        END IF;
        
        -- Tính bảo hiểm
        social_ins := (base_sal * coeff) * 0.08;      -- BHXH: 8%
        health_ins := (base_sal * coeff) * 0.015;     -- BHYT: 1.5%
        unemp_ins := (base_sal * coeff) * 0.01;       -- BHTN: 1%
        total_ins := social_ins + health_ins + unemp_ins;
        
        -- Lấy lương gộp
        gross_sal := COALESCE(payroll_rec.gross_salary, 0);
        
        -- Tính thuế TNCN
        taxable_income := GREATEST(0, gross_sal - total_ins - 11000000);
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
        
        -- Tính lương thực nhận
        net_sal := GREATEST(0, gross_sal - total_ins - personal_income_tax);
        
        -- Cập nhật bảng lương
        UPDATE payrolls SET
            social_insurance = social_ins,
            health_insurance = health_ins,
            unemployment_insurance = unemp_ins,
            personal_income_tax = personal_income_tax,
            net_salary = net_sal,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = payroll_rec.id;
        
        updated_count := updated_count + 1;
    END LOOP;
    
    RAISE NOTICE '✅ Đã cập nhật % bảng lương', updated_count;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ Lỗi: %', SQLERRM;
END $$;

-- Kiểm tra kết quả
SELECT 
    '📊 KẾT QUẢ CẬP NHẬT' as "Thông tin",
    COUNT(*) as "Tổng số bảng lương",
    COUNT(*) FILTER (WHERE social_insurance > 0) as "Có BHXH",
    COUNT(*) FILTER (WHERE social_insurance = 0 OR social_insurance IS NULL) as "Chưa có BHXH"
FROM payrolls
WHERE year = 2025;

-- Xem chi tiết
SELECT 
    e.full_name as "Nhân viên",
    p.month || '/' || p.year as "Tháng/Năm",
    p.base_salary as "Lương cơ bản",
    p.social_insurance as "BHXH (8%)",
    p.health_insurance as "BHYT (1.5%)",
    p.unemployment_insurance as "BHTN (1%)",
    (p.social_insurance + p.health_insurance + p.unemployment_insurance) as "Tổng BH",
    p.personal_income_tax as "Thuế TNCN",
    p.net_salary as "Lương thực nhận"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
WHERE p.year = 2025
ORDER BY p.month, e.full_name;

