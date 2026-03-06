const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'quanlynhansu',
    user: 'postgres',
    password: '10022004'
});

pool.connect()
    .then(() => console.log(' Ket noi database thanh cong'))
    .catch((err) => console.error(' Loi ket noi database:', err));

module.exports = pool;
