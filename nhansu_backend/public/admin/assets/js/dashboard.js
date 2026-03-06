// Load dashboard statistics
async function loadDashboardStats() {
    try {
        // Load total employees
        const employeesResult = await apiCall('/api/admin/employees');
        if (employeesResult && employeesResult.success) {
            const employees = employeesResult.data;
            $('#totalEmployees').text(employees.length);

            const pending = employees.filter(e => e.status === 'pending').length;
            $('#pendingEmployees').text(pending);
        }

        // Load departments
        const deptResult = await apiCall('/api/department');
        if (deptResult && deptResult.success) {
            $('#totalDepartments').text(deptResult.data.length);
        }

        // Load today's attendance
        const attendanceResult = await apiCall('/api/attendance/all');
        if (attendanceResult && attendanceResult.success) {
            const today = new Date().toISOString().split('T')[0];
            const todayRecords = attendanceResult.data.filter(rec => {
                if (!rec.work_date) return false;
                const recDate = new Date(rec.work_date).toISOString().split('T')[0];
                return recDate === today;
            });
            $('#todayAttendance').text(todayRecords.length);
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Load on page ready
$(document).ready(() => {
    loadDashboardStats();

    // Refresh stats every 30 seconds
    setInterval(loadDashboardStats, 30000);
});
