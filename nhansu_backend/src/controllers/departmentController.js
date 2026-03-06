const departmentRepo = require('../repositories/departmentRepo');
const employeeRepo = require('../repositories/employeeRepo');
const ApiResponse = require('../utils/response');

// 🟢 Lấy danh sách
exports.getDepartments = async (req, res) => {
  try {
    const data = await departmentRepo.getAll();
    return ApiResponse.success(res, data, 'Lấy danh sách phòng ban thành công');
  } catch (err) {
    console.error('❌ Lỗi getDepartments:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Thêm mới
exports.createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return ApiResponse.validationError(res, 'Thiếu tên phòng ban', [{ field: 'name', message: 'Name is required' }]);
    }
    const newDep = await departmentRepo.create(name, description || null);
    return ApiResponse.success(res, newDep, 'Thêm phòng ban thành công', 201);
  } catch (err) {
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Cập nhật
exports.updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const updated = await departmentRepo.update(id, name, description);
    return ApiResponse.success(res, updated, 'Cập nhật phòng ban thành công');
  } catch (err) {
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Xóa
exports.deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    await departmentRepo.remove(id);
    return ApiResponse.success(res, { deleted_id: id }, 'Xóa phòng ban thành công');
  } catch (err) {
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Chỉ định trưởng phòng
exports.assignManager = async (req, res) => {
  try {
    const { id } = req.params;
    const { manager_id } = req.body;

    if (!manager_id) {
      return ApiResponse.validationError(res, 'Thiếu manager_id', [{ field: 'manager_id', message: 'Manager ID is required' }]);
    }

    // ✅ 1. Lấy thông tin phòng ban hiện tại (có manager cũ không?)
    const currentDept = await departmentRepo.getById(id);
    const oldManagerId = currentDept?.manager_id;

    // ✅ 2. Kiểm tra xem nhân viên mới đã là manager của phòng khác chưa
    const existingDept = await departmentRepo.getByManagerId(manager_id);
    if (existingDept && existingDept.id != id) {
      return ApiResponse.validationError(
        res,
        `Nhân viên này đã là trưởng phòng của "${existingDept.name}"`,
        [{ field: 'manager_id', message: 'Employee is already a manager of another department' }]
      );
    }

    // ✅ 3. Nếu có manager cũ → Đổi về EMPLOYEE
    if (oldManagerId && oldManagerId != manager_id) {
      await employeeRepo.updateRole(oldManagerId, 'EMPLOYEE');
      console.log(`📝 Manager cũ (ID=${oldManagerId}) → EMPLOYEE`);
    }

    // ✅ 4. Cập nhật manager mới
    const department = await departmentRepo.assignManager(id, manager_id);

    // ✅ 5. Cập nhật role thành MANAGER và CHUYỂN VỀ PHÒNG NÀY
    await employeeRepo.updateRole(manager_id, 'MANAGER');
    await employeeRepo.updateDepartment(manager_id, id); // 🔥 THÊM DÒNG NÀY
    console.log(`📝 Manager mới (ID=${manager_id}) → MANAGER + moved to dept ${id}`);

    return ApiResponse.success(res, department, 'Chỉ định trưởng phòng thành công');
  } catch (err) {
    console.error('❌ Lỗi assignManager:', err);

    // Xử lý lỗi UNIQUE constraint từ database
    if (err.message.includes('unique') || err.code === '23505') {
      return ApiResponse.error(res, 'Nhân viên này đã là trưởng phòng của phòng ban khác', 400);
    }

    return ApiResponse.error(res, err.message, 500);
  }
};

// 🟢 Lấy danh sách nhân viên đã duyệt (để chọn làm manager)
exports.getApprovedEmployees = async (req, res) => {
  try {
    const employees = await employeeRepo.findApproved();
    return ApiResponse.success(res, employees, 'Lấy danh sách nhân viên thành công');
  } catch (err) {
    console.error('❌ Lỗi getApprovedEmployees:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};
