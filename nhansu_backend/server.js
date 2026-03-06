const app = require('./src/app');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

// Start QR Scheduler
const qrScheduler = require('./src/jobs/qrScheduler');
qrScheduler.startQrScheduler();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server đang chạy tại http://0.0.0.0:${PORT}`);
  console.log(`📱 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🌐 Admin Panel: http://localhost:${PORT}/admin`);
  console.log(`📲 Mobile API: http://192.168.1.19:${PORT}/api`);
});

