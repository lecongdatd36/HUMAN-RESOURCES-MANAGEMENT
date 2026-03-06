// Script để test kết nối backend
const http = require('http');

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

console.log('🔍 Kiểm tra kết nối backend...\n');

// Test 1: Kiểm tra server có chạy không
const testServer = () => {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://localhost:${PORT}/api/employee/login`, (res) => {
      if (res.statusCode === 404 || res.statusCode === 405) {
        // 404/405 là OK vì endpoint có thể cần POST, nhưng server đã phản hồi
        resolve(true);
      } else if (res.statusCode >= 200 && res.statusCode < 500) {
        resolve(true);
      } else {
        reject(new Error(`Status: ${res.statusCode}`));
      }
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.setTimeout(3000, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
};

// Test 2: Lấy IP addresses
const getIPs = () => {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  const ips = [];

  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Chỉ lấy IPv4, không phải internal
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push({
          interface: name,
          address: iface.address,
          url: `http://${iface.address}:${PORT}/api`
        });
      }
    }
  }

  return ips;
};

// Chạy tests
(async () => {
  try {
    // Test server
    console.log('1️⃣ Kiểm tra server...');
    await testServer();
    console.log('   ✅ Server đang chạy!\n');
  } catch (err) {
    console.log('   ❌ Server không chạy hoặc không phản hồi');
    console.log(`   Lỗi: ${err.message}\n`);
    console.log('   💡 Chạy: node server.js\n');
    process.exit(1);
  }

  // Hiển thị IPs
  console.log('2️⃣ IP addresses có thể dùng:\n');
  const ips = getIPs();
  
  if (ips.length === 0) {
    console.log('   ⚠️ Không tìm thấy IP address!');
  } else {
    ips.forEach((ip, index) => {
      console.log(`   ${index + 1}. ${ip.interface}: ${ip.address}`);
      console.log(`      URL: ${ip.url}`);
    });
  }

  console.log('\n3️⃣ Hướng dẫn:\n');
  console.log('   📱 Android Emulator:');
  console.log('      → Dùng: http://10.0.2.2:3000/api\n');
  
  if (ips.length > 0) {
    console.log('   📱 Điện thoại thật (cùng WiFi):');
    console.log(`      → Dùng: ${ips[0].url}\n`);
  }

  console.log('   📝 Cập nhật IP trong:');
  console.log('      nhansu_frontend/lib/services/base_api.dart\n');
})();

