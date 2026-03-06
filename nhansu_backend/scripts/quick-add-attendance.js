const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'quanlynhansu',
    user: 'postgres',
    password: '10022004'
});

async function quickAdd() {
    const client = await pool.connect();
    try {
        // Check count
        const count = await client.query('SELECT COUNT(*) as c FROM attendance_records');
        console.log('📊 Hiện có:', count.rows[0].c, 'bản ghi');
        
        if (parseInt(count.rows[0].c) > 0) {
            console.log('✅ Đã có dữ liệu rồi!');
            return;
        }
        
        // Get employee
        const emp = await client.query("SELECT id FROM employees WHERE status='approved' LIMIT 1");
        if (emp.rows.length === 0) {
            console.log('❌ Không có nhân viên!');
            return;
        }
        
        const empId = emp.rows[0].id;
        console.log('👤 Nhân viên ID:', empId);
        console.log('💾 Đang thêm 10 bản ghi...\n');
        
        // Add 10 records (5 days Nov + 5 days Dec)
        const records = [];
        for (let m = 11; m <= 12; m++) {
            for (let d = 1; d <= 5; d++) {
                const dt = new Date(2024, m - 1, d);
                if (dt.getDay() >= 1 && dt.getDay() <= 5) {
                    const ci = new Date(dt);
                    ci.setHours(7, 0, 0, 0);
                    const co = new Date(dt);
                    co.setHours(17, 0, 0, 0);
                    records.push({
                        empId,
                        date: dt.toISOString().split('T')[0],
                        ci: ci.toISOString(),
                        co: co.toISOString()
                    });
                }
            }
        }
        
        // Insert all at once
        const values = records.map((r, i) => 
            `($${i*4+1}, $${i*4+2}, $${i*4+3}, $${i*4+4}, 8.0, 'completed', 'NORMAL', 'AUTO', NULL)`
        ).join(', ');
        
        const params = records.flatMap(r => [r.empId, r.date, r.ci, r.co]);
        
        await client.query(`
            INSERT INTO attendance_records 
            (employee_id, work_date, check_in, check_out, total_hours, status, work_type, check_in_method, note)
            VALUES ${values}
        `, params);
        
        console.log(`✅ Đã thêm ${records.length} bản ghi!`);
        console.log('   ⏰ Giờ: 7:00 - 17:00');
        
    } catch (e) {
        console.error('❌ Lỗi:', e.message);
    } finally {
        client.release();
        await pool.end();
    }
}

quickAdd().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });

