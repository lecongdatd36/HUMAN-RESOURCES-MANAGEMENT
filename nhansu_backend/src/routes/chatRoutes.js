const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const chatCtrl = require('../controllers/chatController');
const { verifyToken, verifyAnyRole } = require('../middlewares/authMiddleware');

// Cấu hình upload file/ảnh chat
const chatUploadDir = path.join(__dirname, '../../public/uploads/chat');
fs.mkdirSync(chatUploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, chatUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_]/g, '') || 'file';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${base}-${unique}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

/**
 * 💬 ROUTES CHO CHAT NỘI BỘ
 * Base URL: /api/chat
 * Tất cả routes yêu cầu token + role EMPLOYEE, MANAGER hoặc ADMIN
 */

// 🆕 Gửi tin nhắn
router.post('/send', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.sendMessage);

// 🆕 Upload file/ảnh chat
router.post(
  '/upload',
  verifyToken,
  verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'),
  upload.single('file'),
  chatCtrl.uploadAttachment
);

// 🆕 Lấy danh sách conversations
router.get('/conversations', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getConversations);

// 🆕 Lấy tin nhắn trong conversation
router.get('/messages/:conversation_id', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getMessages);

// 🆕 Đếm số tin nhắn chưa đọc
router.get('/unread-count', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getUnreadCount);

// 🆕 Lấy danh sách nhân viên để chat
router.get('/users', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getAvailableUsers);

// 🆕 Lấy danh sách phòng ban để chat (group chat)
router.get('/departments', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getAvailableDepartments);

// 🆕 Tạo hoặc lấy group chat theo phòng ban
router.post('/department-chat', verifyToken, verifyAnyRole('EMPLOYEE', 'MANAGER', 'ADMIN'), chatCtrl.getOrCreateDepartmentChat);

module.exports = router;



