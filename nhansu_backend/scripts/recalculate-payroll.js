const pool = require('../src/db/pool');

async function recalculatePayroll() {
    try {
        console.log('🧮 Bắt đầu tính lại lương...');

        // 1️⃣ Xóa tất cả bảng lương cũ
        const deleteResult = await pool.query('DELETE FROM payrolls');
        console.log(`🗑️ Đã xóa ${deleteResult.rowCount} bản ghi lương cũ`);

        // 2️⃣ Lấy danh sách nhân viên đã được duyệt
        const employeesResult = await pool.query(`
      SELECT id, full_name, salary_rate, join_date 
      FROM employees 
      WHERE status = 'approved'
    `);
        const employees = employeesResult.rows;
        console.log(`👥 Tìm thấy ${employees.length} nhân viên đã được duyệt`);

        if (employees.length === 0) {
            console.log('⚠️ Không có nhân viên nào để tính lương');
            process.exit(0);
        }

        // 3️⃣ Tính lương cho từng nhân viên (tháng 11/2025)
        const month = 11;
        const year = 2025;
        let successCount = 0;

        for (const emp of employees) {
            try {
                // Lấy dữ liệu chấm công tháng 11/2025
                const attendanceResult = await pool.query(`
          SELECT
            COUNT(*) FILTER (WHERE note = 'Đi trễ') AS late_days,
            COUNT(*) FILTER (WHERE note = 'Làm thêm giờ') AS ot_days,
            COALESCE(SUM(total_hours), 0) AS total_hours
          FROM attendance_records
          WHERE employee_id = $1
            AND EXTRACT(MONTH FROM work_date) = $2
            AND EXTRACT(YEAR FROM work_date) = $3
        `, [emp.id, month, year]);

                const summary = attendanceResult.rows[0];

                // Nếu không có dữ liệu chấm công, tạo giá trị mặc định
                const totalHours = parseFloat(summary.total_hours) || 0;
                const lateDays = parseInt(summary.late_days) || 0;
                const otDays = parseInt(summary.ot_days) || 0;

                console.log(`\n📊 ${emp.full_name}:`);
                console.log(`   - Giờ làm: ${totalHours}`);
                console.log(`   - Đi trễ: ${lateDays} ngày`);
                console.log(`   - OT: ${otDays} ngày`);

                // Tính lương
                const salaryRate = emp.salary_rate || 20000;
                const joinDate = new Date(emp.join_date);
                const now = new Date();
                const years = (now - joinDate) / (1000 * 60 * 60 * 24 * 365);

                // Thưởng thâm niên
                let bonusRate = 0;
                if (years >= 1 && years < 3) bonusRate = 0.05;
                else if (years >= 3 && years < 5) bonusRate = 0.1;
                else if (years >= 5) bonusRate = 0.15;

                // Công thức tính lương MỚI
                const baseSalary = totalHours * salaryRate;
                const seniorityBonus = baseSalary * bonusRate;
                const otBonus = otDays * 50000;
                const latePenalty = lateDays * 20000;
                const totalSalary = baseSalary + seniorityBonus + otBonus - latePenalty;

                console.log(`   💰 Lương cơ bản: ${baseSalary.toLocaleString('vi-VN')} VND`);
                console.log(`   🎖️ Thưởng thâm niên (${(bonusRate * 100).toFixed(0)}%): ${seniorityBonus.toLocaleString('vi-VN')} VND`);
                console.log(`   ✅ Thưởng OT: ${otBonus.toLocaleString('vi-VN')} VND`);
                console.log(`   ❌ Phạt đi trễ: ${latePenalty.toLocaleString('vi-VN')} VND`);
                console.log(`   💵 TỔNG: ${totalSalary.toLocaleString('vi-VN')} VND`);

                // Lưu vào DB
                await pool.query(`
          INSERT INTO payrolls (
            employee_id, month, year, total_hours, late_days, ot_days, 
            base_salary, seniority_bonus, total_salary
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
                    emp.id,
                    month,
                    year,
                    totalHours,
                    lateDays,
                    otDays,
                    salaryRate,
                    seniorityBonus,
                    totalSalary
                ]);

                successCount++;
            } catch (err) {
                console.error(`❌ Lỗi khi tính lương cho ${emp.full_name}:`, err.message);
            }
        }

        console.log(`\n✅ Hoàn tất! Đã tính lương cho ${successCount}/${employees.length} nhân viên`);
        console.log('🎉 Bạn có thể vào trang Quản lý Lương để xem kết quả!');

        process.exit(0);
    } catch (err) {
        console.error('❌ Lỗi:', err);
        process.exit(1);
    }
}

recalculatePayroll();
