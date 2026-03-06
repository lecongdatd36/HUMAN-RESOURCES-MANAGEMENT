const API_URL = 'http://localhost:3000/api';
const token = localStorage.getItem('token');

if (!token) {
    window.location.href = '../login.html';
}

$(document).ready(function () {
    loadStatistics();
    loadAllGrades();

    // Toggle sidebar
    $('#toggleSidebar').click(function () {
        $('#sidebar').toggleClass('active');
        $('.main-content').toggleClass('active');
    });

    // Logout
    $('.logout-btn').click(function () {
        localStorage.removeItem('token');
        localStorage.removeItem('adminToken');
        window.location.href = '../login.html';
    });
});

// Format tiền VND
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

// Load thống kê
async function loadStatistics() {
    try {
        const response = await fetch(`${API_URL}/salary-grades/statistics/summary`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();

        if (data.success && data.data) {
            let html = '';
            data.data.forEach(stat => {
                const minSalary = parseFloat(stat.min_salary);
                html += `
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-body">
                                <h5 class="card-title">${stat.grade_name}</h5>
                                <p class="mb-1">💰 Lương tối thiểu: <strong>${formatCurrency(minSalary)}</strong></p>
                                <p class="mb-1">👥 Nhân viên: <strong>${stat.employee_count}</strong></p>
                                <p class="mb-0 text-muted small">Hệ số: ${stat.coefficient} | Phụ cấp: ${formatCurrency(stat.allowance)}</p>
                            </div>
                        </div>
                    </div>
                `;
            });
            $('#statisticsCards').html(html);
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Load tất cả bậc lương
async function loadAllGrades() {
    try {
        const response = await fetch(`${API_URL}/salary-grades`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();

        if (data.success && data.data) {
            let html = '';
            data.data.forEach(grade => {
                const baseSalary = parseFloat(grade.base_salary);
                const coefficient = parseFloat(grade.coefficient);
                const allowance = parseFloat(grade.allowance);
                const minSalary = baseSalary * coefficient + allowance;

                html += `
                    <tr>
                        <td>${grade.id}</td>
                        <td><strong>${grade.grade_name}</strong></td>
                        <td>${formatCurrency(baseSalary)}</td>
                        <td>${coefficient}</td>
                        <td>${formatCurrency(allowance)}</td>
                        <td><strong class="text-success">${formatCurrency(minSalary)}</strong></td>
                        <td><span class="badge bg-info" onclick="showEmployeesByGrade(${grade.id})" style="cursor:pointer">Xem danh sách</span></td>
                        <td>
                            <button class="btn btn-sm btn-warning" onclick="openEditModal(${grade.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteGrade(${grade.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });
            $('#allGradesTableBody').html(html || '<tr><td colspan="8" class="text-center">Chưa có bậc lương nào</td></tr>');
        }
    } catch (error) {
        console.error('Error loading grades:', error);
    }
}

// Tạo bậc lương mới
$('#createGradeForm').on('submit', async function (e) {
    e.preventDefault();

    const gradeData = {
        grade_name: $('#gradeName').val().trim(),
        base_salary: parseFloat($('#baseSalary').val()),
        coefficient: parseFloat($('#coefficient').val()),
        allowance: parseFloat($('#allowance').val()),
        description: $('#description').val().trim()
    };

    try {
        const response = await fetch(`${API_URL}/salary-grades`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(gradeData)
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Tạo bậc lương thành công!');
            $('#createGradeModal').modal('hide');
            $('#createGradeForm')[0].reset();
            loadStatistics();
            loadAllGrades();
        } else {
            alert('❌ ' + data.message);
        }
    } catch (error) {
        console.error('Error creating grade:', error);
        alert('Lỗi khi tạo bậc lương');
    }
});

// Mở modal sửa
async function openEditModal(id) {
    try {
        const response = await fetch(`${API_URL}/salary-grades/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();

        if (data.success && data.data) {
            const grade = data.data;
            $('#editGradeId').val(grade.id);
            $('#editGradeName').val(grade.grade_name);
            $('#editBaseSalary').val(grade.base_salary);
            $('#editCoefficient').val(grade.coefficient);
            $('#editAllowance').val(grade.allowance);
            $('#editDescription').val(grade.description);
            $('#editGradeModal').modal('show');
        }
    } catch (error) {
        console.error('Error fetching grade:', error);
    }
}

// Cập nhật bậc lương
$('#editGradeForm').on('submit', async function (e) {
    e.preventDefault();

    const id = $('#editGradeId').val();
    const gradeData = {
        grade_name: $('#editGradeName').val().trim(),
        base_salary: parseFloat($('#editBaseSalary').val()),
        coefficient: parseFloat($('#editCoefficient').val()),
        allowance: parseFloat($('#editAllowance').val()),
        description: $('#editDescription').val().trim()
    };

    try {
        const response = await fetch(`${API_URL}/salary-grades/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(gradeData)
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Cập nhật bậc lương thành công!');
            $('#editGradeModal').modal('hide');
            loadStatistics();
            loadAllGrades();
        } else {
            alert('❌ ' + data.message);
        }
    } catch (error) {
        console.error('Error updating grade:', error);
        alert('Lỗi khi cập nhật bậc lương');
    }
});

// Xóa bậc lương
async function deleteGrade(id) {
    if (!confirm('Bạn có chắc muốn xóa bậc lương này?')) return;

    try {
        const response = await fetch(`${API_URL}/salary-grades/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (data.success) {
            alert('✅ Xóa bậc lương thành công!');
            loadStatistics();
            loadAllGrades();
        } else {
            alert('❌ ' + data.message);
        }
    } catch (error) {
        console.error('Error deleting grade:', error);
        alert('Lỗi khi xóa bậc lương');
    }
}

// Xem danh sách nhân viên theo bậc
async function showEmployeesByGrade(gradeId) {
    try {
        const response = await fetch(`${API_URL}/salary-grades/${gradeId}/employees`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();

        if (data.success && data.data) {
            const employees = data.data;
            if (employees.length === 0) {
                alert('Chưa có nhân viên nào trong bậc lương này');
                return;
            }

            let html = `<h5>${employees[0].grade_name}</h5><table class="table table-sm"><thead><tr><th>Tên</th><th>Email</th><th>Phòng ban</th><th>Lương</th></tr></thead><tbody>`;
            employees.forEach(emp => {
                html += `<tr><td>${emp.full_name}</td><td>${emp.email}</td><td>${emp.department_name || 'N/A'}</td><td>${formatCurrency(emp.total_salary)}</td></tr>`;
            });
            html += `</tbody></table>`;

            // Show modal với danh sách
            const modal = new bootstrap.Modal(document.createElement('div'));
            const modalHtml = `
                <div class="modal fade" tabindex="-1">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Danh sách nhân viên</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">${html}</div>
                        </div>
                    </div>
                </div>
            `;
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = modalHtml;
            document.body.appendChild(tempDiv);
            const newModal = new bootstrap.Modal(tempDiv.querySelector('.modal'));
            newModal.show();
        }
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}
