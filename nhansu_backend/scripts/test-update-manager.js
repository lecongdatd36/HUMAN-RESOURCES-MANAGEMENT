const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testUpdateManager() {
    try {
        console.log('\n=== TEST: Chuyển MANAGER "a" (ID=12) sang Phòng Kinh doanh (Dept 2) ===');

        // Giả sử admin đã đăng nhập, lấy token
        // Trong thực tế bạn cần đăng nhập trước
        const response = await axios.put(
            `${API_URL}/admin/employees/12`,
            { department_id: 2 },
            {
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': 'Bearer YOUR_ADMIN_TOKEN' // Uncomment nếu có auth
                }
            }
        );

        console.log('❌ KẾT QUẢ: Cho phép chuyển (SAI!)');
        console.log('Response:', response.data);
    } catch (error) {
        if (error.response) {
            console.log('✅ KẾT QUẢ: Đã chặn thành công!');
            console.log('Status:', error.response.status);
            console.log('Message:', error.response.data.message);
        } else {
            console.error('Lỗi:', error.message);
        }
    }
}

testUpdateManager();
