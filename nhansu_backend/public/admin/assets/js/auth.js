// Authentication helper
const API_BASE = window.location.origin;

// Check if user is authenticated
function checkAuth() {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        // Dùng đường dẫn tuyệt đối để tránh lỗi khi ở trong thư mục pages
        const currentPath = window.location.pathname;
        if (currentPath.includes('/pages/')) {
            window.location.href = '/admin/login.html';
        } else {
            window.location.href = 'login.html';
        }
        return null;
    }
    return token;
}

// Get admin info
function getAdminInfo() {
    const adminInfo = localStorage.getItem('adminInfo');
    return adminInfo ? JSON.parse(adminInfo) : null;
}

// Logout function
function logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminInfo');
    // Dùng đường dẫn tuyệt đối để tránh lỗi khi ở trong thư mục pages
    const currentPath = window.location.pathname;
    if (currentPath.includes('/pages/')) {
        window.location.href = '/admin/login.html';
    } else {
        window.location.href = 'login.html';
    }
}

// API call with authentication
async function apiCall(endpoint, options = {}) {
    const token = checkAuth();
    if (!token) return null;

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
    };

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers
        });

        console.log('🌐 Response status:', response.status, response.statusText);

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        let data;
        
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            const text = await response.text();
            console.error('❌ Response is not JSON:', contentType);
            console.error('Response body:', text.substring(0, 200));
            return { success: false, error: 'Server returned non-JSON response' };
        }

        // If unauthorized, chỉ redirect nếu thực sự là lỗi authentication
        if (response.status === 401) {
            console.error('❌ [Auth] Unauthorized (401):', data.message || 'Token không hợp lệ');
            logout();
            return null;
        }
        
        if (response.status === 403) {
            console.error('❌ [Auth] Forbidden (403):', data.message || 'Không có quyền truy cập');
            // Chỉ redirect nếu là lỗi token, không redirect nếu là lỗi permission
            if (data.message && (data.message.includes('token') || data.message.includes('Token'))) {
                logout();
                return null;
            }
            // Trả về error để frontend xử lý
            return { success: false, error: data.message || 'Không có quyền truy cập' };
        }

        return data; // Trả về data trực tiếp, không wrap thêm
    } catch (error) {
        console.error('❌ API call error:', error);
        return { success: false, error: error.message };
    }
}

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', () => {
    // Skip auth check on login page
    if (window.location.pathname.includes('login.html')) {
        return;
    }

    // Không redirect ngay, chỉ kiểm tra token khi gọi API
    // checkAuth() sẽ redirect nếu không có token, nhưng ta không muốn redirect khi chỉ load trang
    const token = localStorage.getItem('adminToken');
    if (!token) {
        // Chỉ redirect nếu thực sự không có token
        const currentPath = window.location.pathname;
        if (currentPath.includes('/pages/')) {
            window.location.href = '/admin/login.html';
        } else {
            window.location.href = 'login.html';
        }
        return;
    }

    // Display admin info if available
    const adminInfo = getAdminInfo();
    if (adminInfo) {
        const userNameElements = document.querySelectorAll('.admin-name');
        userNameElements.forEach(el => {
            el.textContent = adminInfo.email;
        });
    }

    // Attach logout handlers
    const logoutButtons = document.querySelectorAll('.logout-btn');
    logoutButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    });
});
