const adminRepo = require('../repositories/adminRepo');
const { sendMail } = require('../utils/mailService');
const employeeRepo = require('../repositories/employeeRepo');
const salaryGradeRepo = require('../repositories/salaryGradeRepo');
const pool = require('../db/pool');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const ApiResponse = require('../utils/response');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("🧩 Dữ liệu nhận được:", email, password);

    const result = await pool.query("SELECT * FROM admins WHERE email = $1", [email]);
    console.log("🧩 Kết quả truy vấn:", result.rows);

    const admin = result.rows[0];
    if (!admin) {
      return ApiResponse.error(res, "Email không tồn tại", 400, 'ADMIN_NOT_FOUND');
    }

    const match = await bcrypt.compare(password, admin.password);
    if (!match) {
      return ApiResponse.error(res, "Sai mật khẩu", 400, 'INVALID_PASSWORD');
    }

    // 🆕 Thêm userType để phân biệt với EMPLOYEE/MANAGER
    const token = jwt.sign(
      { id: admin.id, role: "ADMIN", userType: "ADMIN" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return ApiResponse.success(res, {
      token,
      admin: { id: admin.id, email: admin.email, role: "ADMIN", userType: "ADMIN" }
    }, 'Đăng nhập admin thành công');
  } catch (err) {
    console.error("🔥 Lỗi chi tiết khi đăng nhập admin:", err);
    return ApiResponse.error(res, "Lỗi server khi đăng nhập admin", 500);
  }
};

// 🟢 Xem danh sách nhân viên
exports.getEmployees = async (req, res) => {
  try {
    const data = await adminRepo.getAllEmployees();
    return ApiResponse.success(res, data, 'Lấy danh sách nhân viên thành công');
  } catch (err) {
    console.error(err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Duyệt nhân viên
exports.approveEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    // ✅ Cập nhật trạng thái (join_date sẽ được DB tự động set)
    await adminRepo.approveEmployee(id);

    // ✅ Lấy lại thông tin nhân viên
    const emp = await employeeRepo.findById(id);
    if (!emp) {
      return ApiResponse.error(res, "Không tìm thấy nhân viên cần duyệt", 404);
    }

    // ✅ Gửi mail thông báo
    if (emp.email) {
      await sendMail(
        emp.email,
        "✅ Tài khoản nhân viên đã được duyệt",
        `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2 style="color:#0066cc;">Tài khoản của bạn đã được duyệt 🎉</h2>
          <p>Xin chào <b>${emp.full_name}</b>,</p>
          <p>Tài khoản của bạn tại <b>Hệ thống Quản lý Nhân Sự</b> đã được <b>duyệt thành công</b>.</p>
          <p>Bạn có thể đăng nhập và sử dụng ứng dụng ngay bây giờ.</p>
          <a href="http://localhost:5000/login"
            style="display:inline-block;margin-top:10px;padding:10px 15px;
            background:#0066cc;color:#fff;text-decoration:none;border-radius:5px;">
            Đăng nhập ngay
          </a>
          <br><br>
          <small style="font-size:12px;color:gray;">— Hệ thống Quản lý Nhân Sự —</small>
        </div>
        `
      );
      console.log(`📨 Đã gửi email duyệt đến: ${emp.email} (${emp.full_name})`);
    }

    return ApiResponse.success(
      res,
      { employee_id: id },
      "Duyệt nhân viên thành công và đã gửi email thông báo"
    );
  } catch (err) {
    console.error("❌ approveEmployee:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};
// 🟢 Cập nhật thông tin nhân viên (chỉ phòng ban)
exports.updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { department_id } = req.body;

    console.log('📝 Update employee request:', { id, department_id });

    // Convert empty string to null
    const deptId = department_id === '' || !department_id ? null : parseInt(department_id);

    console.log('📝 Converted values:', { deptId });

    // 🔥 KIỂM TRA: Nếu là MANAGER thì KHÔNG CHO đổi phòng
    const employeeCheck = await pool.query(
      'SELECT e.id, e.role, d.id as managing_dept_id, d.name as managing_dept_name FROM employees e LEFT JOIN departments d ON d.manager_id = e.id WHERE e.id = $1',
      [id]
    );

    if (employeeCheck.rows.length > 0) {
      const emp = employeeCheck.rows[0];

      // Nếu nhân viên đang là manager của 1 phòng nào đó
      if (emp.managing_dept_id) {
        // Và đang cố đổi sang phòng khác (không phải phòng đang quản lý)
        if (deptId !== emp.managing_dept_id) {
          return ApiResponse.error(
            res,
            `Không thể chuyển phòng! Nhân viên này đang là trưởng phòng "${emp.managing_dept_name}". Vui lòng bỏ chức vụ trưởng phòng trước khi chuyển phòng.`,
            400
          );
        }
      }
    }

    // Update employee - CHỈ CẬP NHẬT department_id
    await pool.query(
      'UPDATE employees SET department_id = $1 WHERE id = $2',
      [deptId, id]
    );

    console.log('✅ Update result: department_id updated');

    return ApiResponse.success(res, { employee_id: id }, 'Cập nhật phòng ban thành công');
  } catch (err) {
    console.error('❌ updateEmployee:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Lấy danh sách bậc lương
exports.getSalaryGrades = async (req, res) => {
  try {
    const grades = await salaryGradeRepo.getAllGrades();
    return ApiResponse.success(res, grades, 'Lấy danh sách bậc lương thành công');
  } catch (err) {
    console.error('❌ getSalaryGrades:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Gán bậc lương cho nhân viên
exports.assignSalaryGrade = async (req, res) => {
  try {
    const { employee_id, grade_id } = req.body;

    if (!employee_id || !grade_id) {
      return ApiResponse.error(res, 'Thiếu employee_id hoặc grade_id', 400);
    }

    // Cập nhật salary_grade_id cho nhân viên
    await pool.query(
      'UPDATE employees SET salary_grade_id = $1 WHERE id = $2',
      [grade_id, employee_id]
    );

    return ApiResponse.success(res, { employee_id, grade_id }, 'Gán bậc lương thành công');
  } catch (err) {
    console.error('❌ assignSalaryGrade:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Xoá nhân viên (xoá cứng - bao gồm cả dữ liệu liên quan)
exports.deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    // Kiểm tra nhân viên có tồn tại không
    const emp = await pool.query('SELECT full_name FROM employees WHERE id = $1', [id]);
    if (emp.rows.length === 0) {
      return ApiResponse.error(res, 'Không tìm thấy nhân viên', 404, 'EMPLOYEE_NOT_FOUND');
    }

    const employeeName = emp.rows[0].full_name;

    // Xoá theo thứ tự để tránh foreign key constraint
    // 1. Xoá bảng lương
    await pool.query('DELETE FROM payrolls WHERE employee_id = $1', [id]);

    // 2. Xoá bản ghi chấm công
    await pool.query('DELETE FROM attendance_records WHERE employee_id = $1', [id]);

    // 3. Cuối cùng xoá nhân viên
    await pool.query('DELETE FROM employees WHERE id = $1', [id]); return ApiResponse.success(
      res,
      { employee_id: id, employee_name: employeeName },
      `Đã xoá nhân viên "${employeeName}" và toàn bộ dữ liệu liên quan`
    );
  } catch (err) {
    console.error('❌ deleteEmployee:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

