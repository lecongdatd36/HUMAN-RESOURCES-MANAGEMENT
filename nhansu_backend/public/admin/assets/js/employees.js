// Load and display employees
async function loadEmployees() {
    const result = await apiCall('/api/admin/employees');

    if (!result || !result.success) {
        alert(result?.message || 'Không thể tải danh sách nhân viên');
        return;
    }

    const employees = result.data;
    const tableBody = $('#employeesTable tbody');
    tableBody.empty();

    employees.forEach(emp => {
        const statusBadge = emp.status === 'approved'
            ? '<span class="badge badge-success">Đã duyệt</span>'
            : '<span class="badge badge-warning">Chờ duyệt</span>';

        const approveBtn = emp.status === 'pending'
            ? `<button class="btn btn-sm btn-success approve-btn" 
                data-id="${emp.id}" 
                data-name="${emp.full_name}">
                <i class="fas fa-check"></i> Duyệt
               </button>`
            : '';

        const editBtn = emp.status === 'approved'
            ? `<button class="btn btn-sm btn-warning edit-btn" 
                data-id="${emp.id}" 
                data-name="${emp.full_name}"
                data-department="${emp.department_id || ''}">
                <i class="fas fa-edit"></i> Sửa
               </button>`
            : '';

        const actions = approveBtn || editBtn || '<span class="text-muted">—</span>';

        // Hiển thị vai trò từ backend (đã tính sẵn)
        const roleText = emp.role_display || '—';

        // Hiển thị bậc lương
        const gradeText = emp.grade_name || '<span class="text-muted">Chưa gán</span>';

        const assignGradeBtn = emp.status === 'approved'
            ? `<button class="btn btn-sm btn-info assign-grade-btn" 
                data-id="${emp.id}" 
                data-name="${emp.full_name}">
                <i class="fas fa-layer-group"></i> Gán bậc
               </button>`
            : '';

        const detailBtn = `<button class="btn btn-sm btn-primary detail-btn ml-1" 
            data-id="${emp.id}">
            <i class="fas fa-eye"></i> Chi tiết
           </button>`;

        const deleteBtn = `<button class="btn btn-sm btn-danger delete-btn ml-1" 
            data-id="${emp.id}" 
            data-name="${emp.full_name}">
            <i class="fas fa-trash"></i>
           </button>`;

        const row = `
            <tr>
                <td>${emp.id}</td>
                <td>${emp.full_name || '—'}</td>
                <td>${emp.email || '—'}</td>
                <td>${emp.phone || '—'}</td>
                <td>${emp.department || '—'}</td>
                <td>${gradeText}</td>
                <td>${roleText}</td>
                <td>${statusBadge}</td>
                <td>${actions} ${assignGradeBtn} ${detailBtn} ${deleteBtn}</td>
            </tr>
        `;
        tableBody.append(row);
    });

    // Destroy old DataTable if exists
    if ($.fn.DataTable.isDataTable('#employeesTable')) {
        $('#employeesTable').DataTable().destroy();
    }

    // Initialize DataTable
    $('#employeesTable').DataTable({
        "language": {
            "url": "//cdn.datatables.net/plug-ins/1.10.24/i18n/Vietnamese.json"
        },
        "pageLength": 25,
        "order": [[0, "desc"]]
    });

    // Attach approve handlers
    $('.approve-btn').on('click', function () {
        const employeeId = $(this).data('id');
        const employeeName = $(this).data('name');

        // Set default date to today
        const today = new Date().toISOString().split('T')[0];

        // Fill modal
        $('#approveForm input[name="employee_id"]').val(employeeId);
        $('#approveForm input[name="join_date"]').val(today);
        $('#employeeName').text(employeeName);

        // Show modal
        $('#approveModal').modal('show');
    });

    // Attach edit handlers
    $('.edit-btn').on('click', async function () {
        const employeeId = $(this).data('id');
        const employeeName = $(this).data('name');
        const departmentId = $(this).data('department');

        // Load departments
        await loadDepartmentsForEdit();

        // Fill modal
        $('#editForm input[name="employee_id"]').val(employeeId);
        $('#editEmployeeName').text(employeeName);
        $('#editForm select[name="department_id"]').val(departmentId);

        // Show modal
        $('#editModal').modal('show');
    });
}

