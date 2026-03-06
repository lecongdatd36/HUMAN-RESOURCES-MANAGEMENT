const jwt = require('jsonwebtoken');
require('dotenv').config();

// ✅ Xác thực JWT token
exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: 'Thiếu token' });
  const token = authHeader.split(' ')[1];

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token không hợp lệ' });
    req.user = user;
    next();
  });
};

// ✅ Kiểm tra role cụ thể (single role)
exports.verifyRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role)
      return res.status(403).json({ message: `Yêu cầu quyền ${role}` });
    next();
  };
};

// 🆕 Kiểm tra nhiều roles (dùng cho routes chung Admin + Manager)
exports.verifyAnyRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Yêu cầu một trong các quyền: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
};

// 🆕 Kiểm tra là Trưởng phòng (có manager_id trong token)
exports.verifyManager = (req, res, next) => {
  if (!req.user || req.user.role !== 'MANAGER') {
    return res.status(403).json({ message: 'Yêu cầu quyền Trưởng phòng' });
  }

  // Lưu department_id của trưởng phòng vào req
  req.managerDepartmentId = req.user.department_id;
  next();
};

// 🆕 Kiểm tra Admin
exports.verifyAdmin = (req, res, next) => {
  // Hỗ trợ cả 2 trường hợp:
  // 1. Token mới: userType === 'ADMIN'
  // 2. Token cũ: role === 'ADMIN'
  if (!req.user || (req.user.userType !== 'ADMIN' && req.user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Yêu cầu quyền Admin' });
  }
  next();
};
