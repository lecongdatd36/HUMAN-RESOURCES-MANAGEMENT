-- =====================================================
-- KIỂM TRA BẢO HIỂM TRONG BẢNG LƯƠNG
-- =====================================================

-- 1️⃣ Xem bảng lương có dữ liệu bảo hiểm không
SELECT 
    p.id,
    e.full_name as "Nhân viên",
    p.month || '/' || p.year as "Tháng/Năm",
    p.base_salary as "Lương cơ bản",
    p.gross_salary as "Lương gộp",
    p.social_insurance as "BHXH",
    p.health_insurance as "BHYT",
    p.unemployment_insurance as "BHTN",
    (p.social_insurance + p.health_insurance + p.unemployment_insurance) as "Tổng BH",
    p.personal_income_tax as "Thuế TNCN",
    p.net_salary as "Lương thực nhận"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
WHERE p.year = 2025
ORDER BY p.month, e.full_name
LIMIT 10;

-- 2️⃣ Kiểm tra xem có bản ghi nào có BHXH = 0 không
SELECT 
    COUNT(*) as "Số bản ghi có BHXH = 0",
    COUNT(*) FILTER (WHERE social_insurance IS NULL) as "Số bản ghi BHXH = NULL",
    COUNT(*) FILTER (WHERE social_insurance = 0) as "Số bản ghi BHXH = 0"
FROM payrolls
WHERE year = 2025;

-- 3️⃣ Xem chi tiết một nhân viên (kiểm tra lương cơ bản và hệ số)
SELECT 
    e.id,
    e.full_name,
    sg.grade_name,
    sg.base_salary,
    sg.coefficient,
    (sg.base_salary * sg.coefficient) as "Lương cơ bản × hệ số",
    (sg.base_salary * sg.coefficient * 0.08) as "BHXH nên tính (8%)",
    (sg.base_salary * sg.coefficient * 0.015) as "BHYT nên tính (1.5%)",
    (sg.base_salary * sg.coefficient * 0.01) as "BHTN nên tính (1%)"
FROM employees e
LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
WHERE e.role != 'ADMIN' AND e.status = 'approved'
LIMIT 5;

-- 4️⃣ So sánh với bảng lương thực tế
SELECT 
    e.full_name,
    p.month || '/' || p.year as "Tháng/Năm",
    (sg.base_salary * sg.coefficient) as "Lương cơ bản × hệ số",
    p.social_insurance as "BHXH thực tế",
    (sg.base_salary * sg.coefficient * 0.08) as "BHXH nên tính",
    CASE 
        WHEN p.social_insurance = (sg.base_salary * sg.coefficient * 0.08) THEN '✅ Đúng'
        ELSE '❌ Sai'
    END as "Kiểm tra"
FROM payrolls p
JOIN employees e ON e.id = p.employee_id
LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
WHERE p.year = 2025
ORDER BY p.month, e.full_name
LIMIT 10;

