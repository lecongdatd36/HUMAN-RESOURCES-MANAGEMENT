// Format currency
function formatCurrency(amount) {
    // Xử lý null, undefined, NaN, hoặc string
    if (amount === null || amount === undefined || amount === '' || isNaN(amount)) {
        return '0 ₫';
    }
    
    // Parse thành số nếu là string
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(numAmount)) {
        return '0 ₫';
    }
    
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(numAmount);
}

// Load and display payroll
async function loadPayroll(month, year, status = '') {
    // Đảm bảo month và year là số
    month = parseInt(month) || new Date().getMonth() + 1;
    year = parseInt(year) || new Date().getFullYear();
    
    let url = `/api/payroll/monthly?month=${month}&year=${year}`;
    if (status) {
        url += `&status=${status}`;
    }
    
    console.log('📊 Loading payroll:', { month, year, status, url });
    
    // Destroy DataTable trước để tránh cache
    if ($.fn.DataTable.isDataTable('#payrollTable')) {
        $('#payrollTable').DataTable().destroy();
    }
    
    const tableBody = $('#payrollTable tbody');
    if (tableBody.length === 0) {
        console.error('❌ Không tìm thấy tbody của bảng');
        return;
    }
    
    // Clear và hiển thị loading
    tableBody.empty();
    tableBody.append('<tr><td colspan="16" class="text-center"><i class="fas fa-spinner fa-spin"></i> Đang tải...</td></tr>');
    
    try {
        const result = await apiCall(url);

        if (!result || !result.success) {
            tableBody.empty();
            tableBody.append(`<tr><td colspan="16" class="text-center text-danger">${result?.message || 'Không thể tải danh sách lương'}</td></tr>`);
            return;
        }

        const payrolls = result.data || [];
        tableBody.empty();

        console.log('📊 Payrolls received:', payrolls.length, 'records for month', month, 'year', year);
        
        if (payrolls.length === 0) {
            tableBody.append(`<tr><td colspan="16" class="text-center text-muted">Không có dữ liệu lương cho tháng ${month}/${year}</td></tr>`);
        } else {
            // Log một vài records để debug
            console.log('📊 Sample records:', payrolls.slice(0, 3).map(p => ({ 
                id: p.id, 
                month: p.month, 
                year: p.year,
                name: p.full_name,
                social_insurance: p.social_insurance,
                health_insurance: p.health_insurance,
                unemployment_insurance: p.unemployment_insurance,
                gross_salary: p.gross_salary,
                net_salary: p.net_salary
            })));
            
            payrolls.forEach(pay => {
            // Lấy các khoản phạt từ database (đã tính sẵn)
            const latePenalty = parseFloat(pay.late_penalty) || 0;
            const checkInPenalty = parseFloat(pay.manual_checkin_penalty) || 0;
            const checkOutPenalty = parseFloat(pay.manual_checkout_penalty) || 0;
            const totalPenalty = latePenalty + checkInPenalty + checkOutPenalty;
            
            // Lấy các khoản thưởng từ database
            const overtimeBonus = parseFloat(pay.overtime_salary) || 0;
            const weekendBonus = parseFloat(pay.weekend_salary) || 0;
            const holidayBonus = parseFloat(pay.holiday_salary) || 0;
            // Thưởng OT = Overtime salary - (base salary cho OT days)
            // Hoặc tính đơn giản: 50k/ngày OT
            const otBonus = (pay.ot_days || 0) * 50000;

            // Hiển thị thông tin bậc lương
            let gradeInfo = '<span class="text-muted">Chưa có</span>';
            if (pay.grade_name) {
                gradeInfo = `
                    <strong>${pay.grade_name}</strong><br>
                    <small class="text-muted">
                        ${formatCurrency(pay.grade_base_salary || 0)} × ${pay.coefficient || 1.0}
                    </small>
                `;
            }

            // Hiển thị trạng thái
            let statusBadge = '';
            if (pay.payment_status === 'PAID') {
                statusBadge = '<span class="badge badge-success">Đã trả</span>';
            } else if (pay.payment_status === 'PENDING') {
                statusBadge = '<span class="badge badge-warning">Chờ trả</span>';
            } else if (pay.payment_status === 'CANCELLED') {
                statusBadge = '<span class="badge badge-danger">Đã hủy</span>';
            } else {
                statusBadge = '<span class="badge badge-secondary">Chưa xác định</span>';
            }

            // Nút thao tác - dùng net_salary (lương thực nhận) để trả
            const netSalaryForBtn = parseFloat(pay.net_salary || pay.gross_salary || pay.total_salary) || 0;
            let actionBtn = '';
            if (pay.payment_status === 'PENDING') {
                actionBtn = `<button class="btn btn-sm btn-success pay-btn" data-id="${pay.id}" data-name="${pay.full_name || pay.employee_id}" data-amount="${netSalaryForBtn}">
                    <i class="fas fa-money-bill-wave"></i> Trả lương
                </button>`;
            } else if (pay.payment_status === 'PAID') {
                actionBtn = `<span class="text-muted">Đã trả</span>`;
            } else {
                actionBtn = `<span class="text-muted">-</span>`;
            }

            // Parse các giá trị lương mới
            const grossSalary = parseFloat(pay.gross_salary || pay.total_salary) || 0;
            const socialInsurance = parseFloat(pay.social_insurance || 0);
            const healthInsurance = parseFloat(pay.health_insurance || 0);
            const unemploymentInsurance = parseFloat(pay.unemployment_insurance || 0);
            const totalInsurance = socialInsurance + healthInsurance + unemploymentInsurance;
            const personalIncomeTax = parseFloat(pay.personal_income_tax || 0);
            const netSalary = parseFloat(pay.net_salary || 0);
            
            // Debug: Log giá trị bảo hiểm
            if (pay.id === payrolls[0]?.id) {
                console.log('🔍 Debug bảo hiểm cho nhân viên đầu tiên:', {
                    id: pay.id,
                    name: pay.full_name,
                    social_insurance_raw: pay.social_insurance,
                    social_insurance_parsed: socialInsurance,
                    health_insurance_raw: pay.health_insurance,
                    health_insurance_parsed: healthInsurance,
                    unemployment_insurance_raw: pay.unemployment_insurance,
                    unemployment_insurance_parsed: unemploymentInsurance,
                    totalInsurance: totalInsurance
                });
            }
            
            // Hiển thị BHXH/BHYT/BHTN (luôn hiển thị, kể cả khi = 0)
            let insuranceDisplay = `
                <div>
                    <strong>${formatCurrency(totalInsurance)}</strong>
                    <br>
                    <small class="text-muted">
                        BHXH: ${formatCurrency(socialInsurance)}<br>
                        BHYT: ${formatCurrency(healthInsurance)}<br>
                        BHTN: ${formatCurrency(unemploymentInsurance)}
                    </small>
                </div>
            `;
            
            const row = `
                <tr>
                    <td>${pay.id}</td>
                    <td>${pay.full_name || pay.employee_id}</td>
                    <td>${gradeInfo}</td>
                    <td>${pay.month}/${pay.year}</td>
                    <td class="${pay.late_days > 0 ? 'text-danger' : ''}">${pay.late_days || 0}</td>
                    <td class="${pay.ot_days > 0 ? 'text-success' : ''}">${pay.ot_days || 0}</td>
                    <td>${pay.total_hours || 0} giờ</td>
                    <td>${formatCurrency(pay.base_salary || 0)}</td>
                    <td class="text-danger">
                        ${totalPenalty > 0 ? `
                            <div>
                                <strong>${formatCurrency(totalPenalty)}</strong>
                                <br>
                                <small class="text-muted">
                                    ${latePenalty > 0 ? `Đi trễ: ${formatCurrency(latePenalty)}<br>` : ''}
                                    ${checkInPenalty > 0 ? `Không check-in: ${formatCurrency(checkInPenalty)}<br>` : ''}
                                    ${checkOutPenalty > 0 ? `Không check-out: ${formatCurrency(checkOutPenalty)}` : ''}
                                </small>
                            </div>
                        ` : formatCurrency(0)}
                    </td>
                    <td class="text-success">
                        ${otBonus > 0 ? `
                            <strong>${formatCurrency(otBonus)}</strong>
                            <br>
                            <small class="text-muted">${pay.ot_days || 0} ngày × 50k</small>
                        ` : formatCurrency(0)}
                    </td>
                    <td><strong class="text-primary">${formatCurrency(grossSalary)}</strong></td>
                    <td class="text-info">${insuranceDisplay}</td>
                    <td class="text-warning">${personalIncomeTax > 0 ? `<strong>${formatCurrency(personalIncomeTax)}</strong>` : formatCurrency(0)}</td>
                    <td><strong class="text-success">${formatCurrency(netSalary || grossSalary)}</strong></td>
                    <td>${statusBadge}</td>
                    <td>${actionBtn}</td>
                </tr>
            `;
                tableBody.append(row);
            });
            
            // Chỉ khởi tạo DataTable nếu có dữ liệu
            // Đợi một chút để DOM được render
            setTimeout(() => {
                try {
                    if ($.fn.DataTable.isDataTable('#payrollTable')) {
                        $('#payrollTable').DataTable().destroy();
                    }
                    
                    $('#payrollTable').DataTable({
                        "language": {
                            "url": "//cdn.datatables.net/plug-ins/1.10.24/i18n/Vietnamese.json"
                        },
                        "pageLength": 25,
                        "order": [[0, "desc"]],
                        "destroy": true // Cho phép destroy và tạo lại
                    });
                } catch (dtError) {
                    console.error('❌ Error initializing DataTable:', dtError);
                }
            }, 100);
        }
    } catch (error) {
        console.error('❌ Error loading payroll:', error);
        tableBody.empty();
        tableBody.append(`<tr><td colspan="13" class="text-center text-danger">Lỗi khi tải dữ liệu: ${error.message}</td></tr>`);
    }
}

