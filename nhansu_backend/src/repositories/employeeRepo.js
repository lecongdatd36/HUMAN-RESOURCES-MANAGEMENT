const pool = require('../db/pool');


// 🟢 Tạo mới nhân viên (khi đăng ký)
exports.create = async (data) => {
  const {
    full_name,
    phone,
    email,
    password,
    department_id,
    image,
    join_date
  } = data;

  const result = await pool.query(
    `
    INSERT INTO employees 
      (full_name, phone, email, password, department_id, image, join_date, role, status, created_at)
    VALUES 
      ($1, $2, $3, $4, $5, $6, $7, 'EMPLOYEE', 'pending', NOW())
    RETURNING id, full_name, phone, email, status;
    `,
    [full_name, phone, email, password, department_id, image, join_date]
  );

  return result.rows[0];
};

// 🟢 Tìm theo số điện thoại
exports.findByPhone = async (phone) => {
  const res = await pool.query('SELECT * FROM employees WHERE phone = $1', [phone]);
  return res.rows[0];
};

// 🟢 Tìm theo email
exports.findByEmail = async (email) => {
  const res = await pool.query('SELECT * FROM employees WHERE email = $1', [email]);
  return res.rows[0];
};

// 🟢 Tìm theo ID
exports.findById = async (id) => {
  const result = await pool.query(`
    SELECT 
      e.id, e.full_name, e.phone, e.email, e.password, e.address, e.gender, e.date_of_birth,
      e.department_id, e.salary_grade_id,
      e.role, e.status, e.join_date,
      d.name AS department_name,
      sg.grade_name AS salary_grade_name
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE e.id = $1
  `, [id]);
  return result.rows[0];
};


// 🟢 Lấy danh sách nhân viên
exports.findAll = async () => {
  const result = await pool.query(`
    SELECT e.id, e.full_name, e.email, e.status, d.name AS department
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    ORDER BY e.id ASC
  `);
  return result.rows;
};

// 🟢 Lấy danh sách nhân viên chờ duyệt
exports.findPending = async () => {
  const result = await pool.query(`
    SELECT e.id, e.full_name, e.email, d.name AS department, e.status
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.status = 'pending'
    ORDER BY e.id ASC
  `);
  return result.rows;
};

// 🟢 Duyệt nhân viên
exports.approveEmployee = async (employee_id) => {
  await pool.query(`
    UPDATE employees 
    SET status = 'approved' 
    WHERE id = $1
  `, [employee_id]);
  return true;
};

// 🟢 Cập nhật hồ sơ nhân viên
exports.updateProfile = async (id, data) => {
  const { full_name, email, address, gender, date_of_birth, avatar } = data;

  // Xây dựng query động dựa trên các field có giá trị
  const updates = [];
  const params = [];
  let paramIndex = 1;

  if (full_name !== null && full_name !== undefined) {
    updates.push(`full_name = $${paramIndex}`);
    params.push(full_name);
    paramIndex++;
  }
  if (email !== null && email !== undefined) {
    updates.push(`email = $${paramIndex}`);
    params.push(email);
    paramIndex++;
  }
  if (address !== null && address !== undefined) {
    updates.push(`address = $${paramIndex}`);
    params.push(address);
    paramIndex++;
  }
  if (gender !== null && gender !== undefined) {
    updates.push(`gender = $${paramIndex}`);
    params.push(gender);
    paramIndex++;
  }
  if (date_of_birth !== null && date_of_birth !== undefined) {
    updates.push(`date_of_birth = $${paramIndex}::date`);
    params.push(date_of_birth);
    paramIndex++;
  }
  // Quan trọng: Nếu có avatar, luôn update (không dùng COALESCE)
  if (avatar !== null && avatar !== undefined) {
    // Đảm bảo avatar là Buffer
    const imageBuffer = Buffer.isBuffer(avatar) ? avatar : Buffer.from(avatar);
    console.log(`💾 [updateProfile] Updating image for employee ${id}, buffer size: ${imageBuffer.length} bytes, isBuffer: ${Buffer.isBuffer(imageBuffer)}`);
    updates.push(`image = $${paramIndex}::bytea`);
    params.push(imageBuffer);
    paramIndex++;
  }

  if (updates.length === 0) {
    // Không có gì để update, trả về thông tin hiện tại
    const result = await pool.query(`SELECT id, full_name, email, address, gender, date_of_birth, image FROM employees WHERE id = $1`, [id]);
    return result.rows[0];
  }

  params.push(id); // Thêm id vào cuối cho WHERE clause

  const query = `
    UPDATE employees
    SET ${updates.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING id, full_name, email, address, gender, date_of_birth, image;
  `;

  console.log(`🔍 [updateProfile] Query: ${query.replace(/\$\d+/g, '?')}`);
  console.log(`🔍 [updateProfile] Params count: ${params.length}, Image buffer: ${avatar ? `${avatar.length} bytes` : 'null'}`);

  const result = await pool.query(query, params);
  
  // Kiểm tra kết quả
  const updated = result.rows[0];
  if (updated && avatar) {
    console.log(`✅ [updateProfile] Updated employee ${id}, image size in DB: ${updated.image ? `${updated.image.length} bytes` : 'null'}`);
  }

  return updated;
};

