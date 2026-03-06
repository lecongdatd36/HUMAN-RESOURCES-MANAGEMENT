const axios = require('axios');

// Thay đổi thông tin này theo nhân viên test của bạn
const TEST_PHONE = '0988777666'; // Số điện thoại nhân viên để test  
const TEST_PASSWORD = '123456';  // Mật khẩu hiện tại
const NEW_PASSWORD = '123456';   // Mật khẩu mới (test thử)

const BASE_URL = 'http://localhost:3000/api';

async function testChangePassword() {
    try {
        console.log('🔵 [1/2] Đăng nhập để lấy token...');
        const loginRes = await axios.post(`${BASE_URL}/employee/login`, {
            phone: TEST_PHONE,
            password: TEST_PASSWORD
        });

        if (!loginRes.data.success) {
            console.error('❌ Đăng nhập thất bại:', loginRes.data);
            return;
        }

        const token = loginRes.data.data.token;
        console.log('✅ Đăng nhập thành công, token:', token.substring(0, 20) + '...');

        console.log('\n🔵 [2/2] Gọi API đổi mật khẩu...');
        const changeRes = await axios.put(
            `${BASE_URL}/employee/change-password`,
            {
                old_password: TEST_PASSWORD,
                new_password: NEW_PASSWORD
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        console.log('✅ Kết quả:', changeRes.data);

    } catch (error) {
        console.error('❌ Lỗi:', error.response?.data || error.message);
        if (error.response?.status === 500) {
            console.error('❌ Lỗi server 500! Chi tiết:', error.response.data);
        }
    }
}

testChangePassword();
