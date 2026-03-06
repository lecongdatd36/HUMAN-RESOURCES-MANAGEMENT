const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testSalaryGradesAPI() {
    try {
        console.log('\n=== TEST: GET /api/admin/salary-grades ===');

        const response = await axios.get(`${API_URL}/admin/salary-grades`);

        console.log('✅ Status:', response.status);
        console.log('✅ Response:', JSON.stringify(response.data, null, 2));

        if (response.data.success && response.data.data) {
            console.log('\n📊 Grades found:', response.data.data.length);
            response.data.data.forEach(g => {
                console.log(`  - ${g.grade_name} | Base: ${g.base_salary} | Coef: ${g.coefficient}`);
            });
        }
    } catch (error) {
        console.error('❌ Error:', error.response?.data || error.message);
    }
}

testSalaryGradesAPI();
