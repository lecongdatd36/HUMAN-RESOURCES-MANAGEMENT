// API Base URL
const API_BASE = window.location.origin;

// Login form handler
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');

    errorDiv.style.display = 'none';

    try {
        const response = await fetch(`${API_BASE}/api/admin/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok && data.success && data.data.token) {
            // Save token to localStorage
            localStorage.setItem('adminToken', data.data.token);
            localStorage.setItem('adminInfo', JSON.stringify(data.data.admin));

            // Show success message
            alert('✅ ' + data.message);

            // Redirect to dashboard
            window.location.href = 'index.html';
        } else {
            errorDiv.textContent = data.message || 'Đăng nhập thất bại';
            errorDiv.style.display = 'block';
        }
    } catch (error) {
        console.error('Login error:', error);
        errorDiv.textContent = 'Lỗi kết nối đến server';
        errorDiv.style.display = 'block';
    }
});
