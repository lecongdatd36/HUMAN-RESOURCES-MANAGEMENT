const pool = require('../db/pool');

// 🟢 Tạo session mới (QR sống 15 phút kể từ thời điểm tạo)
exports.create = async ({ session_code, session_type, is_manual = false, created_by = null, expire_minutes = 15 }) => {
  const result = await pool.query(
    `
    INSERT INTO attendance_sessions (session_code, session_type, expired_at, is_active, is_manual, created_by)
    VALUES ($1, $2, NOW() + interval '${expire_minutes} minutes', TRUE, $3, $4)
    RETURNING *;
    `,
    [session_code, session_type, is_manual, created_by]
  );
  return result.rows[0];
};

// 🟢 Lấy session đang hoạt động (theo loại)
exports.findActiveByType = async (type) => {
  const result = await pool.query(
    `
    SELECT * FROM attendance_sessions
    WHERE session_type = $1
      AND is_active = TRUE
      AND expired_at > NOW()
    ORDER BY id DESC LIMIT 1;
    `,
    [type]
  );
  return result.rows[0];
};

// 🟢 Vô hiệu hóa session cũ theo loại
exports.deactivateOld = async (type) => {
  await pool.query(
    `
    UPDATE attendance_sessions
    SET is_active = FALSE
    WHERE session_type = $1 AND is_active = TRUE;
    `,
    [type]
  );
};

// 🟢 Hủy session đã hết hạn
exports.deactivateExpired = async () => {
  await pool.query(`
    UPDATE attendance_sessions
    SET is_active = FALSE
    WHERE expired_at < NOW() AND is_active = TRUE;
  `);
};

// 🟢 Tìm session theo mã QR
exports.findByCode = async (code) => {
  const result = await pool.query(
    `SELECT * FROM attendance_sessions WHERE session_code = $1`,
    [code]
  );
  return result.rows[0];
};

// 🆕 Tạo QR thủ công cho admin (không vô hiệu hóa QR cũ)
exports.createManualSession = async ({ session_code, session_type, created_by, expire_minutes = 10 }) => {
  const result = await pool.query(
    `
    INSERT INTO attendance_sessions (session_code, session_type, expired_at, is_active, is_manual, created_by)
    VALUES ($1, $2, NOW() + interval '${expire_minutes} minutes', TRUE, TRUE, $3)
    RETURNING *;
    `,
    [session_code, session_type, created_by]
  );
  return result.rows[0];
};
