-- =====================================================
-- THÊM 10 BẢN GHI CHẤM CÔNG MẪU (NẾU CHƯA CÓ DỮ LIỆU)
-- =====================================================

-- 1️⃣ Kiểm tra số lượng bản ghi hiện có
SELECT COUNT(*) as "Số bản ghi hiện có" FROM attendance_records;

-- 2️⃣ Nếu chưa có dữ liệu, thêm 10 bản ghi mẫu
-- (Chỉ chạy phần này nếu COUNT = 0)

DO $$
DECLARE
    emp_id INTEGER;
    record_count INTEGER;
BEGIN
    -- Kiểm tra số lượng bản ghi
    SELECT COUNT(*) INTO record_count FROM attendance_records;
    
    IF record_count = 0 THEN
        -- Lấy ID nhân viên đầu tiên đã được duyệt
        SELECT id INTO emp_id FROM employees WHERE status = 'approved' LIMIT 1;
        
        IF emp_id IS NOT NULL THEN
            -- Thêm 5 ngày tháng 11/2024 (thứ 2-6)
            INSERT INTO attendance_records (employee_id, work_date, check_in, check_out, total_hours, status, work_type, check_in_method)
            VALUES
                (emp_id, '2024-11-01', '2024-11-01 07:00:00', '2024-11-01 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-11-04', '2024-11-04 07:00:00', '2024-11-04 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-11-05', '2024-11-05 07:00:00', '2024-11-05 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-11-06', '2024-11-06 07:00:00', '2024-11-06 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-11-07', '2024-11-07 07:00:00', '2024-11-07 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                -- Thêm 5 ngày tháng 12/2024 (thứ 2-6)
                (emp_id, '2024-12-02', '2024-12-02 07:00:00', '2024-12-02 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-12-03', '2024-12-03 07:00:00', '2024-12-03 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-12-04', '2024-12-04 07:00:00', '2024-12-04 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-12-05', '2024-12-05 07:00:00', '2024-12-05 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO'),
                (emp_id, '2024-12-06', '2024-12-06 07:00:00', '2024-12-06 17:00:00', 8.0, 'completed', 'NORMAL', 'AUTO');
            
            RAISE NOTICE '✅ Đã thêm 10 bản ghi chấm công mẫu cho nhân viên ID: %', emp_id;
        ELSE
            RAISE NOTICE '❌ Không tìm thấy nhân viên nào được duyệt!';
        END IF;
    ELSE
        RAISE NOTICE '✅ Đã có % bản ghi, không cần thêm mẫu.', record_count;
    END IF;
END $$;

-- 3️⃣ Kiểm tra kết quả
SELECT 
    COUNT(*) as "Tổng số bản ghi",
    MIN(work_date) as "Ngày đầu",
    MAX(work_date) as "Ngày cuối"
FROM attendance_records;

-- 4️⃣ Xem chi tiết
SELECT 
    ar.id,
    e.full_name as "Nhân viên",
    ar.work_date as "Ngày",
    ar.check_in::time as "Check-in",
    ar.check_out::time as "Check-out",
    ar.total_hours as "Giờ làm",
    ar.status as "Trạng thái"
FROM attendance_records ar
JOIN employees e ON e.id = ar.employee_id
ORDER BY ar.work_date DESC
LIMIT 10;

