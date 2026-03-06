const pool = require('../db/pool');

// 🟢 Nhân viên Check-in
exports.checkIn = async (employeeId, session) => {
  // Kiểm tra nếu nhân viên đã check-in hôm nay rồi
  const existing = await pool.query(
    `SELECT * FROM attendance_records
     WHERE employee_id = $1 AND work_date = CURRENT_DATE AND status != 'completed'`,
    [employeeId]
  );

  if (existing.rowCount > 0) {
    return existing.rows[0]; // tránh tạo bản ghi trùng
  }

  // Xác định loại ca làm việc
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=CN, 6=Thứ7
  const hour = now.getHours();
  let work_type = 'NORMAL';

  // Nếu check-in sau 17:00 → Làm thêm giờ (OT)
  if (hour >= 17) {
    work_type = 'OVERTIME';
  }
  // Nếu check-in vào thứ 7, CN → Cuối tuần
  else if (dayOfWeek === 0 || dayOfWeek === 6) {
    work_type = 'WEEKEND';
  }

  // Xác định phương thức check-in
  const check_in_method = session.is_manual ? 'MANUAL' : 'AUTO';

  const result = await pool.query(
    `INSERT INTO attendance_records (employee_id, check_in, work_date, status, work_type, check_in_method)
     VALUES ($1, NOW(), CURRENT_DATE, 'working', $2, $3)
     RETURNING *`,
    [employeeId, work_type, check_in_method]
  );

  const record = result.rows[0];

  // 👉 Kiểm tra thời gian check-in và ghi chú
  const minute = now.getMinutes();
  let noteUpdates = [];
  
  // Kiểm tra vắng mặt (sau 8:15) - theo sơ đồ
  if (hour > 8 || (hour === 8 && minute > 15)) {
    // Đóng phiên, ghi vắng mặt
    await pool.query(
      `UPDATE attendance_records 
       SET note = 'Vắng mặt', 
           status = 'absent',
           work_type = 'ABSENT'
       WHERE id = $1`,
      [record.id]
    );
    record.note = 'Vắng mặt';
    record.status = 'absent';
    record.work_type = 'ABSENT';
    return record;
  }
  
  // Kiểm tra đi trễ (8:10 - 8:15)
  if (hour > 8 || (hour === 8 && minute > 10)) {
    noteUpdates.push('Đi trễ');
  }

  // 🔥 Làm thêm giờ: Nếu check-in sau 17:00 → Ghi chú "Làm thêm giờ" ngay
  // (Đặc biệt quan trọng khi admin check-in thủ công cho nhân viên làm OT)
  if (hour >= 17) {
    noteUpdates.push('Làm thêm giờ');
  }

  // 🔧 Check-in thủ công: Thêm ghi chú để phân biệt với check-in tự động
  if (session && session.is_manual) {
    noteUpdates.push('Checkin thủ công');
  }

  // Cập nhật ghi chú nếu có
  if (noteUpdates.length > 0) {
    const finalNote = noteUpdates.join(' | ');
    await pool.query(
      `UPDATE attendance_records SET note = $1 WHERE id = $2`,
      [finalNote, record.id]
    );
    record.note = finalNote;
  }

  return record;
};

