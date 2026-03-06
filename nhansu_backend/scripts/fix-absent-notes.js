const pool = require('../src/db/pool');

/**
 * Script để sửa các bản ghi chấm công đã check-out nhưng vẫn có ghi chú "Vắng mặt"
 * 
 * Logic:
 * - Tìm các record có check_out IS NOT NULL (đã check-out)
 * - Nhưng note vẫn chứa "Vắng mặt"
 * - Xóa ghi chú "Vắng mặt" và cập nhật work_type dựa trên thời gian check-in
 */

async function fixAbsentNotes() {
  try {
    console.log('🔍 Đang tìm các bản ghi cần sửa...\n');

    // Tìm các record đã check-out nhưng vẫn có ghi chú "Vắng mặt"
    const records = await pool.query(`
      SELECT id, employee_id, check_in, check_out, work_date, note, work_type, status
      FROM attendance_records
      WHERE check_out IS NOT NULL
        AND (note LIKE '%Vắng mặt%' OR status = 'absent')
        AND status = 'completed'
      ORDER BY work_date DESC, id DESC
    `);

    console.log(`📊 Tìm thấy ${records.rowCount} bản ghi cần sửa\n`);

    if (records.rowCount === 0) {
      console.log('✅ Không có bản ghi nào cần sửa!');
      return;
    }

    let fixedCount = 0;
    let errorCount = 0;

    for (const record of records.rows) {
      try {
        const checkInTime = new Date(record.check_in);
        const checkInHour = checkInTime.getHours();
        const checkInDayOfWeek = checkInTime.getDay(); // 0=CN, 6=Thứ7

        // Xác định lại work_type dựa trên thời gian check-in
        let newWorkType = 'NORMAL';
        if (checkInHour >= 17) {
          newWorkType = 'OVERTIME';
        } else if (checkInDayOfWeek === 0 || checkInDayOfWeek === 6) {
          newWorkType = 'WEEKEND';
        }

        // Xóa ghi chú "Vắng mặt"
        const currentNote = record.note || '';
        let cleanedNote = currentNote
          .replace(/Vắng mặt\s*-\s*Tự động ghi nhận/g, '')
          .replace(/Vắng mặt/g, '')
          .replace(/\s*\|\s*/g, ' | ')
          .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
          .trim();

        // Nếu check-in sau 17:00 và chưa có ghi chú "Làm thêm giờ", thêm vào
        if (checkInHour >= 17 && !cleanedNote.includes('Làm thêm giờ')) {
          if (cleanedNote) {
            cleanedNote = 'Làm thêm giờ | ' + cleanedNote;
          } else {
            cleanedNote = 'Làm thêm giờ';
          }
        }

        // Cập nhật database
        await pool.query(
          `UPDATE attendance_records
           SET note = $1,
               work_type = $2,
               status = 'completed'
           WHERE id = $3`,
          [cleanedNote || null, newWorkType, record.id]
        );

        fixedCount++;
        console.log(`✅ Đã sửa ID ${record.id}:`);
        console.log(`   - Check-in: ${checkInTime.toLocaleString('vi-VN')}`);
        console.log(`   - Work type: ${record.work_type} → ${newWorkType}`);
        console.log(`   - Note: "${record.note}" → "${cleanedNote || '(trống)'}"`);
        console.log('');

      } catch (err) {
        errorCount++;
        console.error(`❌ Lỗi khi sửa record ID ${record.id}:`, err.message);
      }
    }

    console.log('\n📊 Kết quả:');
    console.log(`   ✅ Đã sửa: ${fixedCount} bản ghi`);
    console.log(`   ❌ Lỗi: ${errorCount} bản ghi`);

  } catch (err) {
    console.error('❌ Lỗi:', err);
  } finally {
    await pool.end();
  }
}

// Chạy script
fixAbsentNotes();

