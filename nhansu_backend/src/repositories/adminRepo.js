const pool = require('../db/pool');

// 🟢 Lấy tất cả nhân viên (pending + approved)
exports.getAllEmployees = async () => {
  const result = await pool.query(`
    SELECT 
      e.id, 
      e.full_name, 
      e.phone, 
      e.email, 
      e.status, 
      e.join_date, 
      e.department_id,
      e.role,
      e.salary_grade_id,
      d.name AS department,
      sg.grade_name,
      sg.base_salary,
      CASE 
        WHEN e.role = 'ADMIN' THEN 'Quản trị viên'
        WHEN e.role = 'MANAGER' THEN 'Trưởng phòng'
        WHEN e.role = 'EMPLOYEE' THEN 'Nhân viên'
        ELSE 'Chưa xác định'
      END AS role_display
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    ORDER BY e.id DESC
  `);
  return result.rows;
};

// 🟢 Duyệt nhân viên
exports.approveEmployee = async (id, joinDate) => {
  // Nếu không truyền joinDate thì dùng NOW()
  const dateToSet = joinDate || new Date().toISOString().split('T')[0];

  await pool.query(`
    UPDATE employees 
    SET status = $1, join_date = $2
    WHERE id = $3
  `, ['approved', dateToSet, id]);
  return true;
};
// 🟡 Lấy danh sách nhân viên chờ duyệt
exports.getPendingEmployees = async () => {
  const result = await pool.query(`
    SELECT e.id, e.full_name, e.phone, e.email, d.name AS department
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.status = 'pending'
    ORDER BY e.id DESC
  `);
  return result.rows;
};
