const pool = require('../db/pool');

// 🆕 Tạo hoặc lấy conversation ID cho chat 1-1
// user1Type và user2Type: 'ADMIN' hoặc 'EMPLOYEE'
exports.getOrCreateConversation = async (user1Id, user2Id, user1Type = 'EMPLOYEE', user2Type = 'EMPLOYEE') => {
  // Tạo conversation_id (sắp xếp ID để đảm bảo unique)
  const conversationId = user1Id < user2Id 
    ? `${user1Id}_${user2Id}` 
    : `${user2Id}_${user1Id}`;

  // Kiểm tra conversation đã tồn tại chưa
  const existing = await pool.query(
    'SELECT id FROM conversations WHERE id = $1',
    [conversationId]
  );

  if (existing.rows.length === 0) {
    // Tạo conversation mới
    await pool.query(
      `INSERT INTO conversations (id, type, created_at, updated_at)
       VALUES ($1, 'DIRECT', NOW(), NOW())`,
      [conversationId]
    );

    // Thêm participants - chỉ thêm nếu là EMPLOYEE (không phải ADMIN)
    // Vì admin không có trong bảng employees
    const participants = [];
    if (user1Type !== 'ADMIN') {
      participants.push([conversationId, user1Id]);
    }
    if (user2Type !== 'ADMIN') {
      participants.push([conversationId, user2Id]);
    }
    
    if (participants.length > 0) {
      // Tạo query động dựa trên số lượng participants
      const values = participants.map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2}, NOW())`).join(', ');
      const params = participants.flat();
      
      await pool.query(
        `INSERT INTO conversation_participants (conversation_id, employee_id, joined_at)
         VALUES ${values}
         ON CONFLICT (conversation_id, employee_id) DO NOTHING`,
        params
      );
    }
  } else {
    // Nếu conversation đã tồn tại, đảm bảo participants được thêm (nếu chưa có)
    if (user1Type !== 'ADMIN') {
      await pool.query(
        `INSERT INTO conversation_participants (conversation_id, employee_id, joined_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (conversation_id, employee_id) DO NOTHING`,
        [conversationId, user1Id]
      );
    }
    if (user2Type !== 'ADMIN') {
      await pool.query(
        `INSERT INTO conversation_participants (conversation_id, employee_id, joined_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (conversation_id, employee_id) DO NOTHING`,
        [conversationId, user2Id]
      );
    }
  }

  return conversationId;
};

// 🆕 Gửi tin nhắn
// senderType và receiverType: 'ADMIN' hoặc 'EMPLOYEE'
exports.sendMessage = async (senderId, receiverId, messageText, messageType = 'TEXT', fileUrl = null, senderType = 'EMPLOYEE', receiverType = 'EMPLOYEE') => {
  // Tạo hoặc lấy conversation
  const conversationId = await exports.getOrCreateConversation(senderId, receiverId, senderType, receiverType);

  // Chèn tin nhắn
  const result = await pool.query(
    `INSERT INTO messages 
     (sender_id, receiver_id, conversation_id, message_text, message_type, file_url, is_read, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
     RETURNING *`,
    [senderId, receiverId, conversationId, messageText, messageType, fileUrl]
  );

  // Cập nhật updated_at của conversation
  await pool.query(
    'UPDATE conversations SET updated_at = NOW() WHERE id = $1',
    [conversationId]
  );

  return result.rows[0];
};

// 🆕 Lấy danh sách conversations của user
// userType: 'ADMIN' hoặc 'EMPLOYEE'
// userRole: 'ADMIN', 'MANAGER', 'EMPLOYEE'
// userDepartmentId: department_id của user (null nếu ADMIN)
exports.getConversations = async (userId, userType = 'EMPLOYEE', userRole = 'EMPLOYEE', userDepartmentId = null) => {
  let result;
  
  if (userType === 'ADMIN') {
    // Admin: xem tất cả conversations (1-1 và group tất cả phòng ban)
    result = await pool.query(
      `SELECT DISTINCT
        c.id as conversation_id,
        c.type,
        c.name,
        c.updated_at,
        (
          SELECT CASE 
            WHEN message_type = 'IMAGE' THEN '[Ảnh]'
            WHEN message_type = 'FILE' THEN '[Tệp]'
            ELSE message_text 
          END
          FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message,
        (
          SELECT created_at 
          FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message_at,
        (
          SELECT COUNT(*)::int 
          FROM messages 
          WHERE conversation_id = c.id 
            AND (receiver_id = $1 OR (receiver_id IS NULL AND conversation_id = c.id))
            AND is_read = false
        ) as unread_count,
        -- Lấy thông tin người chat (cho chat 1-1) - receiver luôn là employee
        CASE
          WHEN c.type = 'DIRECT' THEN COALESCE(
            (SELECT m.sender_id FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != $1 LIMIT 1),
            (SELECT m.receiver_id FROM messages m WHERE m.conversation_id = c.id AND m.receiver_id != $1 LIMIT 1)
          )
          ELSE NULL
        END as other_user_id,
        CASE
          WHEN c.type = 'DIRECT' THEN COALESCE(
            (SELECT COALESCE(e.full_name, a.email)
             FROM messages m
             LEFT JOIN employees e ON e.id = m.sender_id
             LEFT JOIN admins a ON a.id = m.sender_id
             WHERE m.conversation_id = c.id AND m.sender_id != $1
             LIMIT 1),
            (SELECT COALESCE(e.full_name, a.email)
             FROM messages m
             LEFT JOIN employees e ON e.id = m.receiver_id
             LEFT JOIN admins a ON a.id = m.receiver_id
             WHERE m.conversation_id = c.id AND m.receiver_id != $1
             LIMIT 1)
          )
          ELSE c.name
        END as display_name
      FROM conversations c
      WHERE c.id IN (
        SELECT DISTINCT conversation_id 
        FROM messages 
        WHERE sender_id = $1 OR receiver_id = $1 OR (receiver_id IS NULL AND conversation_id LIKE 'group_%')
      )
      ORDER BY c.updated_at DESC`,
      [userId]
    );
  } else {
    // Employee/Manager: tìm qua conversation_participants (chỉ conversations của phòng ban mình)
    result = await pool.query(
      `SELECT DISTINCT
        c.id as conversation_id,
        c.type,
        c.name,
        c.updated_at,
        (
          SELECT CASE 
            WHEN message_type = 'IMAGE' THEN '[Ảnh]'
            WHEN message_type = 'FILE' THEN '[Tệp]'
            ELSE message_text 
          END
          FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message,
        (
          SELECT created_at 
          FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as last_message_at,
        (
          SELECT COUNT(*)::int 
          FROM messages 
          WHERE conversation_id = c.id 
            AND (receiver_id = $1 OR (receiver_id IS NULL AND conversation_id = c.id))
            AND is_read = false
        ) as unread_count,
        -- Lấy thông tin người chat (cho chat 1-1)
        CASE 
          WHEN c.type = 'DIRECT' THEN COALESCE(
            -- Ưu tiên tìm người khác trong participants
            (SELECT e.id FROM employees e
             JOIN conversation_participants cp ON cp.employee_id = e.id
             WHERE cp.conversation_id = c.id AND e.id != $1
             LIMIT 1),
            -- Fallback: lấy sender từ messages nếu admin không có trong participants
            (SELECT m.sender_id
             FROM messages m
             WHERE m.conversation_id = c.id AND m.sender_id != $1
             LIMIT 1)
          )
          ELSE NULL
        END as other_user_id,
        CASE 
          WHEN c.type = 'DIRECT' THEN COALESCE(
            -- Nếu đối tác là employee (có trong participants)
            (SELECT e.full_name FROM employees e
             JOIN conversation_participants cp ON cp.employee_id = e.id
             WHERE cp.conversation_id = c.id AND e.id != $1
             LIMIT 1),
            -- Fallback: tên/ email admin khi đối tác là admin
            (SELECT COALESCE(e.full_name, a.email)
             FROM messages m
             LEFT JOIN employees e ON e.id = m.sender_id
             LEFT JOIN admins a ON a.id = m.sender_id
             WHERE m.conversation_id = c.id AND m.sender_id != $1
             LIMIT 1)
          )
          ELSE c.name
        END as display_name
      FROM conversations c
      JOIN conversation_participants cp ON cp.conversation_id = c.id
      WHERE cp.employee_id = $1
      ORDER BY c.updated_at DESC`,
      [userId]
    );
  }

  return result.rows;
};

// 🆕 Lấy tin nhắn trong conversation
// userType: 'ADMIN' hoặc 'EMPLOYEE'
exports.getMessages = async (conversationId, userId, limit = 50, offset = 0, userType = 'EMPLOYEE') => {
  // Kiểm tra quyền xem conversation
  const userTypeUpper = (userType || '').toString().toUpperCase();
  // Admin được phép xem tất cả conversation
  if (userTypeUpper !== 'ADMIN') {
    // Employee: kiểm tra qua conversation_participants
    const participantCheck = await pool.query(
      'SELECT id FROM conversation_participants WHERE conversation_id = $1 AND employee_id = $2',
      [conversationId, userId]
    );
    if (participantCheck.rows.length === 0) {
      throw new Error('Bạn không có quyền xem cuộc trò chuyện này');
    }
  }

  // Lấy tin nhắn - hỗ trợ cả admin và employee
  const result = await pool.query(
    `SELECT 
      m.id,
      m.sender_id,
      m.receiver_id,
      m.conversation_id,
      m.message_text,
      m.message_type,
      m.file_url,
      m.is_read,
      m.read_at,
      m.created_at,
      COALESCE(e.full_name, a.email) as sender_name,
      COALESCE(e.image, NULL) as sender_avatar
    FROM messages m
    LEFT JOIN employees e ON e.id = m.sender_id
    LEFT JOIN admins a ON a.id = m.sender_id
    WHERE m.conversation_id = $1
    ORDER BY m.created_at DESC
    LIMIT $2 OFFSET $3`,
    [conversationId, limit, offset]
  );

  // Đánh dấu đã đọc các tin nhắn
  // Nếu là group chat (receiver_id = NULL), đánh dấu tất cả tin nhắn trong conversation
  // Nếu là 1-1 chat, chỉ đánh dấu tin nhắn gửi cho user này
  const convCheck = await pool.query(
    'SELECT type FROM conversations WHERE id = $1',
    [conversationId]
  );
  
  if (convCheck.rows.length > 0 && convCheck.rows[0].type === 'GROUP') {
    // Group chat: đánh dấu tất cả tin nhắn trong conversation (trừ tin nhắn của chính mình)
    await pool.query(
      `UPDATE messages 
       SET is_read = true, read_at = NOW()
       WHERE conversation_id = $1 
         AND sender_id != $2
         AND is_read = false`,
      [conversationId, userId]
    );
  } else {
    // 1-1 chat: chỉ đánh dấu tin nhắn gửi cho user này
    await pool.query(
      `UPDATE messages 
       SET is_read = true, read_at = NOW()
       WHERE conversation_id = $1 
         AND receiver_id = $2 
         AND is_read = false`,
      [conversationId, userId]
    );
  }

  // Cập nhật last_read_at (chỉ cho employee)
  if (userType !== 'ADMIN') {
    await pool.query(
      `UPDATE conversation_participants 
       SET last_read_at = NOW()
       WHERE conversation_id = $1 AND employee_id = $2`,
      [conversationId, userId]
    );
  }

  return result.rows.reverse(); // Đảo ngược để tin nhắn cũ ở trên, mới ở dưới
};

// 🆕 Đếm số tin nhắn chưa đọc (hỗ trợ cả 1-1 và group chat)
exports.getUnreadCount = async (userId, userType = 'EMPLOYEE') => {
  let result;
  
  if (userType === 'ADMIN') {
    // Admin: đếm tin nhắn gửi cho admin (1-1) hoặc trong group chat mà admin tham gia
    result = await pool.query(
      `SELECT COUNT(*) as count
       FROM messages m
       WHERE (m.receiver_id = $1 OR (m.receiver_id IS NULL AND m.conversation_id IN (
         SELECT DISTINCT conversation_id 
         FROM messages 
         WHERE sender_id = $1 OR receiver_id = $1
       )))
       AND m.sender_id != $1
       AND m.is_read = false`,
      [userId]
    );
  } else {
    // Employee/Manager: đếm tin nhắn gửi cho user (1-1) hoặc trong group chat mà user tham gia
    result = await pool.query(
      `SELECT COUNT(*) as count
       FROM messages m
       WHERE (m.receiver_id = $1 OR (m.receiver_id IS NULL AND m.conversation_id IN (
         SELECT conversation_id 
         FROM conversation_participants 
         WHERE employee_id = $1
       )))
       AND m.sender_id != $1
       AND m.is_read = false`,
      [userId]
    );
  }

  return parseInt(result.rows[0].count) || 0;
};

// 🆕 Lấy danh sách nhân viên để chat (trừ chính mình)
// userRole: 'ADMIN', 'MANAGER', 'EMPLOYEE'
// userDepartmentId: department_id của user (null nếu ADMIN)
exports.getAvailableUsers = async (currentUserId, userRole = 'EMPLOYEE', userDepartmentId = null) => {
  let query;
  let params;
  
  if (userRole === 'ADMIN') {
    // Admin: xem tất cả nhân viên
    query = `SELECT 
      e.id,
      e.full_name,
      e.email,
      e.phone,
      e.image as avatar,
      e.role,
      e.department_id,
      d.name as department_name
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.id != $1 
      AND e.status = 'approved'
    ORDER BY d.name ASC, e.full_name ASC`;
    params = [currentUserId];
  } else {
    // Manager và Employee: chỉ xem nhân viên cùng phòng ban
    query = `SELECT 
      e.id,
      e.full_name,
      e.email,
      e.phone,
      e.image as avatar,
      e.role,
      e.department_id,
      d.name as department_name
    FROM employees e
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE e.id != $1 
      AND e.department_id = $2
      AND e.status = 'approved'
    ORDER BY e.full_name ASC`;
    params = [currentUserId, userDepartmentId];
  }
  
  const result = await pool.query(query, params);
  return result.rows;
};

// 🆕 Lấy danh sách phòng ban để chat (group chat)
// userRole: 'ADMIN', 'MANAGER', 'EMPLOYEE'
// userDepartmentId: department_id của user (null nếu ADMIN)
exports.getAvailableDepartments = async (userRole = 'EMPLOYEE', userDepartmentId = null) => {
  let query;
  let params;
  
  if (userRole === 'ADMIN') {
    // Admin: xem tất cả phòng ban
    query = `SELECT 
      d.id,
      d.name,
      COUNT(e.id) as member_count
    FROM departments d
    LEFT JOIN employees e ON e.department_id = d.id AND e.status = 'approved'
    GROUP BY d.id, d.name
    HAVING COUNT(e.id) > 0
    ORDER BY d.name ASC`;
    params = [];
  } else {
    // Manager và Employee: chỉ xem phòng ban của mình
    query = `SELECT 
      d.id,
      d.name,
      COUNT(e.id) as member_count
    FROM departments d
    LEFT JOIN employees e ON e.department_id = d.id AND e.status = 'approved'
    WHERE d.id = $1
    GROUP BY d.id, d.name
    HAVING COUNT(e.id) > 0`;
    params = [userDepartmentId];
  }
  
  const result = await pool.query(query, params);
  return result.rows;
};

// 🆕 Tạo hoặc lấy group chat theo phòng ban
exports.getOrCreateDepartmentGroupChat = async (departmentId, creatorId, creatorType = 'EMPLOYEE') => {
  const conversationId = `group_dept_${departmentId}`;
  
  // Kiểm tra conversation đã tồn tại chưa
  const existing = await pool.query(
    'SELECT id FROM conversations WHERE id = $1',
    [conversationId]
  );
  
  if (existing.rows.length === 0) {
    // Tạo conversation mới
    await pool.query(
      `INSERT INTO conversations (id, type, name, created_at, updated_at)
       VALUES ($1, 'GROUP', (SELECT name FROM departments WHERE id = $2), NOW(), NOW())`,
      [conversationId, departmentId]
    );
    
    // Thêm tất cả nhân viên trong phòng ban vào participants
    await pool.query(
      `INSERT INTO conversation_participants (conversation_id, employee_id, joined_at)
       SELECT $1, e.id, NOW()
       FROM employees e
       WHERE e.department_id = $2 AND e.status = 'approved'
       ON CONFLICT (conversation_id, employee_id) DO NOTHING`,
      [conversationId, departmentId]
    );
  }
  
  return conversationId;
};

// 🆕 Gửi tin nhắn vào group chat
exports.sendGroupMessage = async (conversationId, senderId, messageText, messageType = 'TEXT', fileUrl = null, senderType = 'EMPLOYEE') => {
  // Kiểm tra conversation là GROUP
  const convCheck = await pool.query(
    'SELECT type FROM conversations WHERE id = $1',
    [conversationId]
  );
  
  if (convCheck.rows.length === 0) {
    throw new Error('Conversation không tồn tại');
  }
  
  if (convCheck.rows[0].type !== 'GROUP') {
    throw new Error('Đây không phải group chat');
  }
  
  // Chèn tin nhắn (receiver_id = NULL cho group chat)
  const result = await pool.query(
    `INSERT INTO messages 
     (sender_id, receiver_id, conversation_id, message_text, message_type, file_url, is_read, created_at)
     VALUES ($1, NULL, $2, $3, $4, $5, false, NOW())
     RETURNING *`,
    [senderId, conversationId, messageText, messageType, fileUrl]
  );
  
  // Cập nhật updated_at của conversation
  await pool.query(
    'UPDATE conversations SET updated_at = NOW() WHERE id = $1',
    [conversationId]
  );
  
  return result.rows[0];
};