// 🟢 Nhân viên Check-out
exports.checkOut = async (employeeId, session) => {
  // Kiểm tra có bản ghi đã check-in hôm nay và chưa check-out không
  // Tìm record có check_in hôm nay, chưa có check_out, và status không phải 'completed'
  const check = await pool.query(
    `SELECT * FROM attendance_records 
     WHERE employee_id = $1 
       AND work_date = CURRENT_DATE 
       AND check_in IS NOT NULL
       AND check_out IS NULL
       AND status != 'completed'`,
    [employeeId]
  );
  
  if (check.rowCount === 0) {
    console.log(`❌ [checkOut] Không tìm thấy record check-in cho employee ${employeeId} hôm nay`);
    return null;
  }

  const oldRecord = check.rows[0]; // Lưu record CŨ trước khi UPDATE
  console.log(`✅ [checkOut] Tìm thấy record check-in: ID=${oldRecord.id}, status=${oldRecord.status}, note=${oldRecord.note}`);

  const result = await pool.query(
    `
    UPDATE attendance_records
    SET check_out = NOW(),
        total_hours = ROUND(EXTRACT(EPOCH FROM (NOW() - check_in)) / 3600.0, 2),
        status = 'completed'
    WHERE employee_id = $1
      AND work_date = CURRENT_DATE
      AND check_in IS NOT NULL
      AND check_out IS NULL
      AND status != 'completed'
    RETURNING *;
    `,
    [employeeId]
  );

  const record = result.rows[0];

  // 👉 Xử lý ghi chú và work_type
  const now = new Date();
  let noteUpdates = [];
  let newWorkType = record.work_type;
  let shouldUpdateNote = false;
  let shouldUpdateWorkType = false;

  // 🔧 Lấy note cũ từ record (trước khi check-out)
  const oldNote = oldRecord.note || '';
  const existingNotes = oldNote.split('|').map(n => n.trim()).filter(n => n.length > 0);

  // 🔧 Nếu record bị đánh dấu "Vắng mặt" (check-in sau 8:15) nhưng đã check-out
  // → Xóa ghi chú "Vắng mặt" và xác định lại work_type dựa trên thời gian check-in
  // Lưu ý: Dùng oldRecord vì record.status đã là 'completed' sau UPDATE
  if (oldRecord.status === 'absent' || (oldNote && oldNote.includes('Vắng mặt'))) {
    // Xác định lại work_type dựa trên thời gian check-in
    const checkInTime = new Date(record.check_in);
    const checkInHour = checkInTime.getHours();
    const checkInDayOfWeek = checkInTime.getDay(); // 0=CN, 6=Thứ7

    // Nếu check-in sau 17:00 → OVERTIME
    if (checkInHour >= 17) {
      newWorkType = 'OVERTIME';
    }
    // Nếu check-in vào thứ 7, CN → WEEKEND
    else if (checkInDayOfWeek === 0 || checkInDayOfWeek === 6) {
      newWorkType = 'WEEKEND';
    }
    // Còn lại → NORMAL
    else {
      newWorkType = 'NORMAL';
    }

    // Xóa ghi chú "Vắng mặt" (chỉ giữ lại các ghi chú khác nếu có)
    existingNotes.forEach(note => {
      if (!note.includes('Vắng mặt')) {
        noteUpdates.push(note);
      }
    });

    shouldUpdateWorkType = true;
    shouldUpdateNote = true;
  } else {
    // Nếu không phải vắng mặt, giữ lại tất cả note cũ
    existingNotes.forEach(note => {
      noteUpdates.push(note);
    });
  }

  // 1. Checkout thủ công (admin mở QR đặc biệt)
  if (session && session.is_manual) {
    noteUpdates.push('Checkout thủ công');
    shouldUpdateNote = true;
  }

  // 2. Làm thêm giờ (check-out sau 17:00 và chưa phải OT)
  // Lưu ý: Nếu check-in sau 17:00, work_type đã được xác định lại ở trên rồi
  if (now.getHours() >= 17 && newWorkType === 'NORMAL') {
    noteUpdates.push('Làm thêm giờ');
    newWorkType = 'OVERTIME';
    shouldUpdateNote = true;
    shouldUpdateWorkType = true;
  }

  // Cập nhật note và work_type nếu có thay đổi
  if (shouldUpdateNote || shouldUpdateWorkType) {
    const finalNote = noteUpdates.length > 0 ? noteUpdates.join(' | ') : null;
    
    if (shouldUpdateNote && shouldUpdateWorkType) {
      // Cập nhật cả note và work_type
      await pool.query(
        `UPDATE attendance_records 
         SET note = $1,
             work_type = $2
         WHERE id = $3`,
        [finalNote || '', newWorkType, record.id]
      );
      record.note = finalNote || '';
      record.work_type = newWorkType;
    } else if (shouldUpdateNote) {
      // Chỉ cập nhật note
      await pool.query(
        `UPDATE attendance_records 
         SET note = $1
         WHERE id = $2`,
        [finalNote || '', record.id]
      );
      record.note = finalNote || '';
    } else if (shouldUpdateWorkType) {
      // Chỉ cập nhật work_type
      await pool.query(
        `UPDATE attendance_records 
         SET work_type = $1
         WHERE id = $2`,
        [newWorkType, record.id]
      );
      record.work_type = newWorkType;
    }
  }

  return record;
};

// 🟢 Lấy lịch sử chấm công theo nhân viên
exports.getByEmployee = async (employeeId) => {
  const result = await pool.query(
    `
    SELECT id, work_date, check_in, check_out, total_hours, status, note
    FROM attendance_records
    WHERE employee_id = $1
    ORDER BY work_date DESC
    `,
    [employeeId]
  );
  return result.rows;
};

// � Lấy chấm công theo nhân viên và tháng (cho Manager xem báo cáo)
exports.getByEmployeeAndMonth = async (employeeId, month, year) => {
  const result = await pool.query(
    `
    SELECT id, work_date, check_in, check_out, total_hours, status, note, work_type
    FROM attendance_records
    WHERE employee_id = $1
      AND EXTRACT(MONTH FROM work_date) = $2
      AND EXTRACT(YEAR FROM work_date) = $3
    ORDER BY work_date DESC
    `,
    [employeeId, month, year]
  );
  return result.rows;
};

