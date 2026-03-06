const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const employeeRepo = require('../repositories/employeeRepo');
const ApiResponse = require('../utils/response');
require('dotenv').config();

// 🟢 1️⃣ Đăng ký nhân viên
exports.register = async (req, res) => {
  try {
    const { full_name, phone, email, password, department_id } = req.body;

    // Kiểm tra trùng số điện thoại
    const existing = await employeeRepo.findByPhone(phone);
    if (existing) {
      return ApiResponse.error(res, 'Số điện thoại đã tồn tại', 400, 'PHONE_EXISTS');
    }

    const hashed = await bcrypt.hash(password, 10);

    const newEmp = await employeeRepo.create({
      full_name,
      phone,
      email,
      password: hashed,
      department_id: department_id || null,
      image: null,
      join_date: null,  // ✅ Để NULL, admin sẽ set khi duyệt
    });

    return ApiResponse.success(res, newEmp, 'Đăng ký thành công, vui lòng chờ duyệt', 201);
  } catch (err) {
    console.error('❌ register:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 2️⃣ Đăng nhập nhân viên
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const emp = await employeeRepo.findByPhone(phone);
    if (!emp) {
      return ApiResponse.error(res, 'Không tìm thấy nhân viên', 400, 'EMPLOYEE_NOT_FOUND');
    }

    const match = await bcrypt.compare(password, emp.password);
    if (!match) {
      return ApiResponse.error(res, 'Sai mật khẩu', 400, 'INVALID_PASSWORD');
    }

    if (emp.status !== 'approved') {
      return ApiResponse.forbidden(res, 'Tài khoản chưa được duyệt bởi admin');
    }

    // 🆕 Thêm department_id và userType vào token
    const token = jwt.sign({
      id: emp.id,
      role: emp.role,
      department_id: emp.department_id,
      userType: 'EMPLOYEE' // Để phân biệt với ADMIN
    }, process.env.JWT_SECRET, { expiresIn: '7d' });

    return ApiResponse.success(res, {
      token,
      employee: {
        id: emp.id,
        name: emp.full_name,           // ✅ Thêm field 'name'
        full_name: emp.full_name,
        email: emp.email,
        phone: emp.phone,              // ✅ Thêm phone

        role: emp.role,
        department_id: emp.department_id,
        status: emp.status,            // ✅ Thêm status
        userType: 'EMPLOYEE'
      }
    }, 'Đăng nhập thành công');
  } catch (err) {
    console.error('❌ login:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 3️⃣ Xem hồ sơ cá nhân
exports.getProfile = async (req, res) => {
  try {
    console.log('🔍 [getProfile] req.user:', req.user);
    const employeeId = req.user.id;
    console.log('🔍 [getProfile] employeeId:', employeeId, 'type:', typeof employeeId);
    
    if (!employeeId) {
      console.error('❌ [getProfile] Không có employeeId trong token');
      return ApiResponse.error(res, 'Token không hợp lệ: thiếu thông tin nhân viên', 401, 'INVALID_TOKEN');
    }
    
    const emp = await employeeRepo.findById(employeeId);
    console.log('🔍 [getProfile] Found employee:', emp ? `ID: ${emp.id}, Name: ${emp.full_name}` : 'NULL');

    if (!emp) {
      console.error('❌ [getProfile] Không tìm thấy nhân viên với ID:', employeeId);
      return ApiResponse.error(res, 'Không tìm thấy nhân viên', 404, 'EMPLOYEE_NOT_FOUND');
    }

    // Trả về thông tin đầy đủ
    // Chuyển đổi role thành chức vụ
    const positionMap = {
      'EMPLOYEE': 'Nhân viên',
      'MANAGER': 'Trưởng phòng',
      'ADMIN': 'Quản trị viên'
    };

    return ApiResponse.success(res, {
      id: emp.id,
      name: emp.full_name,
      full_name: emp.full_name,
      email: emp.email,
      phone: emp.phone,
      address: emp.address,
      date_of_birth: emp.date_of_birth,
      gender: emp.gender,

      department_id: emp.department_id,
      department_name: emp.department_name || 'Chưa phân bộ phận',
      salary_grade_id: emp.salary_grade_id,
      salary_grade_name: emp.salary_grade_name || 'Chưa gán',
      join_date: emp.join_date,
      role: emp.role,
      position_name: positionMap[emp.role] || 'Chưa xác định',
      status: emp.status
    }, 'Lấy thông tin thành công');
  } catch (err) {
    console.error('❌ getProfile:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Cập nhật hồ sơ cá nhân (họ tên, email, địa chỉ, ngày sinh, giới tính, avatar)
exports.updateProfile = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { full_name, email, address, date_of_birth, gender, avatar } = req.body;

    // Validate email nếu có
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return ApiResponse.validationError(res, 'Email không hợp lệ', [
        { field: 'email', message: 'Invalid email format' }
      ]);
    }

    // Kiểm tra email trùng (nếu có email mới)
    if (email) {
      const existingEmail = await employeeRepo.findByEmail(email);
      if (existingEmail && existingEmail.id !== employeeId) {
        return ApiResponse.validationError(res, 'Email đã được sử dụng bởi tài khoản khác', [
          { field: 'email', message: 'Email already exists' }
        ]);
      }
    }

    // Xử lý avatar nếu có (base64)
    let avatarBuffer = null;
    if (avatar) {
      avatarBuffer = Buffer.from(avatar, 'base64');
    }

    // Validate date_of_birth format nếu có
    if (date_of_birth) {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date_of_birth)) {
        return ApiResponse.validationError(res, 'Định dạng ngày sinh không hợp lệ. Vui lòng dùng YYYY-MM-DD', [
          { field: 'date_of_birth', message: 'Invalid date format' }
        ]);
      }
    }

    // Cập nhật
    const updated = await employeeRepo.updateProfile(employeeId, {
      full_name,
      email,
      address,
      date_of_birth,
      gender,
      avatar: avatarBuffer,
    });

    return ApiResponse.success(res, { 
      employee_id: employeeId,
      employee: updated 
    }, 'Cập nhật hồ sơ thành công');
  } catch (err) {
    console.error('❌ updateProfile:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 5️⃣ Lấy ảnh đại diện
exports.getAvatar = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🖼️ [getAvatar] Request avatar for employee ID: ${id}`);
    
    const avatar = await employeeRepo.getAvatar(id);
    
    if (!avatar) {
      console.log(`ℹ️ [getAvatar] Không có ảnh cho employee ID: ${id}, trả về 204 No Content`);
      // Trả về 204 No Content thay vì 404 để Flutter app có thể xử lý gracefully
      res.status(204).setHeader('Content-Type', 'text/plain').end();
      return;
    }

    console.log(`✅ [getAvatar] Tìm thấy ảnh, size: ${avatar.length} bytes`);
    
    // Set headers để browser/mobile app có thể hiển thị ảnh
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache 1 giờ
    res.setHeader('Access-Control-Allow-Origin', '*'); // CORS
    res.send(avatar);
  } catch (err) {
    console.error('❌ getAvatar:', err);
    res.status(500).setHeader('Content-Type', 'application/json').json({ error: err.message });
  }
};

// 🆕 5.1 Upload ảnh đại diện (multipart/form-data)
exports.uploadAvatar = async (req, res) => {
  try {
    const id = req.user.id;
    const file = req.file;
    
    console.log(`📤 [uploadAvatar] Employee ID: ${id}, File: ${file ? `size: ${file.buffer?.length} bytes` : 'null'}`);
    
    if (!file || !file.buffer) {
      return res.status(400).json({ message: 'Vui lòng chọn file ảnh' });
    }

    console.log(`💾 [uploadAvatar] Đang lưu ảnh vào database...`);
    console.log(`🔍 [uploadAvatar] File buffer type: ${file.buffer?.constructor?.name}, size: ${file.buffer?.length} bytes`);
    
    // Đảm bảo buffer là Buffer instance
    const imageBuffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
    console.log(`🔍 [uploadAvatar] Converted buffer type: ${imageBuffer.constructor.name}, size: ${imageBuffer.length} bytes`);
    
    // Sử dụng hàm updateAvatar riêng để đảm bảo lưu đúng
    const updated = await employeeRepo.updateAvatar(id, imageBuffer);

    if (!updated) {
      return res.status(500).json({ message: 'Không thể lưu ảnh vào database' });
    }

    console.log(`✅ [uploadAvatar] Đã lưu ảnh thành công cho employee ID: ${id}`);
    
    // Kiểm tra lại xem ảnh đã được lưu chưa
    const checkAvatar = await employeeRepo.getAvatar(id);
    console.log(`🔍 [uploadAvatar] Kiểm tra lại: ${checkAvatar ? `Có ảnh (${checkAvatar.length} bytes)` : 'Không có ảnh'}`);

    if (!checkAvatar) {
      console.error(`❌ [uploadAvatar] CRITICAL: Ảnh không được lưu vào database sau khi update!`);
      return res.status(500).json({ message: 'Ảnh không được lưu vào database' });
    }

    res.json({ message: 'Tải ảnh thành công', employee: updated });
  } catch (err) {
    console.error('❌ uploadAvatar:', err);
    res.status(500).json({ error: err.message });
  }
};
// 🟢 6️⃣ Đổi mật khẩu nhân viên
exports.changePassword = async (req, res) => {
  try {
    const id = req.user.id;
    const { old_password, new_password } = req.body;

    // Kiểm tra đầu vào
    if (!old_password || !new_password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mật khẩu cũ và mới' });
    }

    // Lấy thông tin nhân viên
    const emp = await employeeRepo.findById(id);
    if (!emp) return res.status(404).json({ message: 'Không tìm thấy nhân viên' });

    // Kiểm tra mật khẩu cũ
    const match = await bcrypt.compare(old_password, emp.password);
    if (!match) return res.status(400).json({ message: 'Mật khẩu cũ không đúng' });

    // Hash mật khẩu mới
    const hashed = await bcrypt.hash(new_password, 10);

    // Cập nhật vào DB
    await employeeRepo.updatePassword(id, hashed);

    res.json({ message: 'Đổi mật khẩu thành công' });
  } catch (err) {
    console.error('❌ changePassword:', err);
    res.status(500).json({ error: err.message });
  }
};

// 🟢 Nhân viên xem bảng lương của chính họ
exports.getMyPayroll = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { month, year } = req.query;

    // Lấy tháng/năm hiện tại nếu không có query params
    const currentDate = new Date();
    const targetMonth = month || (currentDate.getMonth() + 1);
    const targetYear = year || currentDate.getFullYear();

    // Lấy bảng lương của nhân viên
    const payroll = await employeeRepo.getPayrollByEmployee(employeeId, targetMonth, targetYear);

    if (!payroll || payroll.length === 0) {
      return ApiResponse.success(res, [], `Chưa có bảng lương tháng ${targetMonth}/${targetYear}`);
    }

    return ApiResponse.success(res, payroll, 'Lấy bảng lương thành công');
  } catch (err) {
    console.error('❌ getMyPayroll:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};
