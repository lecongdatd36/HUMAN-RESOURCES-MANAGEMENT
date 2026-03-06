const chatRepo = require('../repositories/chatRepo');
const ApiResponse = require('../utils/response');
const pool = require('../db/pool');
const path = require('path');

// 🆕 Gửi tin nhắn (hỗ trợ cả 1-1 và group chat)
exports.sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const role = (req.user.role || '').toString().toUpperCase();
    const senderType = req.user.userType || (role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE');
    const { receiver_id, conversation_id, message_text = '', message_type = 'TEXT', file_url = null } = req.body;

    if ((!message_text || message_text.trim() === '') && !file_url) {
      return ApiResponse.error(res, 'Cần nội dung hoặc file_url', 400);
    }

    const typeUpper = (message_type || 'TEXT').toString().toUpperCase();
    const allowedTypes = ['TEXT', 'IMAGE', 'FILE'];
    if (!allowedTypes.includes(typeUpper)) {
      return ApiResponse.error(res, 'message_type không hợp lệ', 400);
    }

    // Nếu có conversation_id → group chat
    if (conversation_id) {
      const message = await chatRepo.sendGroupMessage(
        conversation_id,
        senderId,
        message_text,
        typeUpper,
        file_url,
        senderType
      );
      return ApiResponse.success(res, message, 'Gửi tin nhắn thành công', 201);
    }

    // Nếu có receiver_id → 1-1 chat
    if (!receiver_id) {
      return ApiResponse.error(res, 'receiver_id hoặc conversation_id là bắt buộc', 400);
    }

    if (senderId === receiver_id) {
      return ApiResponse.error(res, 'Không thể gửi tin nhắn cho chính mình', 400);
    }

    // Receiver luôn là EMPLOYEE (vì chỉ có thể chat với nhân viên)
    const receiverType = 'EMPLOYEE';

    const message = await chatRepo.sendMessage(
      senderId,
      receiver_id,
      message_text,
      typeUpper,
      file_url,
      senderType,
      receiverType
    );

    return ApiResponse.success(res, message, 'Gửi tin nhắn thành công', 201);
  } catch (err) {
    console.error('❌ sendMessage:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Lấy danh sách conversations
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = (req.user.role || '').toString().toUpperCase();
    const userType = req.user.userType || (role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE');
    const userRole = req.user.role || 'EMPLOYEE';
    const userDepartmentId = req.user.department_id || null;
    
    const conversations = await chatRepo.getConversations(userId, userType, userRole, userDepartmentId);
    return ApiResponse.success(res, conversations, 'Lấy danh sách cuộc trò chuyện thành công');
  } catch (err) {
    console.error('❌ getConversations:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Lấy tin nhắn trong conversation
exports.getMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = (req.user.role || '').toString().toUpperCase();
    const userType = req.user.userType || (role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE');
    const { conversation_id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const messages = await chatRepo.getMessages(
      conversation_id,
      userId,
      parseInt(limit),
      parseInt(offset),
      userType
    );

    return ApiResponse.success(res, messages, 'Lấy tin nhắn thành công');
  } catch (err) {
    console.error('❌ getMessages:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Đếm số tin nhắn chưa đọc
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const userType = req.user.userType || (req.user.role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE');
    const count = await chatRepo.getUnreadCount(userId, userType);
    return ApiResponse.success(res, { unread_count: count }, 'Lấy số tin nhắn chưa đọc thành công');
  } catch (err) {
    console.error('❌ getUnreadCount:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Lấy danh sách nhân viên để chat
exports.getAvailableUsers = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role || 'EMPLOYEE';
    const userDepartmentId = req.user.department_id || null;
    
    const users = await chatRepo.getAvailableUsers(userId, userRole, userDepartmentId);
    return ApiResponse.success(res, users, 'Lấy danh sách nhân viên thành công');
  } catch (err) {
    console.error('❌ getAvailableUsers:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Lấy danh sách phòng ban để chat (group chat)
exports.getAvailableDepartments = async (req, res) => {
  try {
    const userRole = req.user.role || 'EMPLOYEE';
    const userDepartmentId = req.user.department_id || null;
    
    const departments = await chatRepo.getAvailableDepartments(userRole, userDepartmentId);
    return ApiResponse.success(res, departments, 'Lấy danh sách phòng ban thành công');
  } catch (err) {
    console.error('❌ getAvailableDepartments:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Tạo hoặc lấy group chat theo phòng ban
exports.getOrCreateDepartmentChat = async (req, res) => {
  try {
    const creatorId = req.user.id;
    const creatorType = req.user.userType || (req.user.role === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE');
    const { department_id } = req.body;
    
    if (!department_id) {
      return ApiResponse.error(res, 'department_id là bắt buộc', 400);
    }
    
    // Kiểm tra quyền: Manager và Employee chỉ có thể tạo group chat cho phòng ban của mình
    if (req.user.role !== 'ADMIN' && req.user.department_id !== department_id) {
      return ApiResponse.error(res, 'Bạn chỉ có thể chat với phòng ban của mình', 403);
    }
    
    const conversationId = await chatRepo.getOrCreateDepartmentGroupChat(
      department_id,
      creatorId,
      creatorType
    );
    
    // Lấy thông tin conversation
    const convResult = await pool.query(
      'SELECT * FROM conversations WHERE id = $1',
      [conversationId]
    );
    
    return ApiResponse.success(res, convResult.rows[0], 'Lấy group chat thành công');
  } catch (err) {
    console.error('❌ getOrCreateDepartmentChat:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🆕 Upload file/ảnh cho chat
exports.uploadAttachment = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return ApiResponse.error(res, 'Không có file đính kèm', 400);
    }

    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/chat/${file.filename}`;
    const messageType = file.mimetype && file.mimetype.startsWith('image/') ? 'IMAGE' : 'FILE';

    return ApiResponse.success(
      res,
      {
        file_url: fileUrl,
        file_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        message_type: messageType,
      },
      'Upload thành công',
      201
    );
  } catch (err) {
    console.error('❌ uploadAttachment:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};



