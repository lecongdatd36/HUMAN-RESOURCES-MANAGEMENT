// Script tạo dữ liệu mẫu để test trả lương
const bcrypt = require('bcrypt');
const pool = require('../src/db/pool');
const payrollRepo = require('../src/repositories/payrollRepo');
const fs = require('fs');
const path = require('path');

// Chạy migration SQL
async function runMigration() {
    try {
        console.log('🔧 Chạy migration SQL...');
        
        // Chạy từng câu lệnh SQL riêng biệt
        const migrations = [
            // 1. Thêm các cột mới
            `ALTER TABLE payrolls 
             ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'PENDING',
             ADD COLUMN IF NOT EXISTS payment_date DATE,
             ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
             ADD COLUMN IF NOT EXISTS payment_note TEXT,
             ADD COLUMN IF NOT EXISTS normal_salary DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS overtime_salary DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS weekend_salary DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS holiday_salary DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS late_penalty DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS manual_checkin_penalty DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS manual_checkout_penalty DECIMAL(15,2) DEFAULT 0,
             ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
             ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
            
            // 2. Tạo index
            `CREATE INDEX IF NOT EXISTS idx_payrolls_payment_status ON payrolls(payment_status)`,
            `CREATE INDEX IF NOT EXISTS idx_payrolls_month_year ON payrolls(month, year)`,
            `CREATE INDEX IF NOT EXISTS idx_payrolls_employee_month_year ON payrolls(employee_id, month, year)`,
            
            // 3. Tạo function
            `CREATE OR REPLACE FUNCTION update_payroll_updated_at()
             RETURNS TRIGGER AS $$
             BEGIN
               NEW.updated_at = CURRENT_TIMESTAMP;
               RETURN NEW;
             END;
             $$ LANGUAGE plpgsql`,
            
            // 4. Tạo trigger
            `DROP TRIGGER IF EXISTS trigger_update_payroll_updated_at ON payrolls`,
            `CREATE TRIGGER trigger_update_payroll_updated_at
             BEFORE UPDATE ON payrolls
             FOR EACH ROW
             EXECUTE FUNCTION update_payroll_updated_at()`,
            
            // 5. Cập nhật dữ liệu cũ
            `UPDATE payrolls SET payment_status = 'PENDING' WHERE payment_status IS NULL`
        ];
        
        for (const migration of migrations) {
            try {
                await pool.query(migration);
            } catch (err) {
                // Bỏ qua lỗi nếu đã tồn tại
                if (!err.message.includes('already exists') && 
                    !err.message.includes('duplicate') &&
                    !err.message.includes('does not exist')) {
                    // Chỉ log lỗi thực sự
                }
            }
        }
        console.log('   ✅ Migration hoàn thành!\n');
    } catch (err) {
        console.log(`   ⚠️  Lỗi migration: ${err.message}`);
        console.log('   💡 Bạn có thể chạy migration thủ công bằng file sql/payroll_payment_upgrade.sql\n');
    }
}

async function createSampleData() {
    try {
        console.log('🚀 Bắt đầu tạo dữ liệu mẫu...\n');
        
        // Chạy migration trước
        await runMigration();

        // 1. Tạo phòng ban
        console.log('📁 Tạo phòng ban...');
        const departments = [
            { name: 'Phòng Kỹ Thuật', description: 'Phòng ban phát triển công nghệ' },
            { name: 'Phòng Kinh Doanh', description: 'Phòng ban kinh doanh và marketing' },
            { name: 'Phòng Nhân Sự', description: 'Phòng ban quản lý nhân sự' },
            { name: 'Phòng Tài Chính', description: 'Phòng ban tài chính kế toán' }
        ];

        const deptIds = [];
        for (const dept of departments) {
            // Kiểm tra xem đã tồn tại chưa
            const existing = await pool.query(
                `SELECT id FROM departments WHERE name = $1`,
                [dept.name]
            );
            
            let deptId;
            if (existing.rows.length > 0) {
                deptId = existing.rows[0].id;
                // Cập nhật mô tả
                await pool.query(
                    `UPDATE departments SET description = $1 WHERE id = $2`,
                    [dept.description, deptId]
                );
            } else {
                const result = await pool.query(
                    `INSERT INTO departments (name, description, created_at)
                     VALUES ($1, $2, NOW())
                     RETURNING id`,
                    [dept.name, dept.description]
                );
                deptId = result.rows[0].id;
            }
            deptIds.push(deptId);
            console.log(`   ✅ ${dept.name} (ID: ${deptId})`);
        }

        // 2. Tạo bậc lương
        console.log('\n💰 Tạo bậc lương...');
        const salaryGrades = [
            { name: 'Bậc 1', base_salary: 8000000, coefficient: 1.0, allowance: 500000 },
            { name: 'Bậc 2', base_salary: 10000000, coefficient: 1.5, allowance: 800000 },
            { name: 'Bậc 3', base_salary: 12000000, coefficient: 2.0, allowance: 1000000 },
            { name: 'Bậc 4', base_salary: 15000000, coefficient: 2.5, allowance: 1500000 },
            { name: 'Bậc 5', base_salary: 20000000, coefficient: 3.0, allowance: 2000000 }
        ];

        const gradeIds = [];
        for (const grade of salaryGrades) {
            // Kiểm tra xem đã tồn tại chưa
            const existing = await pool.query(
                `SELECT id FROM salary_grades WHERE grade_name = $1`,
                [grade.name]
            );
            
            let gradeId;
            if (existing.rows.length > 0) {
                gradeId = existing.rows[0].id;
                // Cập nhật
                await pool.query(
                    `UPDATE salary_grades 
                     SET base_salary = $1, coefficient = $2, allowance = $3 
                     WHERE id = $4`,
                    [grade.base_salary, grade.coefficient, grade.allowance, gradeId]
                );
            } else {
                const result = await pool.query(
                    `INSERT INTO salary_grades (grade_name, base_salary, coefficient, allowance, created_at)
                     VALUES ($1, $2, $3, $4, NOW())
                     RETURNING id`,
                    [grade.name, grade.base_salary, grade.coefficient, grade.allowance]
                );
                gradeId = result.rows[0].id;
            }
            gradeIds.push(gradeId);
            console.log(`   ✅ ${grade.name}: ${grade.base_salary.toLocaleString('vi-VN')} VNĐ × ${grade.coefficient}`);
        }

        // 3. Tạo nhân viên
        console.log('\n👥 Tạo nhân viên...');
        const employees = [
            {
                full_name: 'Nguyễn Văn An',
                email: 'nguyenvanan@example.com',
                phone: '0912345678',
                department_id: deptIds[0],
                salary_grade_id: gradeIds[2],
                role: 'EMPLOYEE',
                join_date: '2022-01-15'
            },
            {
                full_name: 'Trần Thị Bình',
                email: 'tranthibinh@example.com',
                phone: '0912345679',
                department_id: deptIds[0],
                salary_grade_id: gradeIds[3],
                role: 'EMPLOYEE',
                join_date: '2021-06-10'
            },
            {
                full_name: 'Lê Văn Cường',
                email: 'levancuong@example.com',
                phone: '0912345680',
                department_id: deptIds[1],
                salary_grade_id: gradeIds[1],
                role: 'EMPLOYEE',
                join_date: '2023-03-20'
            },
            {
                full_name: 'Phạm Thị Dung',
                email: 'phamthidung@example.com',
                phone: '0912345681',
                department_id: deptIds[1],
                salary_grade_id: gradeIds[2],
                role: 'EMPLOYEE',
                join_date: '2022-09-05'
            },
            {
                full_name: 'Hoàng Văn Em',
                email: 'hoangvanem@example.com',
                phone: '0912345682',
                department_id: deptIds[2],
                salary_grade_id: gradeIds[4],
                role: 'MANAGER',
                join_date: '2020-01-10'
            },
            {
                full_name: 'Vũ Thị Phương',
                email: 'vuthiphuong@example.com',
                phone: '0912345683',
                department_id: deptIds[3],
                salary_grade_id: gradeIds[3],
                role: 'EMPLOYEE',
                join_date: '2021-11-15'
            }
        ];

        const employeeIds = [];
        const hashedPassword = await bcrypt.hash('123456', 10);

        for (const emp of employees) {
            // Kiểm tra xem đã tồn tại chưa
            const existing = await pool.query(
                `SELECT id FROM employees WHERE email = $1`,
                [emp.email]
            );
            
            let empId;
            if (existing.rows.length > 0) {
                empId = existing.rows[0].id;
                // Cập nhật
                await pool.query(
                    `UPDATE employees 
                     SET full_name = $1, phone = $2, department_id = $3, salary_grade_id = $4, role = $5, status = 'approved'
                     WHERE id = $6`,
                    [emp.full_name, emp.phone, emp.department_id, emp.salary_grade_id, emp.role, empId]
                );
            } else {
                const result = await pool.query(
                    `INSERT INTO employees 
                     (full_name, email, phone, department_id, salary_grade_id, role, password, join_date, status, created_at)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'approved', NOW())
                     RETURNING id`,
                    [emp.full_name, emp.email, emp.phone, emp.department_id, emp.salary_grade_id, emp.role, hashedPassword, emp.join_date]
                );
                empId = result.rows[0].id;
            }
            employeeIds.push(empId);
            console.log(`   ✅ ${emp.full_name} (${emp.email}) - ${emp.role}`);
        }

        // 4. Tạo dữ liệu chấm công cho tháng hiện tại
        console.log('\n⏰ Tạo dữ liệu chấm công...');
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();
        const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();

        // Xóa dữ liệu chấm công cũ của tháng này
        await pool.query(
            `DELETE FROM attendance_records 
             WHERE EXTRACT(MONTH FROM work_date) = $1 
             AND EXTRACT(YEAR FROM work_date) = $2`,
            [currentMonth, currentYear]
        );

        // Tạo chấm công cho mỗi nhân viên
        for (let i = 0; i < employeeIds.length; i++) {
            const empId = employeeIds[i];
            let workDays = 0;
            let lateDays = 0;
            let otDays = 0;
            let weekendDays = 0;
            let holidayDays = 0;

            // Tạo chấm công cho các ngày trong tháng (chỉ thứ 2-6)
            for (let day = 1; day <= daysInMonth; day++) {
                const workDate = new Date(currentYear, currentMonth - 1, day);
                const dayOfWeek = workDate.getDay(); // 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7

                // Chỉ tạo chấm công cho thứ 2-6 (1-5)
                if (dayOfWeek >= 1 && dayOfWeek <= 5) {
                    let workType = 'NORMAL';
                    let totalHours = 8;
                    let checkInTime = new Date(workDate);
                    checkInTime.setHours(8, 0, 0, 0);
                    let checkOutTime = new Date(workDate);
                    checkOutTime.setHours(17, 0, 0, 0);
                    let checkInMethod = 'AUTO';
                    let status = 'completed';

                    // Một số ngày đi trễ (10%)
                    if (Math.random() < 0.1 && workDays > 0) {
                        checkInTime.setHours(8, 15, 0, 0);
                        lateDays++;
                    }

                    // Một số ngày làm thêm giờ (15%)
                    if (Math.random() < 0.15 && workDays > 5) {
                        workType = 'OVERTIME';
                        totalHours = 10;
                        checkOutTime.setHours(19, 0, 0, 0);
                        otDays++;
                    }

                    // Một số ngày cuối tuần (nếu có)
                    if (dayOfWeek === 6 && Math.random() < 0.3) {
                        workType = 'WEEKEND';
                        weekendDays++;
                    }

                    // Một số ngày lễ (ngẫu nhiên)
                    if (Math.random() < 0.05 && workDays > 10) {
                        workType = 'HOLIDAY';
                        holidayDays++;
                    }

                    // Một số ngày quên check-in thủ công (5%)
                    if (Math.random() < 0.05) {
                        checkInMethod = 'MANUAL';
                    }

                    await pool.query(
                        `INSERT INTO attendance_records 
                         (employee_id, work_date, work_type, total_hours, check_in, check_out, check_in_method, status, created_at)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
                        [empId, workDate.toISOString().split('T')[0], workType, totalHours, checkInTime, checkOutTime, checkInMethod, status]
                    );
                    workDays++;
                }
            }

            console.log(`   ✅ Nhân viên ID ${empId}: ${workDays} ngày công, ${lateDays} ngày trễ, ${otDays} ngày OT`);
        }

        // 5. Tính lương cho tất cả nhân viên
        console.log('\n💰 Tính lương cho tháng ' + currentMonth + '/' + currentYear + '...');
        
        // Xóa payroll cũ của tháng này
        await pool.query(
            `DELETE FROM payrolls 
             WHERE month = $1 AND year = $2`,
            [currentMonth, currentYear]
        );

        for (const empId of employeeIds) {
            try {
                // Lấy summary chấm công (format theo yêu cầu của payrollRepo)
                const summaryResult = await pool.query(
                    `SELECT 
                        COUNT(*) FILTER (WHERE EXTRACT(HOUR FROM check_in) > 8 OR (EXTRACT(HOUR FROM check_in) = 8 AND EXTRACT(MINUTE FROM check_in) > 10)) as late_days,
                        COUNT(*) FILTER (WHERE work_type = 'OVERTIME') as ot_days,
                        COALESCE(SUM(total_hours), 0) as total_hours
                     FROM attendance_records
                     WHERE employee_id = $1 
                     AND EXTRACT(MONTH FROM work_date) = $2
                     AND EXTRACT(YEAR FROM work_date) = $3`,
                    [empId, currentMonth, currentYear]
                );

                const summary = summaryResult.rows[0];
                const summaryData = {
                    late_days: parseInt(summary.late_days) || 0,
                    ot_days: parseInt(summary.ot_days) || 0,
                    total_hours: parseFloat(summary.total_hours) || 0
                };

                // Tính lương
                await payrollRepo.createPayroll(empId, summaryData, currentMonth, currentYear);
                console.log(`   ✅ Đã tính lương cho nhân viên ID ${empId}`);
            } catch (error) {
                console.log(`   ⚠️  Lỗi tính lương cho nhân viên ID ${empId}: ${error.message}`);
            }
        }

        // 6. Hiển thị thống kê
        console.log('\n📊 Thống kê dữ liệu mẫu:');
        const stats = await pool.query(
            `SELECT 
                (SELECT COUNT(*) FROM departments) as total_departments,
                (SELECT COUNT(*) FROM salary_grades) as total_grades,
                (SELECT COUNT(*) FROM employees WHERE status = 'approved') as total_employees,
                (SELECT COUNT(*) FROM attendance_records 
                 WHERE EXTRACT(MONTH FROM work_date) = $1 
                 AND EXTRACT(YEAR FROM work_date) = $2) as total_attendance,
                (SELECT COUNT(*) FROM payrolls 
                 WHERE month = $1 AND year = $2) as total_payrolls`,
            [currentMonth, currentYear]
        );

        const stat = stats.rows[0];
        console.log(`   📁 Phòng ban: ${stat.total_departments}`);
        console.log(`   💰 Bậc lương: ${stat.total_grades}`);
        console.log(`   👥 Nhân viên: ${stat.total_employees}`);
        console.log(`   ⏰ Chấm công: ${stat.total_attendance} bản ghi`);
        console.log(`   💵 Bảng lương: ${stat.total_payrolls}`);

        console.log('\n✅ Hoàn thành tạo dữ liệu mẫu!');
        console.log('\n📝 Thông tin đăng nhập nhân viên:');
        console.log('   Email: bất kỳ email nào trong danh sách trên');
        console.log('   Password: 123456');
        console.log('\n💡 Bạn có thể vào trang Admin để xem và trả lương cho các nhân viên!');

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    }
}

createSampleData();