// �🟢 Admin xem toàn bộ bản ghi
exports.getAll = async () => {
  const result = await pool.query(
    `
    SELECT a.id, 
           a.employee_id,
           e.full_name AS employee_name, 
           d.name AS department, 
           a.work_date, 
           a.check_in AS check_in_time, 
           a.check_out AS check_out_time,
           a.total_hours, 
           a.status, 
           a.note
    FROM attendance_records a
    JOIN employees e ON e.id = a.employee_id
    LEFT JOIN departments d ON e.department_id = d.id
    ORDER BY a.work_date DESC, a.id DESC;
    `
  );
  return result.rows;
};

// 🤖 Tự động đóng ca cho nhân viên quên checkout (chạy lúc 18:00)
exports.autoCloseShift = async () => {
  const result = await pool.query(
    `
    UPDATE attendance_records
    SET check_out = work_date + TIME '17:00:00',
        total_hours = 8.0,
        status = 'completed',
        note = CASE 
          WHEN note IS NULL OR note = '' THEN 'Quên checkout - Tự động đóng ca'
          ELSE note || ' | Quên checkout'
        END
    WHERE work_date = CURRENT_DATE
      AND status = 'working'
      AND check_out IS NULL
    RETURNING id, employee_id;
    `
  );
  return result.rowCount; // Trả về số lượng nhân viên bị đóng ca tự động
};

// 🚫 Tự động ghi vắng mặt cho nhân viên chưa check-in sau 8:15 (chạy lúc 8:15)
exports.markAbsentForLateCheckIn = async () => {
  // Lấy danh sách nhân viên đã được duyệt (status = 'approved')
  const employees = await pool.query(
    `SELECT id FROM employees WHERE status = 'approved'`
  );
  
  let absentCount = 0;
  
  for (const emp of employees.rows) {
    // Kiểm tra xem nhân viên đã check-in hôm nay chưa
    const existing = await pool.query(
      `SELECT id FROM attendance_records 
       WHERE employee_id = $1 
       AND work_date = CURRENT_DATE
       AND (status != 'absent' OR status IS NULL)`,
      [emp.id]
    );
    
    // Nếu chưa check-in → Ghi vắng mặt
    if (existing.rowCount === 0) {
      // Kiểm tra xem đã có bản ghi vắng mặt chưa (tránh trùng lặp)
      const absentCheck = await pool.query(
        `SELECT id FROM attendance_records 
         WHERE employee_id = $1 
         AND work_date = CURRENT_DATE
         AND status = 'absent'`,
        [emp.id]
      );
      
      if (absentCheck.rowCount === 0) {
        await pool.query(
          `INSERT INTO attendance_records 
           (employee_id, work_date, status, work_type, note, check_in_method)
           VALUES ($1, CURRENT_DATE, 'absent', 'ABSENT', 'Vắng mặt - Tự động ghi nhận', 'AUTO')`,
          [emp.id]
        );
        absentCount++;
      }
    }
  }
  
  return absentCount;
};

// 🔄 Đảm bảo tất cả nhân viên đều có bản ghi chấm công trong ngày (chạy vào cuối ngày)
exports.ensureAllEmployeesHaveAttendanceRecord = async (targetDate = null) => {
  // Nếu không truyền targetDate thì dùng ngày hiện tại
  const date = targetDate || new Date().toISOString().split('T')[0];
  
  // Lấy danh sách nhân viên đã được duyệt (status = 'approved')
  const employees = await pool.query(
    `SELECT id FROM employees WHERE status = 'approved'`
  );
  
  let createdCount = 0;
  
  for (const emp of employees.rows) {
    // Kiểm tra xem nhân viên đã có bản ghi chấm công trong ngày chưa
    const existing = await pool.query(
      `SELECT id FROM attendance_records 
       WHERE employee_id = $1 
       AND work_date = $2`,
      [emp.id, date]
    );
    
    // Nếu chưa có bản ghi → Tạo bản ghi vắng mặt
    if (existing.rowCount === 0) {
      await pool.query(
        `INSERT INTO attendance_records 
         (employee_id, work_date, status, work_type, note, check_in_method)
         VALUES ($1, $2, 'absent', 'ABSENT', 'Vắng mặt - Tự động ghi nhận (cuối ngày)', 'AUTO')`,
        [emp.id, date]
      );
      createdCount++;
    }
  }
  
  return createdCount;
};
