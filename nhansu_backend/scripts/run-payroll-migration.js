const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Kết nối database (dùng config từ pool.js)
const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'quanlynhansu',
    user: 'postgres',
    password: '10022004'
});

async function runMigration() {
    const client = await pool.connect();
    
    try {
        console.log('🔍 Đang kết nối database...');
        await client.query('SELECT NOW()');
        console.log('✅ Kết nối database thành công!\n');
        
        // Đọc file SQL
        const sqlFile = path.join(__dirname, '../sql/auto_add_payroll_columns.sql');
        const sql = fs.readFileSync(sqlFile, 'utf8');
        
        console.log('📝 Đang chạy migration...\n');
        
        // Chạy SQL script
        await client.query(sql);
        
        console.log('\n✅ Migration hoàn thành!');
        console.log('📊 Đang kiểm tra các cột trong bảng payrolls...\n');
        
        // Kiểm tra kết quả
        const result = await client.query(`
            SELECT 
                column_name AS "Tên cột",
                data_type AS "Kiểu dữ liệu",
                COALESCE(column_default, 'NULL') AS "Giá trị mặc định"
            FROM information_schema.columns
            WHERE table_name = 'payrolls'
            ORDER BY ordinal_position;
        `);
        
        console.log('📋 Danh sách các cột trong bảng payrolls:');
        console.log('─'.repeat(80));
        result.rows.forEach((row, index) => {
            console.log(`${(index + 1).toString().padStart(2, ' ')}. ${row['Tên cột'].padEnd(30)} | ${row['Kiểu dữ liệu'].padEnd(20)} | ${row['Giá trị mặc định']}`);
        });
        console.log('─'.repeat(80));
        console.log(`\n✅ Tổng cộng: ${result.rows.length} cột\n`);
        
        // Kiểm tra các cột mới
        const newColumns = [
            'gross_salary',
            'social_insurance',
            'health_insurance',
            'unemployment_insurance',
            'personal_income_tax',
            'net_salary',
            'normal_hours',
            'overtime_hours',
            'weekend_hours',
            'holiday_hours'
        ];
        
        const existingColumns = result.rows.map(r => r['Tên cột']);
        const missingColumns = newColumns.filter(col => !existingColumns.includes(col));
        
        if (missingColumns.length === 0) {
            console.log('✅ Tất cả các cột mới đã được thêm thành công!');
        } else {
            console.log('⚠️  Các cột chưa được thêm:');
            missingColumns.forEach(col => console.log(`   - ${col}`));
        }
        
    } catch (error) {
        console.error('❌ Lỗi khi chạy migration:', error.message);
        console.error(error);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

// Chạy migration
runMigration()
    .then(() => {
        console.log('\n🎉 Hoàn tất!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    });

