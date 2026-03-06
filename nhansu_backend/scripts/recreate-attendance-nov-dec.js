const pool = require('../src/db/pool');

async function recreateAttendance() {
    const client = await pool.connect();
    
    try {
        console.log('🗑️  Đang xóa tất cả bản ghi chấm công cũ...');
        
        // Xóa tất cả bản ghi chấm công
        const deleteResult = await client.query('DELETE FROM attendance_records');
        console.log(`✅ Đã xóa ${deleteResult.rowCount} bản ghi chấm công cũ\n`);
        
        console.log('🔍 Đang lấy danh sách nhân viên đã được duyệt...');
        
        // Lấy tất cả nhân viên đã được duyệt
        const employeesResult = await client.query(`
            SELECT id, full_name, status 
            FROM employees 
            WHERE status = 'approved'
            ORDER BY id
        `);
        
        const employees = employeesResult.rows;
        console.log(`✅ Tìm thấy ${employees.length} nhân viên đã được duyệt\n`);
        
        if (employees.length === 0) {
            console.log('⚠️  Không có nhân viên nào được duyệt.');
            return;
        }
        
        // Tạo dữ liệu cho tháng 11 và 12 năm 2024, đến ngày 12
        const months = [
            { month: 11, year: 2024, endDay: 12 },
            { month: 12, year: 2024, endDay: 12 }
        ];
        
        let totalRecords = 0;
        const recordsToInsert = [];
        
        for (const { month, year, endDay } of months) {
            console.log(`\n📅 Đang tạo dữ liệu cho tháng ${month}/${year} (đến ngày ${endDay})...`);
            
            for (const emp of employees) {
                for (let day = 1; day <= endDay; day++) {
                    const workDate = new Date(year, month - 1, day);
                    const dayOfWeek = workDate.getDay(); // 0=CN, 1=T2, ..., 6=T7
                    
                    // Chỉ tạo chấm công cho thứ 2-6 (ngày làm việc)
                    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                        const workDateStr = workDate.toISOString().split('T')[0];
                        
                        // Tạo giờ check-in và check-out (theo quy định QR code: 7h - 17h)
                        const checkInTime = new Date(workDate);
                        checkInTime.setHours(7, 0, 0, 0); // 7:00 AM
                        
                        const checkOutTime = new Date(workDate);
                        checkOutTime.setHours(17, 0, 0, 0); // 17:00
                        
                        recordsToInsert.push({
                            employee_id: emp.id,
                            work_date: workDateStr,
                            check_in: checkInTime.toISOString(),
                            check_out: checkOutTime.toISOString(),
                            total_hours: 8.0,
                            status: 'completed',
                            work_type: 'NORMAL',
                            check_in_method: 'AUTO'
                        });
                    }
                }
            }
        }
        
        console.log(`\n📝 Tổng cộng ${recordsToInsert.length} bản ghi cần thêm...`);
        console.log('💾 Đang chèn vào database...\n');
        
        // Batch insert (chèn 100 bản ghi/lần)
        const batchSize = 100;
        for (let i = 0; i < recordsToInsert.length; i += batchSize) {
            const batch = recordsToInsert.slice(i, i + batchSize);
            
            const values = batch.map((r, idx) => {
                const base = idx * 9;
                return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9})`;
            }).join(', ');
            
            const params = batch.flatMap(r => [
                r.employee_id,
                r.work_date,
                r.check_in,
                r.check_out,
                r.total_hours,
                r.status,
                r.work_type,
                r.check_in_method,
                null // note
            ]);
            
            await client.query(`
                INSERT INTO attendance_records (
                    employee_id, work_date, check_in, check_out,
                    total_hours, status, work_type, check_in_method, note
                ) VALUES ${values}
            `, params);
            
            totalRecords += batch.length;
            console.log(`   ✅ Đã thêm ${Math.min(i + batchSize, recordsToInsert.length)}/${recordsToInsert.length} bản ghi...`);
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('📊 TỔNG KẾT:');
        console.log(`   ✅ Đã xóa: ${deleteResult.rowCount} bản ghi cũ`);
        console.log(`   ✅ Đã thêm: ${totalRecords} bản ghi mới`);
        console.log(`   👥 Số nhân viên: ${employees.length}`);
        console.log(`   📅 Tháng 11/2024: đến ngày 12`);
        console.log(`   📅 Tháng 12/2024: đến ngày 12`);
        console.log(`   ⏰ Giờ làm việc: 7:00 - 17:00 (theo QR code)`);
        console.log('='.repeat(60));
        
    } catch (error) {
        console.error('❌ Lỗi:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Chạy script
recreateAttendance()
    .then(() => {
        console.log('\n🎉 Hoàn tất!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    });

