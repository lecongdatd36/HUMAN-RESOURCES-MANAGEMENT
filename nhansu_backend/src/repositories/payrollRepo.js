const pool = require('../db/pool');

// 🧮 Tính lương cho 1 nhân viên (SỬ DỤNG BẬC LƯƠNG)
exports.createPayroll = async (employeeId, summary, month, year) => {
  // 🔍 Lấy thông tin nhân viên + bậc lương
  const empRes = await pool.query(
    `SELECT 
      e.id,
      e.join_date,
      e.salary_grade_id,
      sg.base_salary,
      sg.coefficient,
      sg.allowance,
      sg.grade_name
    FROM employees e
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE e.id = $1`,
    [employeeId]
  );

  const emp = empRes.rows[0];
  if (!emp) throw new Error('Không tìm thấy nhân viên');

  // ⚠️ QUAN TRỌNG: Nếu chưa gán bậc lương thì báo lỗi
  if (!emp.salary_grade_id) {
    throw new Error(`Nhân viên chưa được gán bậc lương. Vui lòng gán bậc lương trước khi tính lương!`);
  }

  const baseSalary = parseFloat(emp.base_salary) || 0;
  const coefficient = parseFloat(emp.coefficient) || 1;
  const allowance = parseFloat(emp.allowance) || 0;

  const joinDate = new Date(emp.join_date);
  const m = parseInt(month, 10);
  const y = parseInt(year, 10);
  const targetDate = new Date(y, m - 1, 1);

  // 🕒 Tính số năm công tác (thâm niên) chính xác hơn
  function calculateYearsWorked(joinDate, targetDate) {
    const join = new Date(joinDate);
    const target = new Date(targetDate);
    
    let years = target.getFullYear() - join.getFullYear();
    const monthDiff = target.getMonth() - join.getMonth();
    
    // Nếu chưa đến tháng kỷ niệm hoặc chưa đến ngày trong tháng
    if (monthDiff < 0 || (monthDiff === 0 && target.getDate() < join.getDate())) {
      years--;
    }
    
    return Math.max(0, years);
  }

  const yearsWorked = calculateYearsWorked(joinDate, targetDate);

  // 🎖️ Thưởng thâm niên: Tính theo % lương cơ bản (theo chuẩn thực tế)
  let seniorityRate = 0;
  if (yearsWorked >= 1 && yearsWorked < 3) {
    seniorityRate = 0.05;  // 5% cho 1-3 năm
  } else if (yearsWorked >= 3 && yearsWorked < 5) {
    seniorityRate = 0.10;  // 10% cho 3-5 năm
  } else if (yearsWorked >= 5) {
    seniorityRate = 0.15;  // 15% cho 5+ năm
  }
  const seniorityBonus = (baseSalary * coefficient) * seniorityRate;

  // � Đếm ngày công theo loại ca
  // ⚠️ QUAN TRỌNG: Chỉ tính các bản ghi đã hoàn thành (có check-out) và không phải vắng mặt
  // Loại bỏ: status = 'absent', work_type = 'ABSENT'
  const attendanceResult = await pool.query(
    `SELECT 
      work_type,
      COUNT(*) as count,
      SUM(total_hours) as total_hours
     FROM attendance_records
     WHERE employee_id = $1 
     AND EXTRACT(MONTH FROM work_date) = $2
     AND EXTRACT(YEAR FROM work_date) = $3
     AND status = 'completed'
     AND work_type != 'ABSENT'
     AND check_out IS NOT NULL
     GROUP BY work_type`,
    [employeeId, month, year]
  );

  const attendanceByType = {};
  attendanceResult.rows.forEach(row => {
    attendanceByType[row.work_type] = {
      count: parseInt(row.count),
      hours: parseFloat(row.total_hours) || 0
    };
  });

  // 💰 Tính lương theo từng loại ca (THEO CHUẨN THỰC TẾ):
  const normalDays = attendanceByType.NORMAL?.count || 0;
  const normalHours = attendanceByType.NORMAL?.hours || 0;
  const overtimeDays = attendanceByType.OVERTIME?.count || 0;
  const overtimeHours = attendanceByType.OVERTIME?.hours || 0;
  const weekendDays = attendanceByType.WEEKEND?.count || 0;
  const weekendHours = attendanceByType.WEEKEND?.hours || 0;
  const holidayDays = attendanceByType.HOLIDAY?.count || 0;
  const holidayHours = attendanceByType.HOLIDAY?.hours || 0;

  // 📐 Tính lương/giờ chuẩn (22 ngày × 8 giờ = 176 giờ/tháng)
  const standardHoursPerMonth = 22 * 8; // 176 giờ
  const hourlyRate = (baseSalary * coefficient) / standardHoursPerMonth;

  // 1️⃣ Lương ngày thường: Tính theo giờ thực tế
  // Nếu không có giờ, tính theo ngày (tương thích ngược)
  const normalSalary = normalHours > 0 
    ? (normalHours * hourlyRate)
    : (baseSalary * coefficient * normalDays) / 22;

  // 2️⃣ Làm thêm giờ: Tính theo giờ × hệ số 1.5 (theo Bộ luật Lao động)
  // Làm thêm giờ ngày thường = số giờ × lương/giờ × 1.5
  const overtimeSalary = overtimeHours > 0
    ? (overtimeHours * hourlyRate * 1.5)
    : (baseSalary * coefficient * overtimeDays) / 22 * 1.5; // Fallback nếu không có giờ

  // 3️⃣ Cuối tuần: Lương × 1.5 (theo giờ thực tế)
  const weekendSalary = weekendHours > 0
    ? (weekendHours * hourlyRate * 1.5)
    : (baseSalary * coefficient * weekendDays) / 22 * 1.5;

  // 4️⃣ Ngày lễ: Lương × 2.0 (theo giờ thực tế)
  const holidaySalary = holidayHours > 0
    ? (holidayHours * hourlyRate * 2.0)
    : (baseSalary * coefficient * holidayDays) / 22 * 2.0;

  // 💵 Thưởng/phạt bổ sung
  const deductionPerLate = 20000;
  // Lưu ý: Không phạt check-in thủ công vì:
  // 1. Đã có phạt "missing check-in" (50k/ngày) cho trường hợp không check-in
  // 2. Check-in thủ công vẫn là check-in hợp lệ, chỉ khác phương thức
  // 3. Không công bằng khi phạt nhân viên khi admin tạo QR thủ công (trường hợp đặc biệt)
  const deductionPerManualCheckOut = 10000;  // Phạt quên check-out thủ công
  const deductionPerMissingCheckIn = 50000;  // Phạt không check-in (50k/ngày)
  const deductionPerMissingCheckOut = 30000; // Phạt không check-out (30k/ngày)

  const latePenalty = summary.late_days * deductionPerLate;

  // Không phạt check-in thủ công nữa
  const manualCheckInPenalty = 0;

  // Đếm số lần check-out thủ công (dựa vào note 'Checkout thủ công')
  const manualCheckoutsResult = await pool.query(
    `SELECT COUNT(*) as count 
     FROM attendance_records 
     WHERE employee_id = $1 
     AND note LIKE '%Checkout thủ công%'
     AND EXTRACT(MONTH FROM work_date) = $2
     AND EXTRACT(YEAR FROM work_date) = $3`,
    [employeeId, month, year]
  );
  const manualCheckouts = parseInt(manualCheckoutsResult.rows[0].count) || 0;
  const manualCheckOutPenalty = manualCheckouts * deductionPerManualCheckOut;

  // 🔍 Đếm số ngày không có check-in (hoàn toàn không có bản ghi chấm công)
  // Tính số ngày làm việc trong tháng (thứ 2-6, không tính ngày lễ)
  const daysInMonth = new Date(year, month, 0).getDate();
  let workingDaysInMonth = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    // Chỉ tính thứ 2-6 (1-5)
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      workingDaysInMonth++;
    }
  }

  // Số ngày đã có chấm công (có check-in)
  const totalAttendanceDays = normalDays + overtimeDays + weekendDays + holidayDays;
  
  // Số ngày không có check-in = Tổng ngày làm việc - Số ngày đã chấm công
  const missingCheckInDays = Math.max(0, workingDaysInMonth - totalAttendanceDays);
  const missingCheckInPenalty = missingCheckInDays * deductionPerMissingCheckIn;

  // 🔍 Đếm số ngày có check-in nhưng không có check-out
  const missingCheckOutResult = await pool.query(
    `SELECT COUNT(*) as count 
     FROM attendance_records 
     WHERE employee_id = $1 
     AND EXTRACT(MONTH FROM work_date) = $2
     AND EXTRACT(YEAR FROM work_date) = $3
     AND (check_out IS NULL OR status = 'working' OR status = 'absent')`,
    [employeeId, month, year]
  );
  const missingCheckOutDays = parseInt(missingCheckOutResult.rows[0].count) || 0;
  const missingCheckOutPenalty = missingCheckOutDays * deductionPerMissingCheckOut;

  // 🧮 Tính lương gộp (GROSS) = Lương các ca + Thâm niên + Phụ cấp - Phạt
  // Đảm bảo tất cả giá trị đều là số hợp lệ
  const grossSalary = (
    (parseFloat(normalSalary) || 0) +
    (parseFloat(overtimeSalary) || 0) +
    (parseFloat(weekendSalary) || 0) +
    (parseFloat(holidaySalary) || 0) +
    (parseFloat(seniorityBonus) || 0) +
    (parseFloat(allowance) || 0) -
    (parseFloat(latePenalty) || 0) -
    (parseFloat(manualCheckInPenalty) || 0) -
    (parseFloat(manualCheckOutPenalty) || 0) -
    (parseFloat(missingCheckInPenalty) || 0) -
    (parseFloat(missingCheckOutPenalty) || 0)
  );
  
  // Kiểm tra NaN và đảm bảo kết quả là số hợp lệ
  if (isNaN(grossSalary) || !isFinite(grossSalary)) {
    console.error(`❌ Lỗi tính lương cho nhân viên ${employeeId}: grossSalary = ${grossSalary}`);
    console.error(`   normalSalary: ${normalSalary}, overtimeSalary: ${overtimeSalary}`);
    console.error(`   seniorityBonus: ${seniorityBonus}, allowance: ${allowance}`);
    throw new Error('Lỗi tính lương: Kết quả không hợp lệ (NaN)');
  }

  // 💰 Tính các khoản trừ (BHXH, BHYT, BHTN, Thuế TNCN)
  const baseSalaryForInsurance = baseSalary * coefficient; // Lương cơ bản để tính BHXH
  
  // BHXH: 8% lương cơ bản
  const socialInsurance = baseSalaryForInsurance * 0.08;
  
  // BHYT: 1.5% lương cơ bản
  const healthInsurance = baseSalaryForInsurance * 0.015;
  
  // BHTN: 1% lương cơ bản
  const unemploymentInsurance = baseSalaryForInsurance * 0.01;
  
  // Tổng các khoản bảo hiểm
  const totalInsurance = socialInsurance + healthInsurance + unemploymentInsurance;
  
  // Thuế TNCN: Tính theo bậc thuế (nếu lương > 11 triệu)
  let personalIncomeTax = 0;
  const taxableIncome = grossSalary - totalInsurance - 11000000; // Trừ giảm trừ 11 triệu
  
  if (taxableIncome > 0) {
    // Tính theo bậc thuế (theo quy định hiện hành)
    if (taxableIncome <= 5000000) {
      personalIncomeTax = taxableIncome * 0.05; // 5%
    } else if (taxableIncome <= 10000000) {
      personalIncomeTax = 250000 + (taxableIncome - 5000000) * 0.10; // 10%
    } else if (taxableIncome <= 18000000) {
      personalIncomeTax = 750000 + (taxableIncome - 10000000) * 0.15; // 15%
    } else if (taxableIncome <= 32000000) {
      personalIncomeTax = 1950000 + (taxableIncome - 18000000) * 0.20; // 20%
    } else if (taxableIncome <= 52000000) {
      personalIncomeTax = 4750000 + (taxableIncome - 32000000) * 0.25; // 25%
    } else if (taxableIncome <= 80000000) {
      personalIncomeTax = 9750000 + (taxableIncome - 52000000) * 0.30; // 30%
    } else {
      personalIncomeTax = 18150000 + (taxableIncome - 80000000) * 0.35; // 35%
    }
  }
  
  // Lương thực nhận (NET) = Lương gộp - BHXH - BHYT - BHTN - Thuế TNCN
  const netSalary = grossSalary - totalInsurance - personalIncomeTax;
  
  // Tương thích ngược: total_salary = gross_salary (để không phá vỡ code cũ)
  const totalSalary = grossSalary;

  // ✅ Kiểm tra xem đã tính lương cho tháng này chưa
  const existingPayroll = await pool.query(
    `SELECT id, payment_status FROM payrolls 
     WHERE employee_id = $1 AND month = $2 AND year = $3`,
    [employeeId, month, year]
  );

  // Nếu đã tồn tại và đã phát lương, không cho phép tính lại
  if (existingPayroll.rows.length > 0) {
    const existing = existingPayroll.rows[0];
    if (existing.payment_status === 'PAID') {
      throw new Error('Không thể tính lại lương đã được phát. Vui lòng tạo bản ghi mới hoặc cập nhật bản ghi cũ.');
    }
    // Nếu chưa phát, cập nhật bản ghi cũ
    // Cộng missing check-in/out penalty vào manual penalty
    const totalManualCheckInPenalty = manualCheckInPenalty + missingCheckInPenalty;
    const totalManualCheckOutPenalty = manualCheckOutPenalty + missingCheckOutPenalty;
    
    const result = await pool.query(
      `
      UPDATE payrolls SET
        total_hours = $2,
        late_days = $3,
        ot_days = $4,
        base_salary = $5,
        seniority_bonus = $6,
        total_salary = $7,
        gross_salary = $7,
        normal_salary = $8,
        overtime_salary = $9,
        weekend_salary = $10,
        holiday_salary = $11,
        late_penalty = $12,
        manual_checkin_penalty = $13,
        manual_checkout_penalty = $14,
        normal_hours = $15,
        overtime_hours = $16,
        weekend_hours = $17,
        holiday_hours = $18,
        social_insurance = $19,
        health_insurance = $20,
        unemployment_insurance = $21,
        personal_income_tax = $22,
        net_salary = $23,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *;
      `,
      [
        existing.id,
        summary.total_hours,
        summary.late_days,
        overtimeDays + weekendDays + holidayDays,
        baseSalary,
        seniorityBonus,
        totalSalary,
        normalSalary,
        overtimeSalary,
        weekendSalary,
        holidaySalary,
        latePenalty,
        totalManualCheckInPenalty,
        totalManualCheckOutPenalty,
        normalHours,
        overtimeHours,
        weekendHours,
        holidayHours,
        socialInsurance,
        healthInsurance,
        unemploymentInsurance,
        personalIncomeTax,
        netSalary
      ]
    );
    return result.rows[0];
  }

  // 💾 Lưu vào DB với đầy đủ breakdown
  // Cộng missing check-in/out penalty vào manual penalty
  const totalManualCheckInPenalty = manualCheckInPenalty + missingCheckInPenalty;
  const totalManualCheckOutPenalty = manualCheckOutPenalty + missingCheckOutPenalty;
  
  const result = await pool.query(
    `
    INSERT INTO payrolls (
      employee_id, month, year, total_hours, late_days, ot_days, 
      base_salary, seniority_bonus, total_salary, gross_salary,
      normal_salary, overtime_salary, weekend_salary, holiday_salary,
      late_penalty, manual_checkin_penalty, manual_checkout_penalty,
      normal_hours, overtime_hours, weekend_hours, holiday_hours,
      social_insurance, health_insurance, unemployment_insurance,
      personal_income_tax, net_salary,
      payment_status
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
    RETURNING *;
    `,
    [
      employeeId,
      month,
      year,
      summary.total_hours,
      summary.late_days,
      overtimeDays + weekendDays + holidayDays,
      baseSalary,
      seniorityBonus,
      totalSalary, // total_salary = gross_salary (tương thích ngược)
      totalSalary, // gross_salary
      normalSalary,
      overtimeSalary,
      weekendSalary,
      holidaySalary,
      latePenalty,
      totalManualCheckInPenalty,
      totalManualCheckOutPenalty,
      normalHours,
      overtimeHours,
      weekendHours,
      holidayHours,
      socialInsurance,
      healthInsurance,
      unemploymentInsurance,
      personalIncomeTax,
      netSalary,
      'PENDING' // Mặc định chờ phát lương
    ]
  );

  return result.rows[0];
};

