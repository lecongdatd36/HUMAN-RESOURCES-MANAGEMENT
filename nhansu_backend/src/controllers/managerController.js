const employeeRepo = require('../repositories/employeeRepo');
const attendanceRepo = require('../repositories/attendanceRepo');
const departmentRepo = require('../repositories/departmentRepo');

/**
 * 🆕 TRƯỞNG PHÒNG CONTROLLER
 * Quản lý nhân viên trong phòng của mình
 */

// 📋 Lấy danh sách nhân viên TRONG PHÒNG của trưởng phòng
exports.getMyDepartmentEmployees = async (req, res) => {
    try {
        const managerId = req.user.id; // ID của trưởng phòng từ token

        // 1. Lấy thông tin phòng mà mình quản lý
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => parseInt(d.manager_id) === parseInt(managerId));

        if (!myDepartment) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chưa được gán làm trưởng phòng nào'
            });
        }

        // 2. Lấy danh sách nhân viên trong phòng (trừ chính mình)
        const allEmployees = await employeeRepo.getAllEmployees();
        const myEmployees = allEmployees.filter(
            emp => {
                // So sánh department_id (chuyển về số để so sánh chính xác)
                const empDeptId = emp.department_id ? parseInt(emp.department_id) : null;
                const deptId = parseInt(myDepartment.id);
                const empId = parseInt(emp.id);
                const mgrId = parseInt(managerId);
                const status = (emp.status || '').toLowerCase();
                
                return empDeptId === deptId
                    && empId !== mgrId
                    && status === 'approved'; // Chỉ lấy nhân viên đã duyệt
            }
        );

        res.json({
            success: true,
            data: {
                department: {
                    id: myDepartment.id,
                    name: myDepartment.name,
                    description: myDepartment.description
                },
                employees: myEmployees,
                total: myEmployees.length
            }
        });
    } catch (error) {
        console.error('❌ Lỗi getMyDepartmentEmployees:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách nhân viên',
            error: error.message
        });
    }
};

// 📊 Xem thông tin chi tiết 1 nhân viên trong phòng
exports.getEmployeeDetail = async (req, res) => {
    try {
        const managerId = req.user.id;
        const { id } = req.params;

        // 1. Kiểm tra nhân viên có thuộc phòng mình không
        const employee = await employeeRepo.getEmployeeById(id);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        // 2. Kiểm tra trưởng phòng có quản lý phòng của nhân viên không
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => parseInt(d.manager_id) === parseInt(managerId));

        if (!myDepartment || parseInt(employee.department_id) !== parseInt(myDepartment.id)) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chỉ có thể xem nhân viên trong phòng của mình'
            });
        }

        res.json({
            success: true,
            data: employee
        });
    } catch (error) {
        console.error('❌ Lỗi getEmployeeDetail:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy thông tin nhân viên',
            error: error.message
        });
    }
};

// ⏰ Xem lịch sử chấm công nhân viên trong phòng
exports.getEmployeeAttendance = async (req, res) => {
    try {
        const managerId = req.user.id;
        const { employeeId } = req.params;
        const { month, year } = req.query;

        // 1. Kiểm tra quyền truy cập
        const employee = await employeeRepo.getEmployeeById(employeeId);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => parseInt(d.manager_id) === parseInt(managerId));

        if (!myDepartment || parseInt(employee.department_id) !== parseInt(myDepartment.id)) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chỉ có thể xem chấm công nhân viên trong phòng của mình'
            });
        }

        // 2. Lấy dữ liệu chấm công
        const attendance = await attendanceRepo.getByEmployeeAndMonth(
            employeeId,
            month || new Date().getMonth() + 1,
            year || new Date().getFullYear()
        );

        res.json({
            success: true,
            data: {
                employee: {
                    id: employee.id,
                    full_name: employee.full_name,
                    department: employee.department
                },
                attendance,
                period: { month, year }
            }
        });
    } catch (error) {
        console.error('❌ Lỗi getEmployeeAttendance:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy dữ liệu chấm công',
            error: error.message
        });
    }
};