// 🟢 Cập nhật chỉ ảnh đại diện (hàm riêng để đảm bảo lưu đúng)
exports.updateAvatar = async (id, imageBuffer) => {
  try {
    console.log(`💾 [updateAvatar] Updating avatar for employee ${id}, buffer size: ${imageBuffer.length} bytes`);
    console.log(`🔍 [updateAvatar] Buffer is Buffer: ${Buffer.isBuffer(imageBuffer)}`);
    console.log(`🔍 [updateAvatar] Buffer type: ${imageBuffer.constructor.name}`);
    
    // Kiểm tra employee có tồn tại không
    const checkEmp = await pool.query(`SELECT id FROM employees WHERE id = $1`, [id]);
    if (checkEmp.rows.length === 0) {
      console.error(`❌ [updateAvatar] Không tìm thấy employee với ID: ${id}`);
      return null;
    }
    console.log(`✅ [updateAvatar] Employee ${id} tồn tại`);
    
    // Sử dụng query đơn giản nhất, chỉ update image
    // PostgreSQL pg library tự động convert Buffer sang bytea
    const result = await pool.query(
      `UPDATE employees SET image = $1::bytea WHERE id = $2 RETURNING id`,
      [imageBuffer, id]
    );
    
    console.log(`🔍 [updateAvatar] Query executed, rows affected: ${result.rowCount}`);
    
    if (result.rows.length === 0) {
      console.error(`❌ [updateAvatar] UPDATE không ảnh hưởng đến row nào!`);
      return null;
    }
    
    // Kiểm tra lại ngay sau khi update
    const verifyResult = await pool.query(
      `SELECT id, image, LENGTH(image) as image_size FROM employees WHERE id = $1`,
      [id]
    );
    
    const verified = verifyResult.rows[0];
    if (verified && verified.image) {
      console.log(`✅ [updateAvatar] Đã lưu ảnh thành công, size trong DB: ${verified.image_size} bytes`);
      return { id: verified.id, image: verified.image };
    } else {
      console.error(`❌ [updateAvatar] Ảnh không được lưu! verified.image là null hoặc empty`);
      return null;
    }
  } catch (err) {
    console.error(`❌ [updateAvatar] Lỗi khi lưu ảnh:`, err);
    console.error(`❌ [updateAvatar] Error stack:`, err.stack);
    throw err;
  }
};

