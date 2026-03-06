import 'package:flutter/material.dart';
import '../../services/employee_data_service.dart';

class EmployeeAttendancePage extends StatefulWidget {
  final Map<String, dynamic> employeeData;

  const EmployeeAttendancePage({super.key, required this.employeeData});

  @override
  State<EmployeeAttendancePage> createState() => _EmployeeAttendancePageState();
}

class _EmployeeAttendancePageState extends State<EmployeeAttendancePage> {
  bool _isLoading = false;
  bool _isLoadingHistory = false;
  Map<String, dynamic>? _stats;
  List<dynamic> _attendanceHistory = [];
  // String? _errorMessage; // Removed - không sử dụng hoặc sẽ hiển thị bằng SnackBar

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);

    await Future.wait([_loadStats(), _loadHistory()]);

    setState(() => _isLoading = false);
  }

  Future<void> _loadStats() async {
    final result = await EmployeeDataService.getAttendanceStats();

    setState(() {
      if (result['error'] != null) {
        // Hiển thị lỗi bằng SnackBar thay vì lưu vào biến
        if (mounted) {
          ScaffoldMessenger.of(
            context,
          ).showSnackBar(SnackBar(content: Text('⚠️ ${result['error']}')));
        }
      } else {
        _stats = result['data'];
      }
    });
  }

  Future<void> _loadHistory() async {
    setState(() => _isLoadingHistory = true);

    final now = DateTime.now();
    final result = await EmployeeDataService.getAttendanceHistory(
      month: now.month.toString(),
      year: now.year.toString(),
    );

    setState(() {
      _isLoadingHistory = false;
      if (result['error'] == null && result['data'] != null) {
        _attendanceHistory = result['data'] is List ? result['data'] : [];
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            "⏰ Chấm công",
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 20),

          // Nút quét QR
          Card(
            color: Colors.blue.shade50,
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  Icon(
                    Icons.qr_code_scanner,
                    size: 80,
                    color: Colors.blue.shade700,
                  ),
                  const SizedBox(height: 15),
                  const Text(
                    'Quét mã QR để chấm công',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Vui lòng quét mã QR do công ty cung cấp',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.grey),
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton.icon(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Tính năng quét QR đang phát triển'),
                        ),
                      );
                    },
                    icon: const Icon(Icons.camera_alt),
                    label: const Text('Quét QR ngay'),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 30,
                        vertical: 15,
                      ),
                      backgroundColor: Colors.blue.shade700,
                      foregroundColor: Colors.white,
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 30),

          // Thống kê tháng này
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "📊 Thống kê tháng này",
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              TextButton(onPressed: _loadStats, child: const Text('Làm mới')),
            ],
          ),
          const SizedBox(height: 15),

          Row(
            children: [
              Expanded(
                child: _StatCard(
                  icon: Icons.check_circle,
                  label: 'Đi làm',
                  value: _stats?['total_days']?.toString() ?? '0',
                  unit: 'ngày',
                  color: Colors.green,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _StatCard(
                  icon: Icons.warning,
                  label: 'Đi muộn',
                  value: _stats?['late_days']?.toString() ?? '0',
                  unit: 'lần',
                  color: Colors.orange,
                ),
              ),
            ],
          ),

          const SizedBox(height: 10),

          Row(
            children: [
              Expanded(
                child: _StatCard(
                  icon: Icons.access_time,
                  label: 'Tổng giờ',
                  value: _stats?['total_hours']?.toString() ?? '0',
                  unit: 'giờ',
                  color: Colors.blue,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _StatCard(
                  icon: Icons.trending_up,
                  label: 'OT',
                  value: _stats?['ot_hours']?.toString() ?? '0',
                  unit: 'giờ',
                  color: Colors.purple,
                ),
              ),
            ],
          ),

          const SizedBox(height: 30),

          // Lịch sử chấm công
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "📅 Lịch sử chấm công",
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              DropdownButton<String>(
                value: 'Tháng này',
                items: const [
                  DropdownMenuItem(
                    value: 'Tháng này',
                    child: Text('Tháng này'),
                  ),
                  DropdownMenuItem(
                    value: 'Tháng trước',
                    child: Text('Tháng trước'),
                  ),
                  DropdownMenuItem(value: 'Tất cả', child: Text('Tất cả')),
                ],
                onChanged: (value) {},
              ),
            ],
          ),
          const SizedBox(height: 15),

          // Danh sách chấm công từ API
          _isLoadingHistory
              ? const Center(child: CircularProgressIndicator())
              : _attendanceHistory.isEmpty
              ? const Card(
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Center(
                    child: Text(
                      'Chưa có dữ liệu chấm công',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
                ),
              )
              : ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _attendanceHistory.length,
                itemBuilder: (context, index) {
                  final record = _attendanceHistory[index];
                  final date = record['date'] ?? '';
                  final checkIn = record['check_in_time'] ?? '-';
                  final checkOut = record['check_out_time'] ?? '-';
                  final isLate = record['is_late'] == true;

                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor:
                            isLate
                                ? Colors.orange.shade100
                                : Colors.green.shade100,
                        child: Icon(
                          isLate ? Icons.warning : Icons.check_circle,
                          color: isLate ? Colors.orange : Colors.green,
                        ),
                      ),
                      title: Text(date),
                      subtitle: Text('Vào: $checkIn • Ra: $checkOut'),
                      trailing:
                          isLate
                              ? const Chip(
                                label: Text(
                                  'Muộn',
                                  style: TextStyle(fontSize: 12),
                                ),
                                backgroundColor: Colors.orange,
                                labelStyle: TextStyle(color: Colors.white),
                              )
                              : const Icon(Icons.check, color: Colors.green),
                    ),
                  );
                },
              ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final String unit;
  final Color color;

  const _StatCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.unit,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(15),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 30, color: color),
            const SizedBox(height: 10),
            Text(
              label,
              style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 5),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  value,
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: color,
                  ),
                ),
                const SizedBox(width: 4),
                Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Text(
                    unit,
                    style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
