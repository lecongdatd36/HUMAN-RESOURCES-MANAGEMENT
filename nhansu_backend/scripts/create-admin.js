// Script tạo admin mới nhanh
const bcrypt = require('bcrypt');
const pool = require('./src/db/pool');

async function createAdmin() {
    const username = 'admin';
    const password = 'admin123'; // Đổi mật khẩu này

    const hashed = await bcrypt.hash(password, 10);

    try {
        const result = await pool.query(
            `INSERT INTO admins (username, password, role, created_at) 
       VALUES ($1, $2, 'ADMIN', NOW()) 
       ON CONFLICT (username) DO UPDATE SET password = $2
       RETURNING id, username`,
            [username, hashed]
        );

        console.log('✅ Admin created/updated:', result.rows[0]);
        console.log('📝 Username:', username);
        console.log('📝 Password:', password);
        process.exit(0);
    } catch (err) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

createAdmin();