// Filter form submit - dùng cả jQuery và native JS để đảm bảo
$(document).on('submit', '#filterForm', function (e) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    // Lấy giá trị trực tiếp từ form - dùng native JS (lấy TRƯỚC khi có bất kỳ thay đổi nào)
    const monthSelect = document.getElementById('month');
    const yearInput = document.getElementById('year');
    const statusSelect = document.getElementById('status');
    
    if (!monthSelect || !yearInput) {
        console.error('❌ Không tìm thấy form elements');
        return false;
    }
    
    // Lưu giá trị ngay lập tức để tránh bị reset
    const monthValue = monthSelect.value;
    const yearValue = yearInput.value;
    const statusValue = statusSelect ? statusSelect.value : '';
    
    const month = parseInt(monthValue, 10);
    const year = parseInt(yearValue, 10);
    const status = statusValue;

    console.log('🔍 Filter Submit:', { 
        monthSelectValue: monthValue,
        month: month,
        monthType: typeof month,
        yearInputValue: yearValue,
        year: year,
        yearType: typeof year,
        status: status
    });
    
    // Validate
    if (isNaN(month) || month < 1 || month > 12) {
        alert('Tháng không hợp lệ!');
        // Khôi phục giá trị
        monthSelect.value = monthValue;
        return false;
    }
    
    if (isNaN(year) || year < 2000 || year > 2100) {
        alert('Năm không hợp lệ!');
        // Khôi phục giá trị
        yearInput.value = yearValue;
        return false;
    }
    
    // Đảm bảo giá trị không bị thay đổi
    monthSelect.value = monthValue;
    yearInput.value = yearValue;
    if (statusSelect) {
        statusSelect.value = statusValue;
    }
    
    loadPayroll(month, year, status);
    
    return false; // Ngăn form submit thực sự
});

