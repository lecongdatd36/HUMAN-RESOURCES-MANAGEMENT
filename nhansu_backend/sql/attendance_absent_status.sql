-- Migration: Thêm trạng thái vắng mặt (absent) vào hệ thống chấm công
-- Tác giả: System
-- Ngày: 2025

-- 1. Cập nhật constraint cho status nếu cần (nếu chưa có)
-- Kiểm tra và thêm trạng thái 'absent' vào enum/constraint
DO $$
BEGIN
  -- Nếu bảng có constraint CHECK, cần drop và tạo lại
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name LIKE '%status%' 
    AND table_name = 'attendance_records'
  ) THEN
    -- Drop constraint cũ nếu có
    ALTER TABLE attendance_records DROP CONSTRAINT IF EXISTS attendance_records_status_check;
  END IF;
  
  -- Thêm constraint mới với trạng thái 'absent'
  ALTER TABLE attendance_records 
  ADD CONSTRAINT attendance_records_status_check 
  CHECK (status IN ('working', 'completed', 'absent'));
END $$;

-- 2. Thêm work_type 'ABSENT' nếu chưa có
-- (Tùy vào cấu trúc database, có thể cần điều chỉnh)

-- 3. Cập nhật comment cho các trạng thái
COMMENT ON COLUMN attendance_records.status IS 'Trạng thái: working (đang làm), completed (hoàn thành), absent (vắng mặt)';
COMMENT ON COLUMN attendance_records.work_type IS 'Loại ca: NORMAL, OVERTIME, WEEKEND, HOLIDAY, ABSENT';

-- 4. Tạo index để tối ưu truy vấn vắng mặt
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance_records(status);
CREATE INDEX IF NOT EXISTS idx_attendance_work_type ON attendance_records(work_type);