// 🟢 Lấy ảnh đại diện nhân viên
exports.getAvatar = async (id) => {
  const result = await pool.query(`SELECT image FROM employees WHERE id = $1`, [id]);
  const image = result.rows[0]?.image;
  console.log(`🔍 [getAvatar] Employee ID: ${id}, Image exists: ${image ? `Yes (${image.length} bytes)` : 'No'}`);
  return image;
};
// 🟢 Cập nhật mật khẩu nhân viên
exports.updatePassword = async (id, newPassword) => {
  await pool.query(
    `UPDATE employees SET password = $1 WHERE id = $2`,
    [newPassword, id]
  );
  return true;
};

// 🟢 Cập nhật role nhân viên (EMPLOYEE -> MANAGER)
exports.updateRole = async (id, role) => {
  const result = await pool.query(
    `UPDATE employees SET role = $1 WHERE id = $2 RETURNING id, full_name, role`,
    [role, id]
  );
  return result.rows[0];
};

// 🟢 Lấy danh sách nhân viên đã duyệt (để chọn làm manager)
exports.findApproved = async () => {
  const result = await pool.query(`
    SELECT e.id, e.full_name, e.email, d.name AS department
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.status = 'approved'
    ORDER BY e.full_name ASC
  `);
  return result.rows;
};

// 🟢 Cập nhật phòng ban và vai trò của nhân viên
exports.updateEmployee = async (id, data) => {
  const { department_id, role } = data;

  const result = await pool.query(
    `
    UPDATE employees
    SET 
      department_id = $1,
      role = $2
    WHERE id = $3
    RETURNING id, full_name, department_id, role;
    `,
    [department_id, role, id]
  );

  return result.rows[0];
};

// 🆕 Lấy tất cả nhân viên (cho trưởng phòng)
exports.getAllEmployees = async () => {
  const result = await pool.query(`
    SELECT 
      e.id, 
      e.full_name, 
      e.phone, 
      e.email, 
      e.department_id, 
      e.role, 
      e.status, 
      e.join_date,
      e.salary_grade_id,
      d.name AS department,
      sg.grade_name
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    ORDER BY e.full_name ASC
  `);
  return result.rows;
};

// 🆕 Lấy thông tin 1 nhân viên theo ID (cho trưởng phòng)
exports.getEmployeeById = async (id) => {
  const result = await pool.query(`
    SELECT 
      e.id, 
      e.full_name, 
      e.phone, 
      e.email, 
      e.department_id, 
      e.role, 
      e.status, 
      e.join_date,
      e.address,
      e.gender,
      e.date_of_birth,
      d.name AS department,
      CASE 
        WHEN d.manager_id = e.id THEN 'Trưởng phòng'
        ELSE 'Nhân viên'
      END AS role_display
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.id = $1
  `, [id]);
  return result.rows[0];
};

// 🟢 Lấy bảng lương của nhân viên theo tháng/năm
exports.getPayrollByEmployee = async (employeeId, month, year) => {
  const result = await pool.query(
    `
    SELECT 
      p.*,
      e.full_name,
      e.phone,
      d.name AS department_name,
      sg.grade_name,
      sg.base_salary,
      sg.coefficient
    FROM payrolls p
    JOIN employees e ON p.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE p.employee_id = $1
      AND p.month = $2
      AND p.year = $3
    ORDER BY p.month DESC
    `,
    [employeeId, month, year]
  );
  return result.rows;
};

// 🔥 Cập nhật phòng ban của nhân viên
exports.updateDepartment = async (employeeId, departmentId) => {
  const result = await pool.query(
    'UPDATE employees SET department_id = $1 WHERE id = $2 RETURNING *',
    [departmentId, employeeId]
  );
  return result.rows[0];
};

// 🔥 Cập nhật hồ sơ cá nhân
exports.updateProfile = async (employeeId, data) => {
  const { full_name, email, address, date_of_birth } = data;

  const result = await pool.query(
    `UPDATE employees 
     SET full_name = COALESCE($1, full_name),
         email = COALESCE($2, email),
         address = COALESCE($3, address),
         date_of_birth = COALESCE($4, date_of_birth)
     WHERE id = $5
     RETURNING *`,
    [full_name, email, address, date_of_birth, employeeId]
  );
  return result.rows[0];
};
