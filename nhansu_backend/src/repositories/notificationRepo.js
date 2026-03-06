const pool = require('../db/pool');

/**
 * NOTIFICATION REPOSITORY
 * Quản lý thông báo từ Admin và Manager
 */

// 📢 Tạo thông báo mới (7 CỘT - CÓ created_by_role và image)
exports.createNotification = async (data) => {
    const { title, content, type, created_by, created_by_role, department_id, image } = data;

    const result = await pool.query(
        `INSERT INTO notifications (title, content, type, created_by, created_by_role, department_id, image)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [title, content, type, created_by, created_by_role, department_id, image || null]
    );

    return result.rows[0];
};

// 📋 Lấy tất cả thông báo (Admin xem)
exports.getAllNotifications = async () => {
    const result = await pool.query(
        `SELECT 
      n.id,
      n.title,
      n.content,
      n.type,
      n.created_by,
      n.created_by_role,
      n.department_id,
      n.created_at,
      n.is_active,
      CASE WHEN n.image IS NOT NULL THEN true ELSE false END as has_image,
      d.name AS department_name
     FROM notifications n
     LEFT JOIN departments d ON n.department_id = d.id
     WHERE n.is_active = true
     ORDER BY n.created_at DESC`
    );

    return result.rows;
};

// 📋 Lấy thông báo cho 1 nhân viên (employee_id)
exports.getNotificationsForEmployee = async (employee_id) => {
    const result = await pool.query(
        `SELECT 
      n.id,
      n.title,
      n.content,
      n.type,
      n.created_at,
      CASE WHEN n.image IS NOT NULL THEN true ELSE false END as has_image,
      d.name AS department_name,
      CASE 
        WHEN nr.id IS NOT NULL THEN true
        ELSE false
      END AS is_read
     FROM notifications n
     LEFT JOIN departments d ON n.department_id = d.id
     LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.employee_id = $1
     LEFT JOIN employees e ON e.id = $1
     WHERE n.is_active = true
       AND (
         n.type = 'COMPANY'                    -- Thông báo toàn công ty
         OR 
         (n.type = 'DEPARTMENT' AND n.department_id = e.department_id)  -- Thông báo phòng ban
       )
     ORDER BY n.created_at DESC`,
        [employee_id]
    );

    return result.rows;
};

// 📋 Lấy thông báo của 1 phòng ban (Manager xem)
exports.getNotificationsByDepartment = async (department_id) => {
    const result = await pool.query(
        `SELECT 
      n.id,
      n.title,
      n.content,
      n.type,
      n.created_by,
      n.created_by_role,
      n.department_id,
      n.created_at,
      n.is_active,
      CASE WHEN n.image IS NOT NULL THEN true ELSE false END as has_image,
      d.name AS department_name
     FROM notifications n
     LEFT JOIN departments d ON n.department_id = d.id
     WHERE n.is_active = true
       AND (n.type = 'COMPANY' OR n.department_id = $1)
     ORDER BY n.created_at DESC`,
        [department_id]
    );

    return result.rows;
};

// ✅ Đánh dấu đã đọc
exports.markAsRead = async (notification_id, employee_id) => {
    const result = await pool.query(
        `INSERT INTO notification_reads (notification_id, employee_id)
     VALUES ($1, $2)
     ON CONFLICT (notification_id, employee_id) DO NOTHING
     RETURNING *`,
        [notification_id, employee_id]
    );

    return result.rows[0];
};

// 🔍 Lấy 1 thông báo theo ID
exports.getNotificationById = async (id) => {
    const result = await pool.query(
        `SELECT n.*, d.name AS department_name
     FROM notifications n
     LEFT JOIN departments d ON n.department_id = d.id
     WHERE n.id = $1`,
        [id]
    );

    return result.rows[0];
};

// ✏️ Cập nhật thông báo
exports.updateNotification = async (id, data) => {
    const { title, content, image } = data;
    
    let query = `UPDATE notifications SET `;
    const params = [];
    let paramIndex = 1;
    
    if (title !== undefined) {
        query += `title = $${paramIndex}, `;
        params.push(title);
        paramIndex++;
    }
    if (content !== undefined) {
        query += `content = $${paramIndex}, `;
        params.push(content);
        paramIndex++;
    }
    if (image !== undefined) {
        query += `image = $${paramIndex}::bytea, `;
        params.push(image);
        paramIndex++;
    }
    
    // Xóa dấu phẩy cuối
    query = query.slice(0, -2);
    query += ` WHERE id = $${paramIndex} RETURNING *`;
    params.push(id);
    
    const result = await pool.query(query, params);
    return result.rows[0];
};

// 🖼️ Lấy hình ảnh của thông báo
exports.getNotificationImage = async (id) => {
    const result = await pool.query(
        `SELECT image FROM notifications WHERE id = $1`,
        [id]
    );
    return result.rows[0]?.image || null;
};

// 🗑️ Xóa thông báo (soft delete)
exports.deleteNotification = async (id) => {
    const result = await pool.query(
        `UPDATE notifications
     SET is_active = false
     WHERE id = $1
     RETURNING *`,
        [id]
    );

    return result.rows[0];
};

// 📊 Đếm số thông báo chưa đọc của nhân viên
exports.getUnreadCount = async (employee_id) => {
    const result = await pool.query(
        `SELECT COUNT(*) AS unread_count
     FROM notifications n
     LEFT JOIN employees e ON e.id = $1
     LEFT JOIN notification_reads nr ON n.id = nr.notification_id AND nr.employee_id = $1
     WHERE n.is_active = true
       AND nr.id IS NULL  -- Chưa đọc
       AND (
         n.type = 'COMPANY'
         OR 
         (n.type = 'DEPARTMENT' AND n.department_id = e.department_id)
       )`,
        [employee_id]
    );

    return parseInt(result.rows[0].unread_count);
};

module.exports = exports;
