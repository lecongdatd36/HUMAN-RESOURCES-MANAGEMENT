const pool = require('../src/db/pool');

async function checkAndAddSample() {
    const client = await pool.connect();
    
    try {
        // Kiểm tra số lượng bản ghi hiện có
        const countResult = await client.query('SELECT COUNT(*) as count FROM attendance_records');
        const currentCount = parseInt(countResult.rows[0].count);
        
        console.log(`📊 Số bản ghi chấm công hiện có: ${currentCount}`);
        
        if (currentCount > 0) {
            console.log('✅ Đã có dữ liệu, không cần thêm mẫu.');
            return;
        }
        
        console.log('⚠️  Chưa có dữ liệu, đang thêm 10 bản ghi mẫu...\n');
        
        // Lấy 1 nhân viên đầu tiên (hoặc tất cả nếu có)
        const empResult = await client.query(`
            SELECT id, full_name FROM employees 
            WHERE status = 'approved' 
            LIMIT 1
        `);
        
        if (empResult.rows.length === 0) {
            console.log('❌ Không có nhân viên nào được duyệt!');
            return;
        }
        
        const emp = empResult.rows[0];
        console.log(`👤 Sử dụng nhân viên: ${emp.full_name} (ID: ${emp.id})\n`);
        
        // Tạo 10 bản ghi mẫu (5 ngày tháng 11, 5 ngày tháng 12)
        const now = new Date();
        const records = [];
        
        // Tháng 11: ngày 1-5 (thứ 2-6)
        for (let day = 1; day <= 5; day++) {
            const workDate = new Date(2024, 10, day); // Tháng 11 = index 10
            const dayOfWeek = workDate.getDay();
            if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                const checkIn = new Date(workDate);
                checkIn.setHours(7, 0, 0, 0);
                const checkOut = new Date(workDate);
                checkOut.setHours(17, 0, 0, 0);
                
                records.push({
                    employee_id: emp.id,
                    work_date: workDate.toISOString().split('T')[0],
                    check_in: checkIn.toISOString(),
                    check_out: checkOut.toISOString(),
                    total_hours: 8.0,
                    status: 'completed',
                    work_type: 'NORMAL',
                    check_in_method: 'AUTO'
                });
            }
        }
        
        // Tháng 12: ngày 1-5 (thứ 2-6)
        for (let day = 1; day <= 5; day++) {
            const workDate = new Date(2024, 11, day); // Tháng 12 = index 11
            const dayOfWeek = workDate.getDay();
            if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                const checkIn = new Date(workDate);
                checkIn.setHours(7, 0, 0, 0);
                const checkOut = new Date(workDate);
                checkOut.setHours(17, 0, 0, 0);
                
                records.push({
                    employee_id: emp.id,
                    work_date: workDate.toISOString().split('T')[0],
                    check_in: checkIn.toISOString(),
                    check_out: checkOut.toISOString(),
                    total_hours: 8.0,
                    status: 'completed',
                    work_type: 'NORMAL',
                    check_in_method: 'AUTO'
                });
            }
        }
        
        // Insert tất cả
        const values = records.map((r, idx) => {
            const base = idx * 9;
            return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
        }).join(', ');
        
        const params = records.flatMap(r => [
            r.employee_id, r.work_date, r.check_in, r.check_out,
            r.total_hours, r.status, r.work_type, r.check_in_method, null
        ]);
        
        await client.query(`
            INSERT INTO attendance_records (
                employee_id, work_date, check_in, check_out,
                total_hours, status, work_type, check_in_method, note
            ) VALUES ${values}
        `, params);
        
        console.log(`✅ Đã thêm ${records.length} bản ghi mẫu!`);
        console.log(`   📅 Tháng 11/2024: ${records.filter(r => r.work_date.startsWith('2024-11')).length} ngày`);
        console.log(`   📅 Tháng 12/2024: ${records.filter(r => r.work_date.startsWith('2024-12')).length} ngày`);
        console.log(`   ⏰ Giờ: 7:00 - 17:00`);
        
    } catch (error) {
        console.error('❌ Lỗi:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

checkAndAddSample()
    .then(() => {
        console.log('\n🎉 Hoàn tất!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    });

