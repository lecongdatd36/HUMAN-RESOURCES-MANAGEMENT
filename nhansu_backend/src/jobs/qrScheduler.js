const cron = require('node-cron');
const { randomBytes } = require('crypto');
const sessionRepo = require('../repositories/attendanceSessionRepo');
const attendanceRepo = require('../repositories/attendanceRepo');

function startQrScheduler() {
  console.log(' QR Scheduler đang chạy...');

  // check-in lúc 7:50 sáng, hết hạn lúc 8:15 (25 phút) - theo sơ đồ
  cron.schedule('50 7 * * 1-6', async () => {
    console.log(' Cron job CHECK-IN đang chạy lúc:', new Date().toLocaleString('vi-VN'));
    await createQrSession('IN', 25); // hết hạn sau 25 phút (7:50 → 8:15)
  });
  
  // Tự động đóng phiên và ghi vắng mặt lúc 8:15 - theo sơ đồ
  cron.schedule('15 8 * * 1-6', async () => {
    await markAbsentForLateCheckIn();
  });

  // Tạo QR Check-out lúc 4:50 chiều 
  cron.schedule('50 16 * * 1-6', async () => {
    console.log('Cron job CHECK-OUT đang chạy lúc:', new Date().toLocaleString('vi-VN'));
    await createQrSession('OUT', 30); // hết hạn sau 30 phút
  });

  // 3️⃣Dọn dẹp session hết hạn mỗi phút
  cron.schedule('* * * * *', async () => {
    await sessionRepo.deactivateExpired();
  });

  // 4️ Tự động đóng ca cho nhân viên quên checkout lúc 18:00 (6h tối)
  cron.schedule('0 18 * * 1-6', async () => {
    await autoCloseAttendance();
  });

  // 5️⃣ Đảm bảo tất cả nhân viên đều có bản ghi chấm công (chạy vào cuối ngày 23:59)
  cron.schedule('59 23 * * 1-6', async () => {
    await ensureAllEmployeesHaveRecord();
  });
}

async function createQrSession(type, expireMinutes) {
  try {
    const code = `QR-${type}-${randomBytes(3).toString('hex').toUpperCase()}`;

    // Vô hiệu hóa session cũ cùng loại trước
    await sessionRepo.deactivateOld(type);

    // Tạo session mới
    const session = await sessionRepo.create({
      session_code: code,
      session_type: type,
      expire_minutes: expireMinutes,
      is_manual: false,
      created_by: null
    });
    console.log(` Tạo QR ${type}: ${session.session_code} (hết hạn ${session.expired_at})`);
  } catch (err) {
    console.error(' Lỗi tạo QR:', err.message);
  }
}

// Tự động đóng ca cho nhân viên quên checkout
async function autoCloseAttendance() {
  try {
    const result = await attendanceRepo.autoCloseShift();
    if (result > 0) {
      console.log(` Tự động đóng ca cho ${result} nhân viên quên checkout`);
    }
  } catch (err) {
    console.error(' Lỗi tự động đóng ca:', err.message);
  }
}

// Tự động đóng phiên và ghi vắng mặt cho nhân viên chưa check-in sau 8:15
async function markAbsentForLateCheckIn() {
  try {
    const result = await attendanceRepo.markAbsentForLateCheckIn();
    if (result > 0) {
      console.log(` Đã ghi nhận ${result} nhân viên vắng mặt (chưa check-in sau 8:15)`);
    }
  } catch (err) {
    console.error(' Lỗi ghi nhận vắng mặt:', err.message);
  }
}

// Đảm bảo tất cả nhân viên đều có bản ghi chấm công (chạy vào cuối ngày)
async function ensureAllEmployeesHaveRecord() {
  try {
    const result = await attendanceRepo.ensureAllEmployeesHaveAttendanceRecord();
    if (result > 0) {
      console.log(` Đã tạo ${result} bản ghi chấm công vắng mặt cho nhân viên chưa có bản ghi hôm nay`);
    } else {
      console.log(' Tất cả nhân viên đều đã có bản ghi chấm công hôm nay');
    }
  } catch (err) {
    console.error(' Lỗi đảm bảo bản ghi chấm công:', err.message);
  }
}

module.exports = { startQrScheduler };