// 📈 Báo cáo tổng quan phòng ban
exports.getDepartmentSummary = async (req, res) => {
    try {
        const managerId = req.user.id;

        // 1. Lấy thông tin phòng
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => parseInt(d.manager_id) === parseInt(managerId));

        if (!myDepartment) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chưa được gán làm trưởng phòng nào'
            });
        }

        // 2. Thống kê nhân viên
        const allEmployees = await employeeRepo.getAllEmployees();
        const deptId = parseInt(myDepartment.id);
        const mgrId = parseInt(managerId);
        
        const myEmployees = allEmployees.filter(
            emp => {
                const empDeptId = emp.department_id ? parseInt(emp.department_id) : null;
                const empId = parseInt(emp.id);
                return empDeptId === deptId && empId !== mgrId;
            }
        );

        const activeEmployees = myEmployees.filter(emp => (emp.status || '').toLowerCase() === 'approved');
        const pendingEmployees = myEmployees.filter(emp => (emp.status || '').toLowerCase() === 'pending');

        // 3. Thống kê chấm công tháng này
        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();

        let totalAttendanceDays = 0;
        // Chỉ tính chấm công cho nhân viên đã duyệt
        for (const emp of activeEmployees) {
            const attendance = await attendanceRepo.getByEmployeeAndMonth(emp.id, month, year);
            totalAttendanceDays += attendance.length;
        }

        res.json({
            success: true,
            data: {
                department: myDepartment,
                statistics: {
                    totalEmployees: myEmployees.length,
                    activeEmployees: activeEmployees.length,
                    pendingEmployees: pendingEmployees.length,
                    totalAttendanceDays,
                    averageAttendance: activeEmployees.length > 0
                        ? (totalAttendanceDays / activeEmployees.length).toFixed(1)
                        : 0
                }
            }
        });
    } catch (error) {
        console.error('❌ Lỗi getDepartmentSummary:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy báo cáo phòng ban',
            error: error.message
        });
    }
};

// 👤 Lấy thông tin profile trưởng phòng
exports.getManagerProfile = async (req, res) => {
    try {
        const managerId = req.user.id;

        const employee = await employeeRepo.getEmployeeById(managerId);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy thông tin'
            });
        }

        // Lấy thông tin phòng quản lý
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => d.manager_id === managerId);

        res.json({
            success: true,
            data: {
                ...employee,
                managingDepartment: myDepartment || null
            }
        });
    } catch (error) {
        console.error('❌ Lỗi getManagerProfile:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy thông tin profile',
            error: error.message
        });
    }
};

// 📢 Tạo thông báo phòng ban
exports.createDepartmentNotification = async (req, res) => {
    try {
        const managerId = req.user.id;
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu tiêu đề hoặc nội dung thông báo'
            });
        }

        // Kiểm tra trưởng phòng quản lý phòng nào
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => d.manager_id === managerId);

        if (!myDepartment) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chưa được gán làm trưởng phòng nào'
            });
        }

        const notificationRepo = require('../repositories/notificationRepo');
        const notification = await notificationRepo.createNotification({
            title,
            content,
            type: 'DEPARTMENT',
            created_by: managerId,
            created_by_role: 'MANAGER',
            department_id: myDepartment.id
        });

        res.json({
            success: true,
            message: 'Tạo thông báo phòng ban thành công',
            data: notification
        });
    } catch (error) {
        console.error('❌ Lỗi createDepartmentNotification:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi tạo thông báo',
            error: error.message
        });
    }
};

// 📋 Lấy danh sách thông báo phòng ban
exports.getDepartmentNotifications = async (req, res) => {
    try {
        const managerId = req.user.id;

        // Kiểm tra trưởng phòng quản lý phòng nào
        const departments = await departmentRepo.getAll();
        const myDepartment = departments.find(d => d.manager_id === managerId);

        if (!myDepartment) {
            return res.status(403).json({
                success: false,
                message: 'Bạn chưa được gán làm trưởng phòng nào'
            });
        }

        const notificationRepo = require('../repositories/notificationRepo');
        const notifications = await notificationRepo.getNotificationsByDepartment(myDepartment.id);

        res.json({
            success: true,
            data: notifications
        });
    } catch (error) {
        console.error('❌ Lỗi getDepartmentNotifications:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách thông báo',
            error: error.message
        });
    }
};