// Handle approve form submit
$('#approveForm').on('submit', async function (e) {
    e.preventDefault();

    const employeeId = $(this).find('input[name="employee_id"]').val();
    const joinDate = $(this).find('input[name="join_date"]').val();

    const result = await apiCall(`/api/admin/employees/${employeeId}/approve`, {
        method: 'PUT',
        body: JSON.stringify({ join_date: joinDate })
    });

    if (result && result.success) {
        alert(result.message || 'Duyệt nhân viên thành công!');
        $('#approveModal').modal('hide');
        loadEmployees();
    } else {
        alert('Lỗi khi duyệt nhân viên: ' + (result?.message || 'Unknown error'));
    }
});

// Load departments for edit modal
async function loadDepartmentsForEdit() {
    const result = await apiCall('/api/department');

    if (result && result.success) {
        const select = $('#editForm select[name="department_id"]');
        select.find('option:not(:first)').remove(); // Keep the first "Chưa phân phòng ban" option

        result.data.forEach(dept => {
            select.append(`<option value="${dept.id}">${dept.name}</option>`);
        });
    }
}

// Handle edit form submit
$('#editForm').on('submit', async function (e) {
    e.preventDefault();

    const employeeId = $(this).find('input[name="employee_id"]').val();
    const departmentId = $(this).find('select[name="department_id"]').val();

    console.log('📤 Sending update request:', { employeeId, departmentId });

    try {
        const result = await apiCall(`/api/admin/employees/${employeeId}`, {
            method: 'PUT',
            body: JSON.stringify({
                department_id: departmentId || null
            })
        });

        console.log('📥 Response:', result);

        if (result && result.success) {
            alert(result.message || 'Cập nhật phòng ban thành công!');
            $('#editModal').modal('hide');
            loadEmployees();
        } else {
            alert('Lỗi khi cập nhật: ' + (result?.message || JSON.stringify(result)));
        }
    } catch (error) {
        console.error('❌ Error:', error);
        alert('Lỗi khi cập nhật: ' + error.message);
    }
});

// ==========================================
// GÁN BẬC LƯƠNG CHO NHÂN VIÊN
// ==========================================

// Load danh sách bậc lương vào modal
async function loadGradesForAssign() {
    const result = await apiCall('/api/admin/salary-grades');
    if (result && result.success) {
        const select = $('#assignGradeSelect');
        select.empty();
        select.append('<option value="">-- Chọn bậc lương --</option>');
        result.data.forEach(grade => {
            select.append(`<option value="${grade.id}">${grade.grade_name} - ${formatCurrency(grade.base_salary)}</option>`);
        });
    }
}

// Hiển thị modal gán bậc lương
$(document).on('click', '.assign-grade-btn', async function () {
    const employeeId = $(this).data('id');
    const employeeName = $(this).data('name');

    $('#assignEmployeeId').val(employeeId);
    $('#assignEmployeeName').text(employeeName);

    await loadGradesForAssign();
    $('#assignGradeModal').modal('show');
});

