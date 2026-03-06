const pool = require('../src/db/pool');

async function checkSalaryGrades() {
    try {
        console.log('\n=== SALARY GRADES TABLE ===');
        const grades = await pool.query('SELECT * FROM salary_grades ORDER BY id');
        grades.rows.forEach(g => {
            console.log(`ID: ${g.id} | ${g.grade_name} | Base: ${g.base_salary} | Coef: ${g.coefficient}`);
        });

        console.log('\n=== EMPLOYEES SALARY GRADES ===');
        const employees = await pool.query(`
            SELECT e.id, e.full_name, e.salary_grade_id, sg.grade_name, sg.base_salary 
            FROM employees e 
            LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id 
            WHERE e.status = 'approved' 
            ORDER BY e.id
        `);
        employees.rows.forEach(e => {
            const gradeInfo = e.salary_grade_id
                ? `Grade ID: ${e.salary_grade_id} | ${e.grade_name} | Base: ${e.base_salary}`
                : 'Grade: NULL (Chưa gán)';
            console.log(`ID: ${e.id} | ${e.full_name} | ${gradeInfo}`);
        });
    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit();
    }
}

checkSalaryGrades();
