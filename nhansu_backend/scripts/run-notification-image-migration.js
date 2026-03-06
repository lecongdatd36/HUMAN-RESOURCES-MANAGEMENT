const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'quanlynhansu',
    user: 'postgres',
    password: '10022004'
});

async function runMigration() {
    try {
        console.log('🔄 Đang chạy migration: Thêm cột image vào bảng notifications...');
        
        // Đọc file SQL
        const sqlFile = path.join(__dirname, '../sql/notifications_image_upgrade.sql');
        const sql = fs.readFileSync(sqlFile, 'utf8');
        
        // Chạy SQL
        await pool.query(sql);
        
        console.log('✅ Migration thành công! Đã thêm cột image vào bảng notifications.');
        
        // Kiểm tra lại
        const checkResult = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'notifications' AND column_name = 'image'
        `);
        
        if (checkResult.rows.length > 0) {
            console.log('✅ Xác nhận: Cột image đã tồn tại trong bảng notifications');
            console.log(`   - Kiểu dữ liệu: ${checkResult.rows[0].data_type}`);
        } else {
            console.log('⚠️ Cảnh báo: Không tìm thấy cột image sau khi migration');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi khi chạy migration:', error.message);
        if (error.code === '42701') {
            console.log('ℹ️ Cột image đã tồn tại, không cần thêm lại.');
        } else {
            console.error('Chi tiết lỗi:', error);
        }
        process.exit(1);
    }
}

runMigration();

