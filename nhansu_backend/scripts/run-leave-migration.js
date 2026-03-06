const pool = require('../src/db/pool');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  try {
    console.log('🔄 Đang chạy migration cho bảng leave_requests...');
    
    const sqlFile = path.join(__dirname, '../sql/leave_requests.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Chạy toàn bộ file SQL
    await pool.query(sql);
    
    console.log('✅ Migration hoàn thành!');
    console.log('✅ Bảng leave_requests đã được tạo thành công!');
    process.exit(0);
  } catch (error) {
    // Kiểm tra nếu bảng đã tồn tại
    if (error.message.includes('already exists') || error.message.includes('duplicate')) {
      console.log('⚠️  Bảng leave_requests đã tồn tại');
      console.log('✅ Migration đã được chạy trước đó');
      process.exit(0);
    } else {
      console.error('❌ Lỗi khi chạy migration:', error.message);
      process.exit(1);
    }
  } finally {
    await pool.end();
  }
}

runMigration();

