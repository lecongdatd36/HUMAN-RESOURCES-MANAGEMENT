const pool = require('../src/db/pool');

async function checkManagers() {
    try {
        console.log('\n=== ALL APPROVED EMPLOYEES ===');
        const employees = await pool.query("SELECT id, full_name, email, role, department_id FROM employees WHERE status = 'approved' ORDER BY id");
        employees.rows.forEach(e => {
            console.log(`ID: ${e.id} | ${e.full_name} | ${e.email} | Role: ${e.role} | Dept: ${e.department_id}`);
        });

        console.log('\n=== MANAGERS ===');
        const managers = await pool.query("SELECT id, full_name, email, role FROM employees WHERE role = 'MANAGER'");
        managers.rows.forEach(e => {
            console.log(`ID: ${e.id} | ${e.full_name} | ${e.email} | Role: ${e.role}`);
        });

        console.log('\n=== DEPARTMENTS ===');
        const departments = await pool.query(`
            SELECT d.id, d.name, d.manager_id, e.full_name AS manager_name, e.role 
            FROM departments d 
            LEFT JOIN employees e ON d.manager_id = e.id
        `);
        departments.rows.forEach(d => {
            console.log(`${d.id}. ${d.name} | Manager ID: ${d.manager_id} | Manager: ${d.manager_name || 'NULL'} | Role: ${d.role || 'NULL'}`);
        });
    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit();
    }
}

checkManagers();