// 📊 Lấy danh sách bảng lương theo tháng
exports.getAllPayrolls = async (month, year) => {
  const result = await pool.query(
    `
    SELECT 
      p.id,
      p.employee_id,
      p.month,
      p.year,
      p.total_hours,
      p.late_days,
      p.ot_days,
      COALESCE(p.base_salary, 0) as base_salary,
      COALESCE(p.seniority_bonus, 0) as seniority_bonus,
      COALESCE(p.total_salary, 0) as total_salary,
      COALESCE(p.gross_salary, p.total_salary, 0) as gross_salary,
      COALESCE(p.net_salary, 0) as net_salary,
      COALESCE(p.social_insurance, 0) as social_insurance,
      COALESCE(p.health_insurance, 0) as health_insurance,
      COALESCE(p.unemployment_insurance, 0) as unemployment_insurance,
      COALESCE(p.personal_income_tax, 0) as personal_income_tax,
      COALESCE(p.payment_status, 'PENDING') as payment_status,
      p.payment_date,
      p.payment_method,
      p.payment_note,
      COALESCE(p.late_penalty, 0) as late_penalty,
      COALESCE(p.manual_checkin_penalty, 0) as manual_checkin_penalty,
      COALESCE(p.manual_checkout_penalty, 0) as manual_checkout_penalty,
      COALESCE(p.overtime_salary, 0) as overtime_salary,
      COALESCE(p.weekend_salary, 0) as weekend_salary,
      COALESCE(p.holiday_salary, 0) as holiday_salary,
      e.full_name,
      e.salary_rate,
      sg.grade_name,
      sg.base_salary as grade_base_salary,
      sg.coefficient,
      sg.allowance as grade_allowance
    FROM payrolls p
    JOIN employees e ON e.id = p.employee_id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE p.month = $1 AND p.year = $2
    ORDER BY e.full_name;
    `,
    [month, year]
  );
  return result.rows;
};

