const pool = require('../src/db/pool');

async function addAttendanceThisMonth() {
    const client = await pool.connect();
    
    try {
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
            console.log('⚠️  Không có nhân viên nào được duyệt. Vui lòng duyệt nhân viên trước.');
            return;
        }
        
        // Lấy tháng và năm hiện tại
        const now = new Date();
        const currentMonth = now.getMonth() + 1; // 1-12
        const currentYear = now.getFullYear();
        const today = now.getDate();
        
        // Chỉ thêm đến ngày 13
        const endDay = Math.min(13, today);
        
        console.log(`📅 Tháng hiện tại: ${currentMonth}/${currentYear}`);
        console.log(`📅 Sẽ thêm dữ liệu từ ngày 1 đến ngày ${endDay}\n`);
        
        let totalRecords = 0;
        let skippedRecords = 0;
        
        // Tối ưu: Tạo tất cả bản ghi trong 1 lần INSERT (batch insert)
        const recordsToInsert = [];
        
        for (const emp of employees) {
            console.log(`👤 Đang xử lý: ${emp.full_name} (ID: ${emp.id})`);
            
            for (let day = 1; day <= endDay; day++) {
                const workDate = new Date(currentYear, currentMonth - 1, day);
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
        
        console.log(`\n📝 Tổng cộng ${recordsToInsert.length} bản ghi cần thêm...`);
        console.log('🔍 Đang kiểm tra bản ghi đã tồn tại...\n');
        
        // Kiểm tra bản ghi đã tồn tại (batch check)
        if (recordsToInsert.length > 0) {
            const existingDates = await client.query(`
                SELECT employee_id, work_date 
                FROM attendance_records 
                WHERE (employee_id, work_date) IN (
                    ${recordsToInsert.map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2})`).join(', ')}
                )
            `, recordsToInsert.flatMap(r => [r.employee_id, r.work_date]));
            
            const existingSet = new Set(
                existingDates.rows.map(r => `${r.employee_id}-${r.work_date}`)
            );
            
            // Lọc bỏ các bản ghi đã tồn tại
            const newRecords = recordsToInsert.filter(r => 
                !existingSet.has(`${r.employee_id}-${r.work_date}`)
            );
            
            skippedRecords = recordsToInsert.length - newRecords.length;
            
            console.log(`   ✅ Cần thêm: ${newRecords.length} bản ghi`);
            console.log(`   ⏭️  Đã tồn tại: ${skippedRecords} bản ghi\n`);
            
            // Batch insert (chèn 100 bản ghi/lần để tránh quá tải)
            const batchSize = 100;
            for (let i = 0; i < newRecords.length; i += batchSize) {
                const batch = newRecords.slice(i, i + batchSize);
                
                const values = batch.map((r, idx) => {
                    const base = i * 9 + idx * 9;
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
                console.log(`   ✅ Đã thêm ${Math.min(i + batchSize, newRecords.length)}/${newRecords.length} bản ghi...`);
            }
        }
        
        console.log('='.repeat(60));
        console.log('📊 TỔNG KẾT:');
        console.log(`   ✅ Đã thêm: ${totalRecords} bản ghi chấm công`);
        console.log(`   ⏭️  Đã bỏ qua: ${skippedRecords} bản ghi (đã tồn tại)`);
        console.log(`   👥 Số nhân viên: ${employees.length}`);
        console.log(`   📅 Tháng: ${currentMonth}/${currentYear}`);
        console.log(`   📅 Ngày: 1 - ${endDay}`);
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
addAttendanceThisMonth()
    .then(() => {
        console.log('\n🎉 Hoàn tất!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    });

