-- =====================================================
-- KIỂM TRA TRẠNG THÁI DỮ LIỆU
-- =====================================================

-- 1️⃣ Kiểm tra số lượng
SELECT 
    (SELECT COUNT(*) FROM employees WHERE role != 'ADMIN') as "Số nhân viên",
    (SELECT COUNT(*) FROM attendance_records) as "Số bản ghi chấm công",
    (SELECT COUNT(*) FROM payrolls) as "Số bảng lương";

-- 2️⃣ Kiểm tra chấm công tháng 11 và 12
SELECT 
    EXTRACT(MONTH FROM work_date) as "Tháng",
    EXTRACT(YEAR FROM work_date) as "Năm",
    COUNT(*) as "Số bản ghi",
    COUNT(DISTINCT employee_id) as "Số nhân viên"
FROM attendance_records
WHERE EXTRACT(YEAR FROM work_date) = 2024
  AND EXTRACT(MONTH FROM work_date) IN (11, 12)
GROUP BY EXTRACT(MONTH FROM work_date), EXTRACT(YEAR FROM work_date)
ORDER BY "Tháng";

-- 3️⃣ Kiểm tra bảng lương
SELECT 
    p.month as "Tháng",
    p.year as "Năm",
    COUNT(*) as "Số bảng lương",
    COUNT(DISTINCT p.employee_id) as "Số nhân viên"
FROM payrolls p
WHERE p.year = 2024 AND p.month IN (11, 12)
GROUP BY p.month, p.year
ORDER BY p.month;

-- 4️⃣ Xem nhân viên nào chưa có bảng lương
SELECT 
    e.id,
    e.full_name as "Nhân viên",
    COUNT(ar.id) as "Số ngày chấm công tháng 11",
    (SELECT COUNT(*) FROM payrolls WHERE employee_id = e.id AND month = 11 AND year = 2024) as "Có bảng lương tháng 11"
FROM employees e
LEFT JOIN attendance_records ar ON ar.employee_id = e.id 
    AND EXTRACT(MONTH FROM ar.work_date) = 11 
    AND EXTRACT(YEAR FROM ar.work_date) = 2024
WHERE e.status = 'approved' AND e.role != 'ADMIN'
GROUP BY e.id, e.full_name
HAVING COUNT(ar.id) > 0
ORDER BY e.id;

