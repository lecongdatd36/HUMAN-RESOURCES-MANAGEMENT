-- =====================================================
-- KIỂM TRA CÁC CỘT HIỆN CÓ TRONG BẢNG payrolls
-- =====================================================

-- Xem tất cả các cột trong bảng payrolls
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'payrolls'
ORDER BY ordinal_position;

-- =====================================================
-- HƯỚNG DẪN: 
-- 1. Chạy query trên để xem các cột hiện có
-- 2. Nếu thiếu các cột sau thì cần chạy payroll_improvements.sql:
--    - gross_salary
--    - social_insurance
--    - health_insurance
--    - unemployment_insurance
--    - personal_income_tax
--    - net_salary
--    - normal_hours
--    - overtime_hours
--    - weekend_hours
--    - holiday_hours
-- =====================================================

