const pool = require('../src/db/pool');

async function checkAll() {
    try {
        console.log('\n=== ALL EMPLOYEES (APPROVED) ===');
        const employees = await pool.query(`
            SELECT e.id, e.full_name, e.email, e.role, e.department_id, d.name AS dept_name
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE e.status = 'approved'
            ORDER BY e.id
        `);
        employees.rows.forEach(e => {
            console.log(`ID: ${e.id} | ${e.full_name} | Role: ${e.role} | Dept: ${e.department_id} (${e.dept_name || 'NULL'})`);
        });

        console.log('\n=== DEPARTMENTS WITH MANAGERS ===');
        const departments = await pool.query(`
            SELECT 
                d.id, 
                d.name, 
                d.manager_id, 
                e.full_name AS manager_name, 
                e.role AS manager_role
            FROM departments d 
            LEFT JOIN employees e ON d.manager_id = e.id
            ORDER BY d.id
        `);
        departments.rows.forEach(d => {
            const managerInfo = d.manager_id
                ? `Manager: ${d.manager_name} (ID: ${d.manager_id}, Role: ${d.manager_role})`
                : 'Manager: NULL';
            console.log(`${d.id}. ${d.name} | ${managerInfo}`);
        });

        console.log('\n=== ISSUES CHECK ===');
        // Check if manager's department matches the department they manage
        const issues = await pool.query(`
            SELECT 
                d.id AS dept_id,
                d.name AS dept_name,
                d.manager_id,
                e.full_name AS manager_name,
                e.department_id AS manager_dept_id,
                e.role AS manager_role
            FROM departments d
            INNER JOIN employees e ON d.manager_id = e.id
            WHERE e.department_id != d.id OR e.role != 'MANAGER'
        `);

        if (issues.rows.length > 0) {
            console.log('⚠️  FOUND ISSUES:');
            issues.rows.forEach(i => {
                if (i.manager_dept_id != i.dept_id) {
                    console.log(`   - ${i.manager_name} (ID: ${i.manager_id}) manages "${i.dept_name}" (Dept ${i.dept_id}) but belongs to Dept ${i.manager_dept_id}`);
                }
                if (i.manager_role != 'MANAGER') {
                    console.log(`   - ${i.manager_name} (ID: ${i.manager_id}) manages "${i.dept_name}" but role is ${i.manager_role}, not MANAGER`);
                }
            });
        } else {
            console.log('✅ No issues found - all managers are in the correct departments');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit();
    }
}

checkAll();
