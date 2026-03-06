-- =====================================================
-- SCRIPT TỰ ĐỘNG KIỂM TRA VÀ THÊM CÁC CỘT THIẾU VÀO BẢNG payrolls
-- =====================================================

DO $$
DECLARE
    column_exists BOOLEAN;
    columns_added INTEGER := 0;
BEGIN
    RAISE NOTICE '🔍 Bắt đầu kiểm tra và thêm các cột mới...';
    
    -- 1. gross_salary
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'gross_salary'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN gross_salary DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.gross_salary IS 'Lương gộp (trước khi trừ BHXH, BHYT, BHTN, thuế)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: gross_salary';
    ELSE
        RAISE NOTICE '⏭️  Cột gross_salary đã tồn tại, bỏ qua';
    END IF;
    
    -- 2. social_insurance
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'social_insurance'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN social_insurance DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.social_insurance IS 'Bảo hiểm xã hội (8% lương cơ bản)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: social_insurance';
    ELSE
        RAISE NOTICE '⏭️  Cột social_insurance đã tồn tại, bỏ qua';
    END IF;
    
    -- 3. health_insurance
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'health_insurance'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN health_insurance DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.health_insurance IS 'Bảo hiểm y tế (1.5% lương cơ bản)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: health_insurance';
    ELSE
        RAISE NOTICE '⏭️  Cột health_insurance đã tồn tại, bỏ qua';
    END IF;
    
    -- 4. unemployment_insurance
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'unemployment_insurance'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN unemployment_insurance DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.unemployment_insurance IS 'Bảo hiểm thất nghiệp (1% lương cơ bản)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: unemployment_insurance';
    ELSE
        RAISE NOTICE '⏭️  Cột unemployment_insurance đã tồn tại, bỏ qua';
    END IF;
    
    -- 5. personal_income_tax
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'personal_income_tax'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN personal_income_tax DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.personal_income_tax IS 'Thuế thu nhập cá nhân (theo bậc thuế)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: personal_income_tax';
    ELSE
        RAISE NOTICE '⏭️  Cột personal_income_tax đã tồn tại, bỏ qua';
    END IF;
    
    -- 6. net_salary
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'net_salary'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN net_salary DECIMAL(15,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.net_salary IS 'Lương thực nhận (gross - BHXH - BHYT - BHTN - thuế)';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: net_salary';
    ELSE
        RAISE NOTICE '⏭️  Cột net_salary đã tồn tại, bỏ qua';
    END IF;
    
    -- 7. normal_hours
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'normal_hours'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN normal_hours DECIMAL(10,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.normal_hours IS 'Tổng số giờ làm việc ngày thường';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: normal_hours';
    ELSE
        RAISE NOTICE '⏭️  Cột normal_hours đã tồn tại, bỏ qua';
    END IF;
    
    -- 8. overtime_hours
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'overtime_hours'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN overtime_hours DECIMAL(10,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.overtime_hours IS 'Tổng số giờ làm thêm';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: overtime_hours';
    ELSE
        RAISE NOTICE '⏭️  Cột overtime_hours đã tồn tại, bỏ qua';
    END IF;
    
    -- 9. weekend_hours
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'weekend_hours'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN weekend_hours DECIMAL(10,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.weekend_hours IS 'Tổng số giờ làm cuối tuần';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: weekend_hours';
    ELSE
        RAISE NOTICE '⏭️  Cột weekend_hours đã tồn tại, bỏ qua';
    END IF;
    
    -- 10. holiday_hours
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payrolls' AND column_name = 'holiday_hours'
    ) INTO column_exists;
    
    IF NOT column_exists THEN
        ALTER TABLE payrolls ADD COLUMN holiday_hours DECIMAL(10,2) DEFAULT 0;
        COMMENT ON COLUMN payrolls.holiday_hours IS 'Tổng số giờ làm ngày lễ';
        columns_added := columns_added + 1;
        RAISE NOTICE '✅ Đã thêm cột: holiday_hours';
    ELSE
        RAISE NOTICE '⏭️  Cột holiday_hours đã tồn tại, bỏ qua';
    END IF;
    
    -- Cập nhật dữ liệu cũ (tương thích ngược)
    RAISE NOTICE '🔄 Đang cập nhật dữ liệu cũ...';
    
    -- Nếu gross_salary = 0 thì copy từ total_salary
    UPDATE payrolls 
    SET gross_salary = total_salary 
    WHERE gross_salary = 0 AND total_salary > 0;
    
    -- Nếu net_salary = 0 thì copy từ gross_salary (tạm thời, sẽ tính lại khi tính lương mới)
    UPDATE payrolls 
    SET net_salary = gross_salary 
    WHERE net_salary = 0 AND gross_salary > 0;
    
    RAISE NOTICE '✅ Hoàn thành! Đã thêm % cột mới', columns_added;
    RAISE NOTICE '📊 Tổng kết:';
    RAISE NOTICE '   - Cột mới được thêm: %', columns_added;
    RAISE NOTICE '   - Cột đã tồn tại: %', (10 - columns_added);
    
END $$;

-- =====================================================
-- HIỂN THỊ KẾT QUẢ: Xem tất cả các cột trong bảng payrolls
-- =====================================================
SELECT 
    column_name AS "Tên cột",
    data_type AS "Kiểu dữ liệu",
    COALESCE(column_default, 'NULL') AS "Giá trị mặc định",
    is_nullable AS "Cho phép NULL"
FROM information_schema.columns
WHERE table_name = 'payrolls'
ORDER BY ordinal_position;

-- =====================================================
-- HƯỚNG DẪN SỬ DỤNG:
-- 1. Mở pgAdmin hoặc psql
-- 2. Kết nối đến database của bạn
-- 3. Copy toàn bộ code trên và chạy (F5 trong pgAdmin)
-- 4. Xem kết quả trong tab "Messages" và "Data Output"
-- =====================================================

