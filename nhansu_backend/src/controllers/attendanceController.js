const sessionRepo = require('../repositories/attendanceSessionRepo');
const attendanceRepo = require('../repositories/attendanceRepo');
const ApiResponse = require('../utils/response');

// 🟢 API: Lấy mã QR hiện tại (cho app quét)
exports.getCurrentQR = async (req, res) => {
    try {
        const { type } = req.query; // 'IN' hoặc 'OUT'
        const session = await sessionRepo.findActiveByType(type);
        if (!session) {
            return ApiResponse.notFound(res, 'Hiện không có mã QR hợp lệ');
        }

        return ApiResponse.success(res, {
            qr_code: session.session_code,
            expired_at: session.expired_at,
            type: session.session_type,
            example_scan: `${process.env.BASE_URL}/api/attendance/scan/${session.session_code}`
        }, 'Lấy mã QR thành công');
    } catch (err) {
        return ApiResponse.error(res, err.message, 500);
    }
};

// 🟢 API: Nhân viên quét mã QR
exports.scanQR = async (req, res) => {
    try {
        const { code } = req.params;
        const employeeId = req.user.id;

        const session = await sessionRepo.findByCode(code);
        if (!session || !session.is_active || session.expired_at < new Date()) {
            return ApiResponse.error(res, 'Mã QR đã hết hạn hoặc không hợp lệ', 400, 'INVALID_QR');
        }

        let record;
        if (session.session_type === 'IN') {
            record = await attendanceRepo.checkIn(employeeId, session);
        } else {
            record = await attendanceRepo.checkOut(employeeId, session);

            // Kiểm tra nếu chưa check-in thì không cho check-out
            if (!record) {
                return ApiResponse.error(res, 'Bạn chưa check-in', 400, 'NOT_CHECKED_IN');
            }
        }

        const message = session.session_type === 'IN' ? 'Check-in thành công' : 'Check-out thành công';
        return ApiResponse.success(res, record, message);
    } catch (err) {
        return ApiResponse.error(res, err.message, 500);
    }
};

// 🆕 Admin tạo QR thủ công (cho trường hợp đặc biệt)
exports.createManualSession = async (req, res) => {
    try {
        const { type, expire_minutes } = req.body; // 'IN' hoặc 'OUT', thời gian hết hạn
        const admin_id = req.user.id;

        if (!['IN', 'OUT'].includes(type)) {
            return ApiResponse.validationError(res, "Loại QR phải là 'IN' hoặc 'OUT'");
        }

        // Sinh mã QR thủ công
        const code = `QR-MANUAL-${type}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

        // Tạo session KHÔNG vô hiệu hóa QR cũ (QR thủ công song song với QR tự động)
        const session = await sessionRepo.createManualSession({
            session_code: code,
            session_type: type,
            created_by: admin_id,
            expire_minutes: expire_minutes || 10 // Mặc định 10 phút
        });

        return ApiResponse.success(res, {
            qr_code: session.session_code,
            type: session.session_type,
            expired_at: session.expired_at,
            is_manual: true,
            created_by: admin_id
        }, 'Tạo QR thủ công thành công', 201);
    } catch (err) {
        console.error("❌ Lỗi khi tạo QR thủ công:", err);
        return ApiResponse.error(res, err.message, 500);
    }
};

// 🧑‍💼 API: Admin tạo mã QR thủ công (CŨ - Giữ lại để backward compatible)
exports.createSession = async (req, res) => {
    try {
        const { type } = req.body; // 'IN' hoặc 'OUT'
        if (!['IN', 'OUT'].includes(type)) {
            return ApiResponse.validationError(res, "Loại QR phải là 'IN' hoặc 'OUT'", [
                { field: 'type', message: 'Type must be IN or OUT' }
            ]);
        }

        // ❌ Hủy QR cũ cùng loại
        await sessionRepo.deactivateOld(type);

        // 🔹 Sinh mã QR mới
        const code = `QR-${type}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        const expiredAt = type === 'IN'
            ? new Date(new Date().setHours(8, 10, 0))
            : new Date(new Date().setHours(17, 10, 0));

        // ✅ Lưu vào DB
        const session = await sessionRepo.create({
            session_code: code,
            session_type: type,
            expired_at: expiredAt,
        });

        return ApiResponse.success(res, {
            ...session,
            expired_at: new Date(session.expired_at).toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh'
            }),
        }, 'Tạo QR thủ công thành công', 201);
    } catch (err) {
        console.error("❌ Lỗi khi tạo QR thủ công:", err);
        return ApiResponse.error(res, err.message, 500);
    }
};

exports.getMyAttendance = async (req, res) => {
    try {
        const employeeId = req.user.id;
        const { month, year } = req.query;
        
        console.log('📥 [getMyAttendance] Request query:', { month, year, employeeId });
        
        let records;
        if (month && year) {
            // Lọc theo tháng/năm
            const monthNum = parseInt(month, 10);
            const yearNum = parseInt(year, 10);
            
            console.log('📅 [getMyAttendance] Parsed:', { monthNum, yearNum });
            
            if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
                return ApiResponse.error(res, 'Tháng không hợp lệ (1-12)', 400);
            }
            if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
                return ApiResponse.error(res, 'Năm không hợp lệ', 400);
            }
            
            records = await attendanceRepo.getByEmployeeAndMonth(employeeId, monthNum, yearNum);
            console.log(`📊 [getMyAttendance] Tìm thấy ${records.length} bản ghi cho tháng ${monthNum}/${yearNum}`);
        } else {
            // Lấy tất cả
            records = await attendanceRepo.getByEmployee(employeeId);
            console.log(`📊 [getMyAttendance] Tìm thấy ${records.length} bản ghi (tất cả)`);
        }
        
        return ApiResponse.success(res, records, 'Lấy lịch sử chấm công thành công');
    } catch (err) {
        console.error('❌ [getMyAttendance] Error:', err);
        return ApiResponse.error(res, err.message, 500);
    }
};

// 🟢 Admin xem toàn bộ bản ghi chấm công
exports.getAllAttendance = async (req, res) => {
    try {
        const records = await attendanceRepo.getAll();
        return ApiResponse.success(res, records, 'Lấy danh sách chấm công thành công');
    } catch (err) {
        return ApiResponse.error(res, err.message, 500);
    }
};

// 🔄 Admin: Tạo bản ghi vắng mặt cho nhân viên chưa có bản ghi trong ngày
exports.ensureAttendanceRecords = async (req, res) => {
    try {
        const { date } = req.body; // Format: 'YYYY-MM-DD' hoặc null để dùng ngày hiện tại
        
        // Validate date format nếu có
        let targetDate = null;
        if (date) {
            const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex.test(date)) {
                return ApiResponse.validationError(res, 'Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD');
            }
            targetDate = date;
        }
        
        const createdCount = await attendanceRepo.ensureAllEmployeesHaveAttendanceRecord(targetDate);
        
        return ApiResponse.success(
            res,
            { created_count: createdCount, date: targetDate || new Date().toISOString().split('T')[0] },
            `Đã tạo ${createdCount} bản ghi chấm công vắng mặt`
        );
    } catch (err) {
        console.error('❌ Lỗi khi đảm bảo bản ghi chấm công:', err);
        return ApiResponse.error(res, err.message, 500);
    }
};