// Submit form gán bậc lương
$('#assignGradeForm').on('submit', async function (e) {
    e.preventDefault();

    const employeeId = $('#assignEmployeeId').val();
    const gradeId = $('#assignGradeSelect').val();

    if (!gradeId) {
        alert('Vui lòng chọn bậc lương');
        return;
    }

    try {
        const result = await apiCall('/api/admin/salary-grades/assign', {
            method: 'POST',
            body: JSON.stringify({
                employee_id: parseInt(employeeId),
                grade_id: parseInt(gradeId)
            })
        });

        if (result && result.success) {
            alert('✅ Gán bậc lương thành công!');
            $('#assignGradeModal').modal('hide');
            loadEmployees();
        } else {
            alert('❌ ' + (result?.message || 'Lỗi khi gán bậc lương'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Lỗi: ' + error.message);
    }
});

// ==========================================
// XOÁ NHÂN VIÊN
// ==========================================
$(document).on('click', '.delete-btn', async function () {
    const employeeId = $(this).data('id');
    const employeeName = $(this).data('name');

    if (!confirm(`⚠️ CẢNH BÁO: Bạn có chắc muốn XOÁ VĨNH VIỄN nhân viên "${employeeName}"?\n\n❌ Hành động này sẽ xoá:\n  • Toàn bộ bản ghi chấm công\n  • Toàn bộ bản ghi lương\n  • Thông tin nhân viên\n\n⛔ KHÔNG THỂ KHÔI PHỤC!\n\nNhấn OK để xác nhận xoá.`)) {
        return;
    }

    try {
        const result = await apiCall(`/api/admin/employees/${employeeId}`, {
            method: 'DELETE'
        });

        if (result && result.success) {
            alert('✅ Đã xoá nhân viên!');
            loadEmployees();
        } else {
            alert('❌ ' + (result?.message || 'Không thể xoá nhân viên'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Lỗi: ' + error.message);
    }
});

function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

// Show employee detail modal
async function showEmployeeDetail(employeeId) {
    try {
        const result = await apiCall(`/api/admin/employees`);
        if (!result || !result.success) {
            alert('Không thể tải thông tin nhân viên');
            return;
        }

        const employee = result.data.find(emp => emp.id == employeeId);
        if (!employee) {
            alert('Không tìm thấy nhân viên');
            return;
        }

        // URL ảnh đại diện
        const avatarUrl = `/api/employee/avatar/${employee.id}?t=${Date.now()}`;
        
        const html = `
            <div class="row">
                <div class="col-md-4 text-center mb-3">
                    <img src="${avatarUrl}" 
                         alt="Ảnh đại diện" 
                         class="img-thumbnail rounded-circle" 
                         style="width: 200px; height: 200px; object-fit: cover;"
                         onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'200\' height=\'200\'%3E%3Crect fill=\'%23ddd\' width=\'200\' height=\'200\'/%3E%3Ctext fill=\'%23999\' font-family=\'sans-serif\' font-size=\'60\' dy=\'10.5\' font-weight=\'bold\' x=\'50%25\' y=\'50%25\' text-anchor=\'middle\'%3E${(employee.full_name || 'NV')[0].toUpperCase()}%3C/text%3E%3C/svg%3E';">
                    <p class="mt-2"><strong>${employee.full_name || '—'}</strong></p>
                </div>
                <div class="col-md-8">
                    <div class="row">
                        <div class="col-md-6">
                            <p><strong>ID:</strong> ${employee.id}</p>
                            <p><strong>Email:</strong> ${employee.email || '—'}</p>
                            <p><strong>Số điện thoại:</strong> ${employee.phone || '—'}</p>
                            <p><strong>Phòng ban:</strong> ${employee.department || '—'}</p>
                        </div>
                        <div class="col-md-6">
                            <p><strong>Bậc lương:</strong> ${employee.grade_name || 'Chưa gán'}</p>
                            <p><strong>Vai trò:</strong> ${employee.role_display || '—'}</p>
                            <p><strong>Ngày vào làm:</strong> ${employee.join_date ? new Date(employee.join_date).toLocaleDateString('vi-VN') : '—'}</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        $('#employeeDetailBody').html(html);
        $('#employeeDetailModal').modal('show');
    } catch (error) {
        console.error('Error loading employee detail:', error);
        alert('Lỗi khi tải thông tin nhân viên');
    }
}

// Detail button click
$(document).on('click', '.detail-btn', function() {
    const employeeId = $(this).data('id');
    showEmployeeDetail(employeeId);
});

// Load on page ready
$(document).ready(() => {
    loadEmployees();
});