// 📊 Lấy danh sách bảng lương theo trạng thái thanh toán
exports.getPayrollsByStatus = async (month, year, status) => {
  const result = await pool.query(
    `
    SELECT 
      p.id,
      p.employee_id,
      p.month,
      p.year,
      p.total_hours,
      p.late_days,
      p.ot_days,
      COALESCE(p.base_salary, 0) as base_salary,
      COALESCE(p.seniority_bonus, 0) as seniority_bonus,
      COALESCE(p.total_salary, 0) as total_salary,
      COALESCE(p.gross_salary, p.total_salary, 0) as gross_salary,
      COALESCE(p.net_salary, 0) as net_salary,
      COALESCE(p.social_insurance, 0) as social_insurance,
      COALESCE(p.health_insurance, 0) as health_insurance,
      COALESCE(p.unemployment_insurance, 0) as unemployment_insurance,
      COALESCE(p.personal_income_tax, 0) as personal_income_tax,
      COALESCE(p.payment_status, 'PENDING') as payment_status,
      p.payment_date,
      p.payment_method,
      p.payment_note,
      COALESCE(p.late_penalty, 0) as late_penalty,
      COALESCE(p.manual_checkin_penalty, 0) as manual_checkin_penalty,
      COALESCE(p.manual_checkout_penalty, 0) as manual_checkout_penalty,
      COALESCE(p.overtime_salary, 0) as overtime_salary,
      COALESCE(p.weekend_salary, 0) as weekend_salary,
      COALESCE(p.holiday_salary, 0) as holiday_salary,
      e.full_name,
      e.salary_rate,
      e.phone,
      e.email,
      sg.grade_name,
      sg.base_salary as grade_base_salary,
      sg.coefficient,
      sg.allowance as grade_allowance
    FROM payrolls p
    JOIN employees e ON e.id = p.employee_id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE p.month = $1 AND p.year = $2 AND COALESCE(p.payment_status, 'PENDING') = $3
    ORDER BY e.full_name;
    `,
    [month, year, status]
  );
  return result.rows;
};

