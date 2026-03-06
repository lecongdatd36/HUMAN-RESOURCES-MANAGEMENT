const salaryGradeRepo = require('../repositories/salaryGradeRepo');

/**
 * 📋 Lấy tất cả bậc lương
 */
exports.getAllGrades = async (req, res) => {
    try {
        const grades = await salaryGradeRepo.getAllGrades();
        return res.json({ success: true, data: grades });
    } catch (error) {
        console.error('Error getting salary grades:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách bậc lương' });
    }
};

/**
 * 📋 Lấy bậc lương theo ID
 */
exports.getGradeById = async (req, res) => {
    try {
        const grade = await salaryGradeRepo.getGradeById(req.params.id);
        if (!grade) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bậc lương' });
        }
        return res.json({ success: true, data: grade });
    } catch (error) {
        console.error('Error getting salary grade:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi lấy thông tin bậc lương' });
    }
};

/**
 * ➕ Tạo bậc lương mới
 */
exports.createGrade = async (req, res) => {
    try {
        const { grade_name, base_salary, coefficient, allowance, description } = req.body;

        if (!grade_name || !base_salary) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên bậc và lương cơ bản' });
        }

        const grade = await salaryGradeRepo.createGrade({
            grade_name,
            base_salary,
            coefficient: coefficient || 1.0,
            allowance: allowance || 0,
            description
        });

        return res.json({ success: true, message: 'Tạo bậc lương thành công', data: grade });
    } catch (error) {
        console.error('Error creating salary grade:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi tạo bậc lương' });
    }
};

/**
 * ✏️ Cập nhật bậc lương
 */
exports.updateGrade = async (req, res) => {
    try {
        const { grade_name, base_salary, coefficient, allowance, description } = req.body;

        const grade = await salaryGradeRepo.updateGrade(req.params.id, {
            grade_name,
            base_salary,
            coefficient,
            allowance,
            description
        });

        if (!grade) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bậc lương' });
        }

        return res.json({ success: true, message: 'Cập nhật bậc lương thành công', data: grade });
    } catch (error) {
        console.error('Error updating salary grade:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật bậc lương' });
    }
};

/**
 * 🗑️ Xóa bậc lương
 */
exports.deleteGrade = async (req, res) => {
    try {
        const grade = await salaryGradeRepo.deleteGrade(req.params.id);
        if (!grade) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bậc lương' });
        }
        return res.json({ success: true, message: 'Xóa bậc lương thành công' });
    } catch (error) {
        console.error('Error deleting salary grade:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi xóa bậc lương' });
    }
};

/**
 * 👥 Gán bậc lương cho nhân viên
 */
exports.assignGradeToEmployee = async (req, res) => {
    try {
        const { employee_id, grade_id } = req.body;

        if (!employee_id || !grade_id) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin nhân viên hoặc bậc lương' });
        }

        const employee = await salaryGradeRepo.assignGradeToEmployee(employee_id, grade_id);
        return res.json({ success: true, message: 'Gán bậc lương thành công', data: employee });
    } catch (error) {
        console.error('Error assigning grade to employee:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi gán bậc lương' });
    }
};

/**
 * 📊 Lấy danh sách nhân viên theo bậc
 */
exports.getEmployeesByGrade = async (req, res) => {
    try {
        const employees = await salaryGradeRepo.getEmployeesByGrade(req.params.gradeId);
        return res.json({ success: true, data: employees });
    } catch (error) {
        console.error('Error getting employees by grade:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách nhân viên' });
    }
};

/**
 * 📊 Thống kê bậc lương
 */
exports.getGradeStatistics = async (req, res) => {
    try {
        const stats = await salaryGradeRepo.getGradeStatistics();
        return res.json({ success: true, data: stats });
    } catch (error) {
        console.error('Error getting grade statistics:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi lấy thống kê' });
    }
};
