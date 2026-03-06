// Script kiểm tra những ngày không có check-in hoặc check-out
const pool = require('../src/db/pool');

async function checkMissingAttendance() {
    try {
        console.log('🔍 Kiểm tra những ngày không có check-in/check-out...\n');

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        // Lấy danh sách nhân viên
        const employees = await pool.query(
            `SELECT id, full_name, email 
             FROM employees 
             WHERE status = 'approved'
             ORDER BY id`
        );

        console.log(`📋 Kiểm tra cho tháng ${currentMonth}/${currentYear}\n`);

        for (const emp of employees.rows) {
            // Tính số ngày làm việc trong tháng (thứ 2-6)
            const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
            let workingDaysInMonth = 0;
            const workingDates = [];
            
            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(currentYear, currentMonth - 1, day);
                const dayOfWeek = date.getDay();
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    workingDaysInMonth++;
                    workingDates.push(date.toISOString().split('T')[0]);
                }
            }

            // Lấy danh sách ngày đã chấm công
            const attendanceResult = await pool.query(
                `SELECT work_date, check_in, check_out, status, work_type
                 FROM attendance_records
                 WHERE employee_id = $1 
                 AND EXTRACT(MONTH FROM work_date) = $2
                 AND EXTRACT(YEAR FROM work_date) = $3
                 ORDER BY work_date`,
                [emp.id, currentMonth, currentYear]
            );

            const attendanceDates = attendanceResult.rows.map(r => r.work_date.toISOString().split('T')[0]);
            const missingCheckInDays = workingDates.filter(d => !attendanceDates.includes(d));

            // Kiểm tra ngày có check-in nhưng không có check-out
            const missingCheckOutDays = attendanceResult.rows.filter(r => 
                r.check_in && (!r.check_out || r.status === 'working' || r.status === 'absent')
            );

            if (missingCheckInDays.length > 0 || missingCheckOutDays.length > 0) {
                console.log(`👤 ${emp.full_name} (ID: ${emp.id}):`);
                
                if (missingCheckInDays.length > 0) {
                    console.log(`   ❌ Không có check-in: ${missingCheckInDays.length} ngày`);
                    console.log(`      Ngày: ${missingCheckInDays.join(', ')}`);
                    console.log(`      Phạt: ${missingCheckInDays.length * 50000} ₫ (50k/ngày)`);
                }
                
                if (missingCheckOutDays.length > 0) {
                    console.log(`   ⚠️  Không có check-out: ${missingCheckOutDays.length} ngày`);
                    const dates = missingCheckOutDays.map(r => r.work_date.toISOString().split('T')[0]);
                    console.log(`      Ngày: ${dates.join(', ')}`);
                    console.log(`      Phạt: ${missingCheckOutDays.length * 30000} ₫ (30k/ngày)`);
                }
                
                console.log('');
            }
        }

        // Tổng kết
        const summary = await pool.query(
            `SELECT 
                COUNT(DISTINCT employee_id) as total_employees,
                SUM(CASE WHEN manual_checkin_penalty > 0 THEN 1 ELSE 0 END) as employees_with_checkin_penalty,
                SUM(CASE WHEN manual_checkout_penalty > 0 THEN 1 ELSE 0 END) as employees_with_checkout_penalty,
                SUM(manual_checkin_penalty) as total_checkin_penalty,
                SUM(manual_checkout_penalty) as total_checkout_penalty
             FROM payrolls
             WHERE month = $1 AND year = $2`,
            [currentMonth, currentYear]
        );

        const stat = summary.rows[0];
        console.log('📊 Tổng kết phạt:');
        console.log(`   Tổng số nhân viên: ${stat.total_employees}`);
        console.log(`   Nhân viên bị phạt check-in: ${stat.employees_with_checkin_penalty}`);
        console.log(`   Nhân viên bị phạt check-out: ${stat.employees_with_checkout_penalty}`);
        console.log(`   Tổng phạt check-in: ${parseInt(stat.total_checkin_penalty || 0).toLocaleString('vi-VN')} ₫`);
        console.log(`   Tổng phạt check-out: ${parseInt(stat.total_checkout_penalty || 0).toLocaleString('vi-VN')} ₫`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    }
}

checkMissingAttendance();