// 💰 Đánh dấu đã phát lương
exports.markAsPaid = async (payrollId, paymentMethod, paymentDate, paymentNote) => {
  // Kiểm tra bảng lương có tồn tại không
  const check = await pool.query('SELECT id, payment_status FROM payrolls WHERE id = $1', [payrollId]);
  
  if (check.rows.length === 0) {
    throw new Error('Không tìm thấy bảng lương');
  }

  if (check.rows[0].payment_status === 'PAID') {
    throw new Error('Lương đã được đánh dấu là đã phát');
  }

  const result = await pool.query(
    `
    UPDATE payrolls SET
      payment_status = 'PAID',
      payment_method = $1,
      payment_date = $2,
      payment_note = $3,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING *;
    `,
    [paymentMethod, paymentDate, paymentNote || null, payrollId]
  );

  return result.rows[0];
};

// 📋 Lấy chi tiết breakdown lương
exports.getPayrollDetails = async (payrollId) => {
  const result = await pool.query(
    `
    SELECT 
      p.*,
      e.full_name,
      e.phone,
      e.email,
      e.employee_code,
      d.name AS department_name,
      sg.grade_name,
      sg.base_salary as grade_base_salary,
      sg.coefficient,
      sg.allowance as grade_allowance
    FROM payrolls p
    JOIN employees e ON e.id = p.employee_id
    LEFT JOIN departments d ON e.department_id = d.id
    LEFT JOIN salary_grades sg ON e.salary_grade_id = sg.id
    WHERE p.id = $1;
    `,
    [payrollId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const payroll = result.rows[0];

  // Tính toán breakdown chi tiết
  const breakdown = {
    normal_salary: parseFloat(payroll.normal_salary || 0),
    overtime_salary: parseFloat(payroll.overtime_salary || 0),
    weekend_salary: parseFloat(payroll.weekend_salary || 0),
    holiday_salary: parseFloat(payroll.holiday_salary || 0),
    seniority_bonus: parseFloat(payroll.seniority_bonus || 0),
    allowance: parseFloat(payroll.grade_allowance || 0),
    hours: {
      normal_hours: parseFloat(payroll.normal_hours || 0),
      overtime_hours: parseFloat(payroll.overtime_hours || 0),
      weekend_hours: parseFloat(payroll.weekend_hours || 0),
      holiday_hours: parseFloat(payroll.holiday_hours || 0),
      total_hours: parseFloat(payroll.total_hours || 0)
    },
    deductions: {
      late_penalty: parseFloat(payroll.late_penalty || 0),
      manual_checkin_penalty: parseFloat(payroll.manual_checkin_penalty || 0),
      manual_checkout_penalty: parseFloat(payroll.manual_checkout_penalty || 0),
      total_penalties: parseFloat(payroll.late_penalty || 0) + 
                      parseFloat(payroll.manual_checkin_penalty || 0) + 
                      parseFloat(payroll.manual_checkout_penalty || 0)
    },
    insurance: {
      social_insurance: parseFloat(payroll.social_insurance || 0),
      health_insurance: parseFloat(payroll.health_insurance || 0),
      unemployment_insurance: parseFloat(payroll.unemployment_insurance || 0),
      total: parseFloat(payroll.social_insurance || 0) + 
             parseFloat(payroll.health_insurance || 0) + 
             parseFloat(payroll.unemployment_insurance || 0)
    },
    tax: {
      personal_income_tax: parseFloat(payroll.personal_income_tax || 0)
    },
    gross_salary: parseFloat(payroll.gross_salary || payroll.total_salary || 0),
    net_salary: parseFloat(payroll.net_salary || 0),
    total_salary: parseFloat(payroll.total_salary || 0) // Tương thích ngược
  };

  return {
    ...payroll,
    breakdown
  };
};

// 🔄 Hủy trạng thái thanh toán (chỉ khi chưa phát thực tế)
exports.cancelPayment = async (payrollId) => {
  const check = await pool.query('SELECT id, payment_status FROM payrolls WHERE id = $1', [payrollId]);
  
  if (check.rows.length === 0) {
    throw new Error('Không tìm thấy bảng lương');
  }

  if (check.rows[0].payment_status === 'PAID') {
    throw new Error('Không thể hủy lương đã được phát. Vui lòng liên hệ quản trị viên.');
  }

  const result = await pool.query(
    `
    UPDATE payrolls SET
      payment_status = 'CANCELLED',
      payment_method = NULL,
      payment_date = NULL,
      payment_note = NULL,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *;
    `,
    [payrollId]
  );

  return result.rows[0];
};
