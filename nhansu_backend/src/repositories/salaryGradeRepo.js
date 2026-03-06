const pool = require('../db/pool');

/**
 * SALARY GRADE REPOSITORY
 * Quản lý bậc lương
 */

// 📋 Lấy tất cả bậc lương
exports.getAllGrades = async () => {
    const result = await pool.query(
        `SELECT * FROM salary_grades 
         WHERE is_active = true 
         ORDER BY base_salary ASC`
    );
    return result.rows;
};

// 📋 Lấy bậc lương theo ID
exports.getGradeById = async (id) => {
    const result = await pool.query(
        `SELECT * FROM salary_grades WHERE id = $1`,
        [id]
    );
    return result.rows[0];
};

// ➕ Tạo bậc lương mới
exports.createGrade = async (data) => {
    const { grade_name, base_salary, coefficient, allowance, description } = data;
    const result = await pool.query(
        `INSERT INTO salary_grades (grade_name, base_salary, coefficient, allowance, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [grade_name, base_salary, coefficient, allowance, description]
    );
    return result.rows[0];
};

// ✏️ Cập nhật bậc lương
exports.updateGrade = async (id, data) => {
    const { grade_name, base_salary, coefficient, allowance, description } = data;
    const result = await pool.query(
        `UPDATE salary_grades 
         SET grade_name = $1, base_salary = $2, coefficient = $3, 
             allowance = $4, description = $5, updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [grade_name, base_salary, coefficient, allowance, description, id]
    );
    return result.rows[0];
};

// 🗑️ Xóa bậc lương (soft delete)
exports.deleteGrade = async (id) => {
    const result = await pool.query(
        `UPDATE salary_grades SET is_active = false WHERE id = $1 RETURNING *`,
        [id]
    );
    return result.rows[0];
};

// 👥 Gán bậc lương cho nhân viên
exports.assignGradeToEmployee = async (employee_id, grade_id) => {
    const result = await pool.query(
        `UPDATE employees 
         SET salary_grade_id = $1 
         WHERE id = $2 
         RETURNING *`,
        [grade_id, employee_id]
    );
    return result.rows[0];
};

// 📊 Lấy danh sách nhân viên theo bậc lương
exports.getEmployeesByGrade = async (grade_id) => {
    const result = await pool.query(
        `SELECT 
            e.id,
            e.full_name,
            e.email,
            e.phone,
            e.position,
            d.name as department_name,
            sg.grade_name,
            sg.base_salary,
            sg.coefficient,
            sg.allowance,
            (sg.base_salary * sg.coefficient + sg.allowance) as total_salary
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
         WHERE e.salary_grade_id = $1
         ORDER BY e.full_name`,
        [grade_id]
    );
    return result.rows;
};

// 📊 Thống kê nhân viên theo bậc lương
exports.getGradeStatistics = async () => {
    const result = await pool.query(
        `SELECT 
            sg.id,
            sg.grade_name,
            sg.base_salary,
            sg.coefficient,
            sg.allowance,
            COUNT(e.id) as employee_count,
            (sg.base_salary * sg.coefficient + sg.allowance) as min_salary
         FROM salary_grades sg
         LEFT JOIN employees e ON sg.id = e.salary_grade_id
         WHERE sg.is_active = true
         GROUP BY sg.id
         ORDER BY sg.base_salary ASC`
    );
    return result.rows;
};
