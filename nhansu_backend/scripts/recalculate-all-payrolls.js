// Script tính lại lương cho tất cả nhân viên trong tháng hiện tại
const pool = require('../src/db/pool');
const payrollRepo = require('../src/repositories/payrollRepo');

async function recalculateAllPayrolls() {
    try {
        console.log('🚀 Bắt đầu tính lại lương...\n');

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        // Lấy danh sách tất cả nhân viên đã được duyệt
        const employees = await pool.query(
            `SELECT id, full_name, email 
             FROM employees 
             WHERE status = 'approved' AND salary_grade_id IS NOT NULL
             ORDER BY id`
        );

        console.log(`📋 Tìm thấy ${employees.rows.length} nhân viên cần tính lương\n`);

        let successCount = 0;
        let errorCount = 0;

        for (const emp of employees.rows) {
            try {
                // Lấy summary chấm công
                const summaryResult = await pool.query(
                    `SELECT 
                        COUNT(*) FILTER (WHERE EXTRACT(HOUR FROM check_in) > 8 OR (EXTRACT(HOUR FROM check_in) = 8 AND EXTRACT(MINUTE FROM check_in) > 10)) as late_days,
                        COUNT(*) FILTER (WHERE work_type = 'OVERTIME') as ot_days,
                        COALESCE(SUM(total_hours), 0) as total_hours
                     FROM attendance_records
                     WHERE employee_id = $1 
                     AND EXTRACT(MONTH FROM work_date) = $2
                     AND EXTRACT(YEAR FROM work_date) = $3`,
                    [emp.id, currentMonth, currentYear]
                );

                const summary = summaryResult.rows[0];
                const summaryData = {
                    late_days: parseInt(summary.late_days) || 0,
                    ot_days: parseInt(summary.ot_days) || 0,
                    total_hours: parseFloat(summary.total_hours) || 0
                };

                // Tính lương
                await payrollRepo.createPayroll(emp.id, summaryData, currentMonth, currentYear);
                console.log(`   ✅ ${emp.full_name} (ID: ${emp.id})`);
                successCount++;
            } catch (error) {
                console.log(`   ❌ ${emp.full_name} (ID: ${emp.id}): ${error.message}`);
                errorCount++;
            }
        }

        console.log(`\n📊 Kết quả:`);
        console.log(`   ✅ Thành công: ${successCount}`);
        console.log(`   ❌ Lỗi: ${errorCount}`);

        // Kiểm tra lại dữ liệu
        const checkResult = await pool.query(
            `SELECT 
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE total_salary > 0) as has_salary,
                COUNT(*) FILTER (WHERE total_salary IS NULL OR total_salary = 0) as no_salary
             FROM payrolls
             WHERE month = $1 AND year = $2`,
            [currentMonth, currentYear]
        );

        const check = checkResult.rows[0];
        console.log(`\n📋 Kiểm tra bảng lương tháng ${currentMonth}/${currentYear}:`);
        console.log(`   Tổng số: ${check.total}`);
        console.log(`   Có lương: ${check.has_salary}`);
        console.log(`   Không có lương: ${check.no_salary}`);

        if (check.no_salary > 0) {
            console.log(`\n⚠️  Có ${check.no_salary} bảng lương chưa có số tiền. Kiểm tra lại dữ liệu chấm công và bậc lương.`);
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    }
}

recalculateAllPayrolls();

