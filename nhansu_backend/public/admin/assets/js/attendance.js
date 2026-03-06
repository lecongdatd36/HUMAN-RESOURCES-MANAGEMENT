// QR Code instances
let qrCodeInInstance = null;
let qrCodeOutInstance = null;

// Generate QR Code from text
function generateQRCode(elementId, text) {
    const element = document.getElementById(elementId);
    if (!element) return null;

    // Clear previous QR if exists
    element.innerHTML = '';

    // Generate new QR code using QRCode.js library
    try {
        const qrcode = new QRCode(element, {
            text: text,
            width: 250,
            height: 250,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        console.log('✅ QR Code generated successfully for:', text);
        return qrcode;
    } catch (error) {
        console.error('❌ QR Code generation error:', error);
        return null;
    }
}

// Download QR Code as image
window.downloadQR = function (elementId, filename) {
    const element = document.getElementById(elementId);
    if (!element) return;

    // Get the canvas element inside the QR code container
    const canvas = element.querySelector('canvas');
    if (!canvas) {
        alert('QR Code chưa được tạo!');
        return;
    }

    const link = document.createElement('a');
    link.download = filename + '_' + new Date().getTime() + '.png';
    link.href = canvas.toDataURL();
    link.click();
}

// Load current QR codes
async function loadCurrentQRCodes() {
    console.log('🔍 Loading QR codes...');

    // Load Check-In QR
    const inResult = await apiCall('/api/attendance/current?type=IN');
    console.log('✅ Check-In result:', inResult);

    if (inResult && inResult.success && inResult.data) {
        const qrCode = inResult.data.qr_code;
        $('#currentQRIn').text(qrCode);
        $('#currentQRInExpiry').text('Hết hạn: ' + new Date(inResult.data.expired_at).toLocaleString('vi-VN'));

        // Generate QR Code image
        const scanUrl = `${window.location.origin}/api/attendance/scan/${qrCode}`;
        console.log('📱 Generating QR for:', scanUrl);

        if (typeof QRCode === 'undefined') {
            console.error('❌ QRCode library not loaded!');
        } else {
            qrCodeInInstance = generateQRCode('qrCodeIn', scanUrl);
        }
    } else {
        console.log('⚠️ No Check-In QR available');
        $('#currentQRIn').text('Không có QR');
        $('#currentQRInExpiry').text('—');
        // Clear QR container
        const element = document.getElementById('qrCodeIn');
        if (element) element.innerHTML = '';
    }

    // Load Check-Out QR
    const outResult = await apiCall('/api/attendance/current?type=OUT');
    console.log('✅ Check-Out result:', outResult);

    if (outResult && outResult.success && outResult.data) {
        const qrCode = outResult.data.qr_code;
        $('#currentQROut').text(qrCode);
        $('#currentQROutExpiry').text('Hết hạn: ' + new Date(outResult.data.expired_at).toLocaleString('vi-VN'));

        // Generate QR Code image
        const scanUrl = `${window.location.origin}/api/attendance/scan/${qrCode}`;
        console.log('📱 Generating QR for:', scanUrl);

        if (typeof QRCode === 'undefined') {
            console.error('❌ QRCode library not loaded!');
        } else {
            qrCodeOutInstance = generateQRCode('qrCodeOut', scanUrl);
        }
    } else {
        console.log('⚠️ No Check-Out QR available');
        $('#currentQROut').text('Không có QR');
        $('#currentQROutExpiry').text('—');
        // Clear QR container
        const element = document.getElementById('qrCodeOut');
        if (element) element.innerHTML = '';
    }
}

// Load and display attendance records
async function loadAttendance() {
    const result = await apiCall('/api/attendance/all');

    if (!result || !result.success) {
        alert(result?.message || 'Không thể tải danh sách chấm công');
        return;
    }

    const records = result.data;
    const tableBody = $('#attendanceTable tbody');
    tableBody.empty();

    records.forEach(rec => {
        const row = `
            <tr>
                <td>${rec.id}</td>
                <td>${rec.employee_name || rec.employee_id}</td>
                <td>${rec.work_date ? new Date(rec.work_date).toLocaleDateString('vi-VN') : '—'}</td>
                <td>${rec.check_in_time ? new Date(rec.check_in_time).toLocaleTimeString('vi-VN') : '—'}</td>
                <td>${rec.check_out_time ? new Date(rec.check_out_time).toLocaleTimeString('vi-VN') : '—'}</td>
                <td>${rec.total_hours !== null ? rec.total_hours + ' giờ' : '—'}</td>
                <td>${rec.note || '—'}</td>
            </tr>
        `;
        tableBody.append(row);
    });

    // Initialize DataTable
    if ($.fn.DataTable.isDataTable('#attendanceTable')) {
        $('#attendanceTable').DataTable().destroy();
    }

    $('#attendanceTable').DataTable({
        "language": {
            "url": "//cdn.datatables.net/plug-ins/1.10.24/i18n/Vietnamese.json"
        },
        "pageLength": 25,
        "order": [[0, "desc"]]
    });
}

// Đảm bảo tất cả nhân viên đều có bản ghi chấm công
async function ensureAttendanceRecords(date = null) {
    try {
        const body = date ? { date: date } : {};
        const result = await apiCall('/api/attendance/ensure-records', {
            method: 'POST',
            body: JSON.stringify(body)
        });

        if (result && result.success) {
            alert(`✅ ${result.message}\nĐã tạo ${result.data.created_count} bản ghi vắng mặt`);
            // Reload bảng chấm công
            loadAttendance();
            $('#ensureRecordsModal').modal('hide');
        } else {
            alert('❌ ' + (result?.message || 'Lỗi khi cập nhật bản ghi'));
        }
    } catch (error) {
        console.error('Error ensuring attendance records:', error);
        alert('❌ Lỗi khi cập nhật bản ghi: ' + error.message);
    }
}

// Handle ensure records form submit
$('#ensureRecordsForm').on('submit', async function (e) {
    e.preventDefault();
    const date = $('#ensureRecordsDate').val();
    await ensureAttendanceRecords(date || null);
});

// Create QR form submit
$('#createQRForm').on('submit', async function (e) {
    e.preventDefault();

    const type = $(this).find('select[name="type"]').val();

    const result = await apiCall('/api/attendance/session', {
        method: 'POST',
        body: JSON.stringify({ type })
    });

    if (result && result.success) {
        alert(result.message || 'Tạo QR code thành công!');
        $('#createQRModal').modal('hide');
        loadCurrentQRCodes();
    } else {
        alert('Lỗi khi tạo QR code: ' + (result?.message || 'Unknown error'));
    }
});

// Load on page ready
$(document).ready(() => {
    console.log('🚀 Page loaded, checking QRCode library...');

    // Check if QRCode is available
    if (typeof QRCode === 'undefined') {
        console.error('❌ QRCode library is not loaded!');
        alert('QRCode library chưa load! Vui lòng refresh trang.');
        return;
    }

    console.log('✅ QRCode library loaded successfully');

    // Wait a bit for DOM to be fully ready
    setTimeout(() => {
        loadCurrentQRCodes();
        loadAttendance();
    }, 500);

    // Auto refresh QR codes every 30 seconds
    setInterval(loadCurrentQRCodes, 30000);
});
