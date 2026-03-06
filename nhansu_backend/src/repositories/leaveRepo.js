const pool = require('../db/pool');

/**
 * 📋 REPOSITORY CHO QUẢN LÝ NGHỈ PHÉP
 */

// 🟢 Tạo đơn nghỉ phép
exports.createLeaveRequest = async (employeeId, data) => {
  const { leave_type, start_date, end_date, reason } = data;
  
  // Tính số ngày nghỉ
  const start = new Date(start_date);
  const end = new Date(end_date);
  const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

  const result = await pool.query(
    `INSERT INTO leave_requests 
     (employee_id, leave_type, start_date, end_date, total_days, reason, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
     RETURNING *`,
    [employeeId, leave_type, start_date, end_date, totalDays, reason]
  );

  return result.rows[0];
};

// 🟢 Lấy đơn nghỉ phép của nhân viên
exports.getMyLeaveRequests = async (employeeId) => {
  const result = await pool.query(
    `SELECT 
      lr.*,
      e.full_name as employee_name,
      e.department_id,
      d.name as department_name,
      approver.full_name as approver_name
    FROM leave_requests lr
    LEFT JOIN employees e ON lr.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN employees approver ON lr.approved_by = approver.id
    WHERE lr.employee_id = $1
    ORDER BY lr.created_at DESC`,
    [employeeId]
  );

  return result.rows;
};

// 🟢 Lấy đơn nghỉ phép theo ID
exports.getLeaveRequestById = async (leaveId) => {
  const result = await pool.query(
    `SELECT 
      lr.*,
      e.full_name as employee_name,
      e.email as employee_email,
      e.phone as employee_phone,
      e.department_id,
      d.name as department_name,
      approver.full_name as approver_name
    FROM leave_requests lr
    LEFT JOIN employees e ON lr.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN employees approver ON lr.approved_by = approver.id
    WHERE lr.id = $1`,
    [leaveId]
  );

  return result.rows[0];
};

// 🟢 Lấy tất cả đơn nghỉ phép (cho Admin)
exports.getAllLeaveRequests = async (filters = {}) => {
  let query = `
    SELECT 
      lr.*,
      e.full_name as employee_name,
      e.email as employee_email,
      e.phone as employee_phone,
      e.department_id,
      d.name as department_name,
      approver.full_name as approver_name
    FROM leave_requests lr
    LEFT JOIN employees e ON lr.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN employees approver ON lr.approved_by = approver.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  // Filter theo status
  if (filters.status) {
    query += ` AND lr.status = $${paramIndex}`;
    params.push(filters.status);
    paramIndex++;
  }

  // Filter theo department_id
  if (filters.department_id) {
    query += ` AND e.department_id = $${paramIndex}`;
    params.push(filters.department_id);
    paramIndex++;
  }

  // Filter theo employee_id
  if (filters.employee_id) {
    query += ` AND lr.employee_id = $${paramIndex}`;
    params.push(filters.employee_id);
    paramIndex++;
  }

  query += ` ORDER BY lr.created_at DESC`;

  const result = await pool.query(query, params);
  return result.rows;
};

// 🟢 Lấy đơn nghỉ phép của nhân viên trong phòng (cho Manager)
exports.getDepartmentLeaveRequests = async (departmentId, filters = {}) => {
  let query = `
    SELECT 
      lr.*,
      e.full_name as employee_name,
      e.email as employee_email,
      e.phone as employee_phone,
      e.department_id,
      d.name as department_name,
      approver.full_name as approver_name
    FROM leave_requests lr
    LEFT JOIN employees e ON lr.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN employees approver ON lr.approved_by = approver.id
    WHERE e.department_id = $1
  `;
  const params = [departmentId];
  let paramIndex = 2;

  // Filter theo status
  if (filters.status) {
    query += ` AND lr.status = $${paramIndex}`;
    params.push(filters.status);
    paramIndex++;
  }

  query += ` ORDER BY lr.created_at DESC`;

  const result = await pool.query(query, params);
  return result.rows;
};

// 🟢 Duyệt đơn nghỉ phép
exports.approveLeaveRequest = async (leaveId, approvedBy, rejectionReason = null) => {
  const status = rejectionReason ? 'REJECTED' : 'APPROVED';
  
  // Kiểm tra xem approvedBy có tồn tại trong bảng employees không
  // Nếu không (ví dụ: Admin từ bảng admins), set approved_by = NULL
  let approvedByValue = null;
  if (approvedBy) {
    const checkResult = await pool.query(
      'SELECT id FROM employees WHERE id = $1',
      [approvedBy]
    );
    if (checkResult.rows.length > 0) {
      approvedByValue = approvedBy;
    }
    // Nếu không tìm thấy trong employees, approvedByValue sẽ là null
    // (Admin từ bảng admins sẽ không có trong employees)
  }
  
  const result = await pool.query(
    `UPDATE leave_requests 
     SET status = $1,
         approved_by = $2,
         approved_at = CURRENT_TIMESTAMP,
         rejection_reason = $3
     WHERE id = $4
     RETURNING *`,
    [status, approvedByValue, rejectionReason, leaveId]
  );

  return result.rows[0];
};

// 🟢 Hủy đơn nghỉ phép (chỉ nhân viên mới hủy được đơn của mình)
exports.cancelLeaveRequest = async (leaveId, employeeId) => {
  // Chỉ cho phép hủy nếu đơn đang ở trạng thái PENDING
  const result = await pool.query(
    `UPDATE leave_requests 
     SET status = 'CANCELLED'
     WHERE id = $1 AND employee_id = $2 AND status = 'PENDING'
     RETURNING *`,
    [leaveId, employeeId]
  );

  return result.rows[0];
};

// 🟢 Đếm số đơn nghỉ phép theo trạng thái
exports.countByStatus = async (filters = {}) => {
  let query = `
    SELECT 
      lr.status,
      COUNT(*) as count
    FROM leave_requests lr
    LEFT JOIN employees e ON lr.employee_id = e.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  // Filter theo department_id
  if (filters.department_id) {
    query += ` AND e.department_id = $${paramIndex}`;
    params.push(filters.department_id);
    paramIndex++;
  }

  query += ` GROUP BY lr.status`;

  const result = await pool.query(query, params);
  return result.rows;
};

