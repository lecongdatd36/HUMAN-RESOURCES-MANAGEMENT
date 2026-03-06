const leaveRepo = require('../repositories/leaveRepo');
const ApiResponse = require('../utils/response');

/**
 * 📋 CONTROLLER CHO QUẢN LÝ NGHỈ PHÉP
 */

// 🟢 Nhân viên: Tạo đơn nghỉ phép
exports.createLeaveRequest = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { leave_type, start_date, end_date, reason } = req.body;

    // Validation
    if (!leave_type || !start_date || !end_date || !reason) {
      return ApiResponse.error(res, 'Thiếu thông tin bắt buộc', 400);
    }

    // Kiểm tra ngày hợp lệ
    const start = new Date(start_date);
    const end = new Date(end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start < today) {
      return ApiResponse.error(res, 'Ngày bắt đầu không được là quá khứ', 400);
    }

    if (end < start) {
      return ApiResponse.error(res, 'Ngày kết thúc phải sau ngày bắt đầu', 400);
    }

    // Kiểm tra loại nghỉ phép hợp lệ
    const validTypes = ['ANNUAL', 'SICK', 'PERSONAL', 'UNPAID'];
    if (!validTypes.includes(leave_type)) {
      return ApiResponse.error(res, 'Loại nghỉ phép không hợp lệ', 400);
    }

    const leaveRequest = await leaveRepo.createLeaveRequest(employeeId, {
      leave_type,
      start_date,
      end_date,
      reason
    });

    return ApiResponse.success(
      res,
      leaveRequest,
      'Tạo đơn nghỉ phép thành công'
    );
  } catch (err) {
    console.error('❌ createLeaveRequest:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Nhân viên: Xem đơn nghỉ phép của mình
exports.getMyLeaveRequests = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const leaveRequests = await leaveRepo.getMyLeaveRequests(employeeId);

    return ApiResponse.success(res, leaveRequests, 'Lấy danh sách đơn nghỉ phép thành công');
  } catch (err) {
    console.error('❌ getMyLeaveRequests:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Nhân viên: Hủy đơn nghỉ phép
exports.cancelLeaveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const employeeId = req.user.id;

    const leaveRequest = await leaveRepo.cancelLeaveRequest(id, employeeId);

    if (!leaveRequest) {
      return ApiResponse.error(
        res,
        'Không thể hủy đơn. Đơn không tồn tại hoặc đã được duyệt/từ chối',
        400
      );
    }

    return ApiResponse.success(res, leaveRequest, 'Hủy đơn nghỉ phép thành công');
  } catch (err) {
    console.error('❌ cancelLeaveRequest:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Admin/Manager: Xem tất cả đơn nghỉ phép
exports.getAllLeaveRequests = async (req, res) => {
  try {
    const { status, department_id, employee_id } = req.query;
    
    const filters = {};
    if (status) filters.status = status;
    if (department_id) filters.department_id = parseInt(department_id);
    if (employee_id) filters.employee_id = parseInt(employee_id);

    const leaveRequests = await leaveRepo.getAllLeaveRequests(filters);

    return ApiResponse.success(res, leaveRequests, 'Lấy danh sách đơn nghỉ phép thành công');
  } catch (err) {
    console.error('❌ getAllLeaveRequests:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Manager: Xem đơn nghỉ phép của nhân viên trong phòng
exports.getDepartmentLeaveRequests = async (req, res) => {
  try {
    const managerId = req.user.id;
    const { status } = req.query;

    // Lấy department_id của manager
    const departmentRepo = require('../repositories/departmentRepo');
    const departments = await departmentRepo.getAll();
    const myDepartment = departments.find(d => d.manager_id === managerId);

    if (!myDepartment) {
      return ApiResponse.error(res, 'Bạn chưa được gán làm trưởng phòng nào', 403);
    }

    const filters = {};
    if (status) filters.status = status;

    const leaveRequests = await leaveRepo.getDepartmentLeaveRequests(
      myDepartment.id,
      filters
    );

    return ApiResponse.success(res, leaveRequests, 'Lấy danh sách đơn nghỉ phép thành công');
  } catch (err) {
    console.error('❌ getDepartmentLeaveRequests:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Xem chi tiết đơn nghỉ phép
exports.getLeaveRequestDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const leaveRequest = await leaveRepo.getLeaveRequestById(id);

    if (!leaveRequest) {
      return ApiResponse.error(res, 'Không tìm thấy đơn nghỉ phép', 404);
    }

    return ApiResponse.success(res, leaveRequest, 'Lấy chi tiết đơn nghỉ phép thành công');
  } catch (err) {
    console.error('❌ getLeaveRequestDetail:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Admin/Manager: Duyệt/Từ chối đơn nghỉ phép
exports.approveLeaveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, rejection_reason } = req.body; // action: 'approve' hoặc 'reject'
    const approverId = req.user.id;
    const approverRole = req.user.role;

    if (!action || !['approve', 'reject'].includes(action)) {
      return ApiResponse.error(res, 'Action phải là "approve" hoặc "reject"', 400);
    }

    if (action === 'reject' && !rejection_reason) {
      return ApiResponse.error(res, 'Vui lòng nhập lý do từ chối', 400);
    }

    // Kiểm tra đơn có tồn tại không
    const leaveRequest = await leaveRepo.getLeaveRequestById(id);
    if (!leaveRequest) {
      return ApiResponse.error(res, 'Không tìm thấy đơn nghỉ phép', 404);
    }

    if (leaveRequest.status !== 'PENDING') {
      return ApiResponse.error(res, 'Đơn nghỉ phép này đã được xử lý', 400);
    }

    // 🔒 Kiểm tra quyền: Manager chỉ có thể duyệt đơn của nhân viên trong phòng ban mình
    if (approverRole === 'MANAGER') {
      const departmentRepo = require('../repositories/departmentRepo');
      const departments = await departmentRepo.getAll();
      const myDepartment = departments.find(d => parseInt(d.manager_id) === parseInt(approverId));

      if (!myDepartment) {
        return ApiResponse.error(res, 'Bạn chưa được gán làm trưởng phòng nào', 403);
      }

      // Kiểm tra nhân viên có trong phòng ban của manager không
      if (parseInt(leaveRequest.department_id) !== parseInt(myDepartment.id)) {
        return ApiResponse.error(
          res,
          'Bạn chỉ có thể duyệt đơn nghỉ phép của nhân viên trong phòng ban mình',
          403
        );
      }
    }

    const rejectionReason = action === 'reject' ? rejection_reason : null;
    const updatedRequest = await leaveRepo.approveLeaveRequest(
      id,
      approverId,
      rejectionReason
    );

    return ApiResponse.success(
      res,
      updatedRequest,
      action === 'approve' ? 'Duyệt đơn nghỉ phép thành công' : 'Từ chối đơn nghỉ phép thành công'
    );
  } catch (err) {
    console.error('❌ approveLeaveRequest:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Thống kê đơn nghỉ phép
exports.getLeaveRequestStats = async (req, res) => {
  try {
    const { department_id } = req.query;
    
    const filters = {};
    if (department_id) filters.department_id = parseInt(department_id);

    const stats = await leaveRepo.countByStatus(filters);

    // Format stats
    const formattedStats = {
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      CANCELLED: 0,
      TOTAL: 0
    };

    stats.forEach(stat => {
      formattedStats[stat.status] = parseInt(stat.count);
      formattedStats.TOTAL += parseInt(stat.count);
    });

    return ApiResponse.success(res, formattedStats, 'Lấy thống kê thành công');
  } catch (err) {
    console.error('❌ getLeaveRequestStats:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

