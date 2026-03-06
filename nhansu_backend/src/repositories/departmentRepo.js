const pool = require('../db/pool');

// 🟢 Lấy danh sách phòng ban (kèm tên manager)
exports.getAll = async () => {
  const result = await pool.query(`
    SELECT 
      d.id,
      d.name,
      d.description,
      d.manager_id,
      e.full_name as manager_name
    FROM departments d
    LEFT JOIN employees e ON d.manager_id = e.id
    ORDER BY d.id ASC
  `);
  return result.rows;
};

// 🟢 Thêm phòng ban
exports.create = async (name, description) => {
  const result = await pool.query(
    'INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING *',
    [name, description]
  );
  return result.rows[0];
};

// 🟢 Sửa phòng ban
exports.update = async (id, name, description) => {
  const result = await pool.query(
    'UPDATE departments SET name=$1, description=$2 WHERE id=$3 RETURNING *',
    [name, description, id]
  );
  return result.rows[0];
};

// 🟢 Xóa phòng ban
exports.remove = async (id) => {
  await pool.query('DELETE FROM departments WHERE id=$1', [id]);
  return true;
};

// 🟢 Chỉ định trưởng phòng
exports.assignManager = async (departmentId, managerId) => {
  const result = await pool.query(
    'UPDATE departments SET manager_id=$1 WHERE id=$2 RETURNING *',
    [managerId, departmentId]
  );
  return result.rows[0];
};

// 🟢 Lấy phòng ban theo ID
exports.getById = async (id) => {
  const result = await pool.query('SELECT * FROM departments WHERE id=$1', [id]);
  return result.rows[0];
};

// 🟢 Lấy phòng ban theo manager
exports.getByManagerId = async (managerId) => {
  const result = await pool.query(
    'SELECT * FROM departments WHERE manager_id=$1',
    [managerId]
  );
  return result.rows[0];
};
