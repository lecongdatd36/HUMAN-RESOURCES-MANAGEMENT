// Format date
function formatDate(dateString) {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}

// Get leave type display
function getLeaveTypeDisplay(type) {
    const types = {
        'ANNUAL': 'Phép năm',
        'SICK': 'Nghỉ ốm',
        'PERSONAL': 'Nghỉ cá nhân',
        'UNPAID': 'Nghỉ không lương'
    };
    return types[type] || type;
}

// Get status badge
function getStatusBadge(status) {
    const badges = {
        'PENDING': '<span class="badge badge-warning">Chờ duyệt</span>',
        'APPROVED': '<span class="badge badge-success">Đã duyệt</span>',
        'REJECTED': '<span class="badge badge-danger">Từ chối</span>',
        'CANCELLED': '<span class="badge badge-secondary">Đã hủy</span>'
    };
    return badges[status] || status;
}

// Load stats
async function loadStats() {
    try {
        const result = await apiCall('/api/admin/leave-requests/stats/summary');
        if (result && result.success) {
            const stats = result.data;
            $('#pendingCount').text(stats.PENDING || 0);
            $('#approvedCount').text(stats.APPROVED || 0);
            $('#rejectedCount').text(stats.REJECTED || 0);
            $('#totalCount').text(stats.TOTAL || 0);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load departments for filter
async function loadDepartments() {
    try {
        const result = await apiCall('/api/department');
        if (result && result.success && result.data) {
            const select = $('#departmentFilter');
            result.data.forEach(dept => {
                select.append(`<option value="${dept.id}">${dept.name}</option>`);
            });
        }
    } catch (error) {
        console.error('Error loading departments:', error);
    }
}

// Load leave requests
async function loadLeaveRequests() {
    try {
        const status = $('#statusFilter').val();
        const departmentId = $('#departmentFilter').val();
        const leaveType = $('#leaveTypeFilter').val();
        const dateFrom = $('#dateFrom').val();
        const dateTo = $('#dateTo').val();
        const searchTerm = $('#searchInput').val();
        
        let url = '/api/admin/leave-requests?';
        if (status) url += `status=${status}&`;
        if (departmentId) url += `department_id=${departmentId}&`;
        
        const result = await apiCall(url);
        
        if (!result || !result.success) {
            alert(result?.message || 'Không thể tải danh sách đơn nghỉ phép');
            return;
        }

        let requests = result.data;
        
        // Filter client-side
        if (leaveType) {
            requests = requests.filter(req => req.leave_type === leaveType);
        }
        if (dateFrom) {
            requests = requests.filter(req => req.start_date >= dateFrom);
        }
        if (dateTo) {
            requests = requests.filter(req => req.end_date <= dateTo);
        }
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            requests = requests.filter(req => 
                (req.employee_name && req.employee_name.toLowerCase().includes(searchLower)) ||
                (req.employee_email && req.employee_email.toLowerCase().includes(searchLower))
            );
        }

        const tableBody = $('#leaveRequestsTable tbody');
        tableBody.empty();

        if (requests.length === 0) {
            tableBody.append('<tr><td colspan="11" class="text-center">Không có đơn nghỉ phép</td></tr>');
        } else {
            requests.forEach(req => {
                const actions = req.status === 'PENDING'
                    ? `<button class="btn btn-sm btn-success approve-btn" data-id="${req.id}" data-name="${req.employee_name}">
                           <i class="fas fa-check"></i> Duyệt
                       </button>
                       <button class="btn btn-sm btn-info detail-btn ml-1" data-id="${req.id}">
                           <i class="fas fa-eye"></i> Chi tiết
                       </button>`
                    : `<button class="btn btn-sm btn-info detail-btn" data-id="${req.id}">
                           <i class="fas fa-eye"></i> Chi tiết
                       </button>`;

                const row = `
                    <tr>
                        <td>${req.id}</td>
                        <td>${req.employee_name || '—'}</td>
                        <td>${req.department_name || '—'}</td>
                        <td>${getLeaveTypeDisplay(req.leave_type)}</td>
                        <td>${formatDate(req.start_date)}</td>
                        <td>${formatDate(req.end_date)}</td>
                        <td>${req.total_days} ngày</td>
                        <td>${req.reason ? (req.reason.length > 50 ? req.reason.substring(0, 50) + '...' : req.reason) : '—'}</td>
                        <td>${getStatusBadge(req.status)}</td>
                        <td>${req.approver_name || '—'}</td>
                        <td>${actions}</td>
                    </tr>
                `;
                tableBody.append(row);
            });
        }

        // Load stats
        await loadStats();
    } catch (error) {
        console.error('Error loading leave requests:', error);
        alert('Lỗi khi tải danh sách đơn nghỉ phép');
    }
}

// Export to Excel
function exportToExcel() {
    const table = document.getElementById('leaveRequestsTable');
    let csv = [];
    const rows = table.querySelectorAll('tr');
    
    for (let i = 0; i < rows.length; i++) {
        const row = [], cols = rows[i].querySelectorAll('td, th');
        
        for (let j = 0; j < cols.length; j++) {
            let data = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, '').replace(/"/g, '""');
            row.push('"' + data + '"');
        }
        
        csv.push(row.join(','));
    }
    
    // Download CSV file
    const csvFile = new Blob([csv.join('\n')], { type: 'text/csv' });
    const downloadLink = document.createElement('a');
    downloadLink.download = `don_nghi_phep_${new Date().toISOString().split('T')[0]}.csv`;
    downloadLink.href = window.URL.createObjectURL(csvFile);
    downloadLink.style.display = 'none';
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    
    alert('Đã xuất file Excel thành công!');
}

// Show approve modal
function showApproveModal(leaveId, employeeName) {
    $('#leaveRequestId').val(leaveId);
    $('#approveModalTitle').text(`Duyệt đơn nghỉ phép - ${employeeName}`);
    $('#approveAction').val('approve');
    $('#rejectionReason').val('');
    $('#rejectionReasonGroup').hide();
    $('#approveModal').modal('show');
}

// Submit approve/reject
async function submitApprove() {
    const leaveId = $('#leaveRequestId').val();
    const action = $('#approveAction').val();
    const rejectionReason = $('#rejectionReason').val();

    if (action === 'reject' && !rejectionReason) {
        alert('Vui lòng nhập lý do từ chối');
        return;
    }

    try {
        const result = await apiCall(`/api/admin/leave-requests/${leaveId}/approve`, {
            method: 'PUT',
            body: JSON.stringify({
                action: action,
                rejection_reason: rejectionReason || null
            })
        });

        if (result && result.success) {
            alert(action === 'approve' ? 'Duyệt đơn nghỉ phép thành công' : 'Từ chối đơn nghỉ phép thành công');
            $('#approveModal').modal('hide');
            loadLeaveRequests();
        } else {
            alert(result?.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Error approving leave request:', error);
        alert('Lỗi khi duyệt đơn nghỉ phép');
    }
}

// Show detail modal
async function showDetailModal(leaveId) {
    try {
        const result = await apiCall(`/api/admin/leave-requests/${leaveId}`);
        
        if (!result || !result.success) {
            alert('Không thể tải chi tiết đơn nghỉ phép');
            return;
        }

        const req = result.data;
        const html = `
            <div class="row">
                <div class="col-md-6">
                    <p><strong>Nhân viên:</strong> ${req.employee_name || '—'}</p>
                    <p><strong>Email:</strong> ${req.employee_email || '—'}</p>
                    <p><strong>SĐT:</strong> ${req.employee_phone || '—'}</p>
                    <p><strong>Phòng ban:</strong> ${req.department_name || '—'}</p>
                </div>
                <div class="col-md-6">
                    <p><strong>Loại nghỉ:</strong> ${getLeaveTypeDisplay(req.leave_type)}</p>
                    <p><strong>Từ ngày:</strong> ${formatDate(req.start_date)}</p>
                    <p><strong>Đến ngày:</strong> ${formatDate(req.end_date)}</p>
                    <p><strong>Số ngày:</strong> ${req.total_days} ngày</p>
                </div>
            </div>
            <hr>
            <div class="form-group">
                <label><strong>Lý do nghỉ phép:</strong></label>
                <p class="form-control-plaintext">${req.reason || '—'}</p>
            </div>
            <div class="form-group">
                <label><strong>Trạng thái:</strong></label>
                <p>${getStatusBadge(req.status)}</p>
            </div>
            ${req.approver_name ? `
                <div class="form-group">
                    <label><strong>Người duyệt:</strong></label>
                    <p>${req.approver_name}</p>
                </div>
                <div class="form-group">
                    <label><strong>Thời gian duyệt:</strong></label>
                    <p>${formatDate(req.approved_at)}</p>
                </div>
            ` : ''}
            ${req.rejection_reason ? `
                <div class="form-group">
                    <label><strong>Lý do từ chối:</strong></label>
                    <p class="text-danger">${req.rejection_reason}</p>
                </div>
            ` : ''}
            <div class="form-group">
                <label><strong>Ngày tạo:</strong></label>
                <p>${formatDate(req.created_at)}</p>
            </div>
        `;
        
        $('#detailModalBody').html(html);
        $('#detailModal').modal('show');
    } catch (error) {
        console.error('Error loading detail:', error);
        alert('Lỗi khi tải chi tiết đơn nghỉ phép');
    }
}

// Initialize
$(document).ready(function() {
    // Load initial data
    loadDepartments();
    loadLeaveRequests();

    // Filter form
    $('#filterForm').on('submit', function(e) {
        e.preventDefault();
        loadLeaveRequests();
    });

    // Search on input
    $('#searchInput').on('keyup', function() {
        loadLeaveRequests();
    });

    // Approve action change
    $('#approveAction').on('change', function() {
        if ($(this).val() === 'reject') {
            $('#rejectionReasonGroup').show();
            $('#rejectionReason').prop('required', true);
        } else {
            $('#rejectionReasonGroup').hide();
            $('#rejectionReason').prop('required', false);
        }
    });

    // Approve button click
    $(document).on('click', '.approve-btn', function() {
        const leaveId = $(this).data('id');
        const employeeName = $(this).data('name');
        showApproveModal(leaveId, employeeName);
    });

    // Detail button click
    $(document).on('click', '.detail-btn', function() {
        const leaveId = $(this).data('id');
        showDetailModal(leaveId);
    });
});

