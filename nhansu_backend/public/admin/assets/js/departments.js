// Load and display departments
async function loadDepartments() {
    const result = await apiCall('/api/department');

    if (!result || !result.success) {
        alert(result?.message || 'Không thể tải danh sách phòng ban');
        return;
    }

    const departments = result.data;
    const tableBody = $('#departmentsTable tbody');
    tableBody.empty();

    departments.forEach(dept => {
        const managerName = dept.manager_name || '<span class="text-muted">Chưa chỉ định</span>';
        const row = `
            <tr>
                <td>${dept.id}</td>
                <td>${dept.name || '—'}</td>
                <td>${dept.description || '—'}</td>
                <td>${managerName}</td>
                <td>
                    <button class="btn btn-sm btn-info edit-btn" data-id="${dept.id}" 
                        data-name="${dept.name}" data-description="${dept.description || ''}" 
                        data-manager-id="${dept.manager_id || ''}">
                        <i class="fas fa-edit"></i> Sửa
                    </button>
                    <button class="btn btn-sm btn-danger delete-btn" data-id="${dept.id}">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </td>
            </tr>
        `;
        tableBody.append(row);
    });

    // Initialize DataTable
    if ($.fn.DataTable.isDataTable('#departmentsTable')) {
        $('#departmentsTable').DataTable().destroy();
    }

    $('#departmentsTable').DataTable({
        "language": {
            "url": "//cdn.datatables.net/plug-ins/1.10.24/i18n/Vietnamese.json"
        },
        "pageLength": 25,
        "order": [[0, "desc"]]
    });

    // Attach event handlers
    attachEventHandlers();
}

// Load approved employees for manager dropdown
async function loadApprovedEmployees() {
    const result = await apiCall('/api/department/approved-employees');

    if (!result || !result.success) {
        console.error('Không thể tải danh sách nhân viên');
        return;
    }

    const employees = result.data;
    const select = $('#managerSelect');
    select.find('option:not(:first)').remove(); // Keep first option "-- Chưa chỉ định --"

    employees.forEach(emp => {
        const option = `<option value="${emp.id}">${emp.full_name} - ${emp.department || 'N/A'}</option>`;
        select.append(option);
    });
}

function attachEventHandlers() {
    // Edit button
    $('.edit-btn').on('click', async function () {
        const id = $(this).data('id');
        const name = $(this).data('name');
        const description = $(this).data('description');
        const managerId = $(this).data('manager-id');

        $('#editDepartmentForm input[name="id"]').val(id);
        $('#editDepartmentForm input[name="name"]').val(name);
        $('#editDepartmentForm textarea[name="description"]').val(description);

        // Load employees first, then select current manager
        await loadApprovedEmployees();
        $('#managerSelect').val(managerId || '');

        $('#editDepartmentModal').modal('show');
    });

    // Delete button
    $('.delete-btn').on('click', async function () {
        const id = $(this).data('id');
        if (!confirm('Bạn có chắc muốn xóa phòng ban này?')) return;

        const result = await apiCall(`/api/department/${id}`, {
            method: 'DELETE'
        });

        if (result && result.success) {
            alert(result.message || 'Xóa phòng ban thành công!');
            loadDepartments();
        } else {
            alert('Lỗi khi xóa phòng ban: ' + (result?.message || 'Unknown error'));
        }
    });
}

// Add department form submit
$('#addDepartmentForm').on('submit', async function (e) {
    e.preventDefault();

    const formData = {
        name: $(this).find('input[name="name"]').val(),
        description: $(this).find('textarea[name="description"]').val()
    };

    const result = await apiCall('/api/department', {
        method: 'POST',
        body: JSON.stringify(formData)
    });

    if (result && result.success) {
        alert(result.message || 'Thêm phòng ban thành công!');
        $('#addDepartmentModal').modal('hide');
        $(this)[0].reset();
        loadDepartments();
    } else {
        alert('Lỗi khi thêm phòng ban: ' + (result?.message || 'Unknown error'));
    }
});

// Edit department form submit
$('#editDepartmentForm').on('submit', async function (e) {
    e.preventDefault();

    const id = $(this).find('input[name="id"]').val();
    const formData = {
        name: $(this).find('input[name="name"]').val(),
        description: $(this).find('textarea[name="description"]').val()
    };

    // ✅ Update department info
    const updateResult = await apiCall(`/api/department/${id}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
    });

    if (!updateResult || !updateResult.success) {
        alert('Lỗi khi cập nhật phòng ban: ' + (updateResult?.message || 'Unknown error'));
        return;
    }

    // ✅ Assign manager if changed
    const managerId = $(this).find('select[name="manager_id"]').val();
    if (managerId) {
        const assignResult = await apiCall(`/api/department/${id}/assign-manager`, {
            method: 'PUT',
            body: JSON.stringify({ manager_id: parseInt(managerId) })
        });

        if (!assignResult || !assignResult.success) {
            alert('Lỗi khi chỉ định trưởng phòng: ' + (assignResult?.message || 'Unknown error'));
            return;
        }
    }

    alert('Cập nhật phòng ban thành công!');
    $('#editDepartmentModal').modal('hide');
    loadDepartments();
});

// Load on page ready
$(document).ready(() => {
    loadDepartments();
});
