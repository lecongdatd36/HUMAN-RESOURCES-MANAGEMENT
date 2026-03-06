const pool = require('../db/pool');
const payrollRepo = require('../repositories/payrollRepo');
const ApiResponse = require('../utils/response');

// 🧮 1️⃣ Tính lương cho 1 nhân viên
exports.calculateForEmployee = async (req, res) => {
  try {
    const { employee_id } = req.params;
    const { month, year } = req.query;

    // ✅ Validation
    if (!month || !year) {
      return ApiResponse.error(res, 'Tháng và năm là bắt buộc', 400);
    }

    const monthNum = parseInt(month, 10);
    const yearNum = parseInt(year, 10);

    if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
      return ApiResponse.error(res, 'Tháng không hợp lệ (1-12)', 400);
    }

    if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      return ApiResponse.error(res, 'Năm không hợp lệ', 400);
    }

    // Kiểm tra nhân viên có tồn tại không
    const empCheck = await pool.query('SELECT id, status FROM employees WHERE id = $1', [employee_id]);
    if (empCheck.rows.length === 0) {
      return ApiResponse.error(res, 'Không tìm thấy nhân viên', 404);
    }

    if (empCheck.rows[0].status !== 'approved') {
      return ApiResponse.error(res, 'Nhân viên chưa được duyệt, không thể tính lương', 400);
    }

    // ✅ Lấy dữ liệu chấm công trong tháng đó
    const summaryQuery = await pool.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE note = 'Đi trễ') AS late_days,
        COUNT(*) FILTER (WHERE note = 'Làm thêm giờ') AS ot_days,
        COALESCE(SUM(total_hours), 0) AS total_hours
      FROM attendance_records
      WHERE employee_id = $1
        AND EXTRACT(MONTH FROM work_date) = $2
        AND EXTRACT(YEAR FROM work_date) = $3;
      `,
      [employee_id, monthNum, yearNum]
    );

    const summary = summaryQuery.rows[0];

    const result = await payrollRepo.createPayroll(employee_id, summary, monthNum, yearNum);
    return ApiResponse.success(res, result, 'Tính lương thành công', 201);
  } catch (err) {
    console.error("❌ Lỗi calculateForEmployee:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🧾 2️⃣ Lấy danh sách bảng lương theo tháng
exports.getMonthlyPayrolls = async (req, res) => {
  try {
    let { month, year, status } = req.query;
    
    console.log('📥 Received query params:', { month, year, status, rawMonth: typeof month, rawYear: typeof year });
    
    // Parse month và year thành số
    month = parseInt(month, 10);
    year = parseInt(year, 10);
    
    console.log('📥 Parsed values:', { month, year, status });
    
    // Validation
    if (isNaN(month) || month < 1 || month > 12) {
      return ApiResponse.error(res, 'Tháng không hợp lệ (1-12)', 400);
    }
    
    if (isNaN(year) || year < 2000 || year > 2100) {
      return ApiResponse.error(res, 'Năm không hợp lệ', 400);
    }
    
    // Nếu có filter theo status
    if (status) {
      const data = await payrollRepo.getPayrollsByStatus(month, year, status);
      console.log('📊 getPayrollsByStatus result count:', data.length);
      return ApiResponse.success(res, data, 'Lấy danh sách bảng lương thành công');
    }
    
    const data = await payrollRepo.getAllPayrolls(month, year);
    console.log('📊 getAllPayrolls result count:', data.length);
    return ApiResponse.success(res, data, 'Lấy danh sách bảng lương thành công');
  } catch (err) {
    console.error('❌ Error in getMonthlyPayrolls:', err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 💰 3️⃣ Đánh dấu đã phát lương
exports.markAsPaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_method, payment_date, payment_note } = req.body;

    // Validation
    if (!payment_method) {
      return ApiResponse.error(res, 'Phương thức thanh toán là bắt buộc', 400);
    }

    const validMethods = ['BANK_TRANSFER', 'CASH', 'MOBILE_BANKING'];
    if (!validMethods.includes(payment_method)) {
      return ApiResponse.error(res, 'Phương thức thanh toán không hợp lệ', 400);
    }

    const result = await payrollRepo.markAsPaid(
      id,
      payment_method,
      payment_date || new Date().toISOString().split('T')[0],
      payment_note
    );

    return ApiResponse.success(res, result, 'Đánh dấu đã phát lương thành công');
  } catch (err) {
    console.error("❌ Lỗi markAsPaid:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 📋 4️⃣ Lấy chi tiết breakdown lương
exports.getPayrollDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const data = await payrollRepo.getPayrollDetails(id);
    
    if (!data) {
      return ApiResponse.error(res, 'Không tìm thấy bảng lương', 404);
    }

    return ApiResponse.success(res, data, 'Lấy chi tiết bảng lương thành công');
  } catch (err) {
    return ApiResponse.error(res, err.message, 500);
  }
};

// 🔄 5️⃣ Hủy trạng thái đã phát (chỉ khi chưa phát thực tế)
exports.cancelPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await payrollRepo.cancelPayment(id);
    return ApiResponse.success(res, result, 'Hủy trạng thái thanh toán thành công');
  } catch (err) {
    console.error("❌ Lỗi cancelPayment:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 💵 6️⃣ Trả lương cho một nhân viên
exports.paySalary = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_method, payment_date, payment_note } = req.body;

    // Validation
    if (!payment_method) {
      return ApiResponse.error(res, 'Phương thức thanh toán là bắt buộc', 400);
    }

    const validMethods = ['BANK_TRANSFER', 'CASH', 'MOBILE_BANKING'];
    if (!validMethods.includes(payment_method)) {
      return ApiResponse.error(res, 'Phương thức thanh toán không hợp lệ', 400);
    }

    // Kiểm tra bảng lương có tồn tại và ở trạng thái PENDING không
    const payrollCheck = await pool.query(
      'SELECT id, payment_status, total_salary, employee_id FROM payrolls WHERE id = $1',
      [id]
    );

    if (payrollCheck.rows.length === 0) {
      return ApiResponse.error(res, 'Không tìm thấy bảng lương', 404);
    }

    const payroll = payrollCheck.rows[0];
    if (payroll.payment_status === 'PAID') {
      return ApiResponse.error(res, 'Lương đã được trả rồi', 400);
    }

    if (payroll.payment_status === 'CANCELLED') {
      return ApiResponse.error(res, 'Bảng lương đã bị hủy, không thể trả lương', 400);
    }

    // Trả lương (đánh dấu đã phát)
    const result = await payrollRepo.markAsPaid(
      id,
      payment_method,
      payment_date || new Date().toISOString().split('T')[0],
      payment_note
    );

    // Lấy thông tin nhân viên để hiển thị
    const empInfo = await pool.query(
      'SELECT full_name, email, phone FROM employees WHERE id = $1',
      [payroll.employee_id]
    );

    return ApiResponse.success(res, {
      ...result,
      employee_name: empInfo.rows[0]?.full_name || 'N/A'
    }, `Trả lương thành công cho nhân viên ${empInfo.rows[0]?.full_name || ''}`);
  } catch (err) {
    console.error("❌ Lỗi paySalary:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};

// 💵 7️⃣ Trả lương hàng loạt cho nhiều nhân viên
exports.paySalaryBatch = async (req, res) => {
  try {
    const { payroll_ids, payment_method, payment_date, payment_note } = req.body;

    // Validation
    if (!payroll_ids || !Array.isArray(payroll_ids) || payroll_ids.length === 0) {
      return ApiResponse.error(res, 'Danh sách bảng lương là bắt buộc', 400);
    }

    if (!payment_method) {
      return ApiResponse.error(res, 'Phương thức thanh toán là bắt buộc', 400);
    }

    const validMethods = ['BANK_TRANSFER', 'CASH', 'MOBILE_BANKING'];
    if (!validMethods.includes(payment_method)) {
      return ApiResponse.error(res, 'Phương thức thanh toán không hợp lệ', 400);
    }

    const results = {
      success: [],
      failed: [],
      total_amount: 0
    };

    // Xử lý từng bảng lương
    for (const payrollId of payroll_ids) {
      try {
        // Kiểm tra bảng lương
        const payrollCheck = await pool.query(
          'SELECT id, payment_status, total_salary, employee_id FROM payrolls WHERE id = $1',
          [payrollId]
        );

        if (payrollCheck.rows.length === 0) {
          results.failed.push({
            payroll_id: payrollId,
            reason: 'Không tìm thấy bảng lương'
          });
          continue;
        }

        const payroll = payrollCheck.rows[0];
        if (payroll.payment_status === 'PAID') {
          results.failed.push({
            payroll_id: payrollId,
            reason: 'Lương đã được trả rồi'
          });
          continue;
        }

        if (payroll.payment_status === 'CANCELLED') {
          results.failed.push({
            payroll_id: payrollId,
            reason: 'Bảng lương đã bị hủy'
          });
          continue;
        }

        // Trả lương
        await payrollRepo.markAsPaid(
          payrollId,
          payment_method,
          payment_date || new Date().toISOString().split('T')[0],
          payment_note
        );

        // Lấy thông tin nhân viên
        const empInfo = await pool.query(
          'SELECT full_name FROM employees WHERE id = $1',
          [payroll.employee_id]
        );

        results.success.push({
          payroll_id: payrollId,
          employee_name: empInfo.rows[0]?.full_name || 'N/A',
          amount: payroll.total_salary
        });

        results.total_amount += parseFloat(payroll.total_salary || 0);
      } catch (err) {
        results.failed.push({
          payroll_id: payrollId,
          reason: err.message
        });
      }
    }

    return ApiResponse.success(res, {
      success_count: results.success.length,
      failed_count: results.failed.length,
      total_amount: results.total_amount,
      details: results
    }, `Trả lương hàng loạt: ${results.success.length} thành công, ${results.failed.length} thất bại`);
  } catch (err) {
    console.error("❌ Lỗi paySalaryBatch:", err);
    return ApiResponse.error(res, err.message, 500);
  }
};