// Thêm event listener cho nút Xem để đảm bảo không bị conflict
$(document).on('click', '#filterForm button[type="submit"]', function(e) {
    e.preventDefault();
    e.stopPropagation();
    // Trigger submit form
    $('#filterForm').trigger('submit');
    return false;
});

// Trả lương - Mở modal
$(document).on('click', '.pay-btn', function() {
    const payrollId = $(this).data('id');
    const employeeName = $(this).data('name');
    const totalAmount = $(this).data('amount');

    $('#payrollId').val(payrollId);
    $('#employeeName').val(employeeName);
    $('#totalAmount').val(formatCurrency(totalAmount));
    $('#paymentDate').val(new Date().toISOString().split('T')[0]);
    $('#paymentMethod').val('');
    $('#paymentNote').val('');

    $('#paySalaryModal').modal('show');
});

// Xác nhận trả lương
$('#confirmPayBtn').on('click', async function() {
    const payrollId = $('#payrollId').val();
    const paymentMethod = $('#paymentMethod').val();
    const paymentDate = $('#paymentDate').val();
    const paymentNote = $('#paymentNote').val();

    if (!paymentMethod) {
        alert('Vui lòng chọn phương thức thanh toán');
        return;
    }

    const data = {
        payment_method: paymentMethod,
        payment_date: paymentDate || new Date().toISOString().split('T')[0],
        payment_note: paymentNote || ''
    };

    try {
        const result = await apiCall(`/api/payroll/${payrollId}/pay`, {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        if (result && result.success) {
            alert('Trả lương thành công!');
            $('#paySalaryModal').modal('hide');
            
            // Reload danh sách - dùng native JS
            const monthSelect = document.getElementById('month');
            const yearInput = document.getElementById('year');
            const statusSelect = document.getElementById('status');
            
            const month = parseInt(monthSelect?.value) || new Date().getMonth() + 1;
            const year = parseInt(yearInput?.value) || new Date().getFullYear();
            const status = statusSelect?.value || '';
            
            console.log('🔄 Reload after payment:', { month, year, status });
            loadPayroll(month, year, status);
        } else {
            alert(result?.message || 'Có lỗi xảy ra khi trả lương');
        }
    } catch (error) {
        alert('Có lỗi xảy ra: ' + error.message);
    }
});

// Load on page ready with current month
$(document).ready(() => {
    // Chỉ set giá trị mặc định nếu chưa có giá trị (tránh ghi đè khi user đã chọn)
    const monthSelect = document.getElementById('month');
    const yearInput = document.getElementById('year');
    
    let month, year;
    
    if (monthSelect && monthSelect.value) {
        // Nếu đã có giá trị (từ HTML hoặc user đã chọn), dùng giá trị đó
        month = parseInt(monthSelect.value, 10);
    } else {
        // Nếu chưa có, set mặc định
        const now = new Date();
        month = now.getMonth() + 1;
        if (monthSelect) {
            monthSelect.value = month.toString();
        }
    }
    
    if (yearInput && yearInput.value) {
        // Nếu đã có giá trị, dùng giá trị đó
        year = parseInt(yearInput.value, 10);
    } else {
        // Nếu chưa có, set mặc định
        const now = new Date();
        year = now.getFullYear();
        if (yearInput) {
            yearInput.value = year;
        }
    }

    console.log('📅 Initial load:', { 
        month: month, 
        year: year,
        monthSelectValue: monthSelect?.value,
        yearInputValue: yearInput?.value
    });

    loadPayroll(month, year, '');
});

// Export payroll to Excel (CSV format)
function exportPayrollToExcel() {
    const table = document.getElementById('payrollTable');
    if (!table) {
        alert('Không tìm thấy bảng lương!');
        return;
    }

    let csv = [];
    const rows = table.querySelectorAll('tr');
    
    if (rows.length === 0) {
        alert('Không có dữ liệu để xuất!');
        return;
    }
    
    for (let i = 0; i < rows.length; i++) {
        const row = [], cols = rows[i].querySelectorAll('td, th');
        
        for (let j = 0; j < cols.length; j++) {
            // Bỏ qua cột "Thao tác" (cột cuối)
            if (i === 0 && j === cols.length - 1) continue; // Skip header "Thao tác"
            if (i > 0 && j === cols.length - 1) continue; // Skip action column
            
            let data = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, '').replace(/"/g, '""');
            // Loại bỏ HTML tags nếu có
            data = data.replace(/<[^>]*>/g, '').trim();
            row.push('"' + data + '"');
        }
        
        if (row.length > 0) {
            csv.push(row.join(','));
        }
    }
    
    // Lấy tháng/năm hiện tại để đặt tên file
    const month = document.getElementById('month')?.value || new Date().getMonth() + 1;
    const year = document.getElementById('year')?.value || new Date().getFullYear();
    
    // Download CSV file
    const csvFile = new Blob(['\ufeff' + csv.join('\n')], { type: 'text/csv;charset=utf-8;' }); // UTF-8 BOM for Excel
    const downloadLink = document.createElement('a');
    downloadLink.download = `bang_luong_${month}_${year}_${new Date().toISOString().split('T')[0]}.csv`;
    downloadLink.href = window.URL.createObjectURL(csvFile);
    downloadLink.style.display = 'none';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    
    alert('Đã xuất file Excel thành công!');
}
