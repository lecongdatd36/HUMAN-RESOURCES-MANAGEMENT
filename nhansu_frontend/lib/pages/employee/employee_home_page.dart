import 'package:flutter/material.dart';
import '../../services/employee_service.dart';
import '../../services/employee_data_service.dart';
import '../../services/base_api.dart';
import '../../l10n/app_localizations.dart';
import 'employee_checkin_page.dart';
import 'employee_attendance_history_page.dart';
import 'employee_profile_page.dart';
import 'employee_payroll_page.dart';
import 'employee_leave_requests_page.dart';
import 'employee_notifications_page.dart';
import 'employee_chat_page.dart';
import 'employee_faq_page.dart';
import 'employee_ai_chat_page.dart';

class EmployeeHomePage extends StatefulWidget {
  final Map<String, dynamic> employeeData;
  const EmployeeHomePage({super.key, required this.employeeData});

  @override
  State<EmployeeHomePage> createState() => _EmployeeHomePageState();
}

class _EmployeeHomePageState extends State<EmployeeHomePage> {
  int _selectedTab = 0;
  Map<String, dynamic>? _profile;
  // List<dynamic> _attendanceList = []; // Removed - không sử dụng
  Map<String, dynamic>? _payroll;
  bool _isLoading = true;
  int _unreadNotificationCount = 0;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      // Lấy profile từ EmployeeDataService.getProfile() để đảm bảo format đúng
      final profileRes = await EmployeeDataService.getProfile();
      final profile = profileRes['data'] ?? profileRes;
      
      // final attendance = await EmployeeService.getMyAttendance(); // Removed - không sử dụng
      final payrollRes = await EmployeeDataService.getMyPayroll();
      final unreadCount = await EmployeeService.getUnreadNotificationCount();

      setState(() {
        _profile = profile is Map ? Map<String, dynamic>.from(profile) : null;
        // _attendanceList = attendance; // Removed - không sử dụng
        _payroll = payrollRes['data'] ?? payrollRes;
        _unreadNotificationCount = unreadCount;
        _isLoading = false;
      });
    } catch (e) {
      print('❌ Lỗi load data: $e');
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final name =
        _profile?['full_name'] ??
        _profile?['name'] ??
        widget.employeeData['full_name'] ??
        widget.employeeData['name'] ??
        'Nhân viên';
    final position =
        _profile?['position_name'] ??
        widget.employeeData['position_name'] ??
        'Nhân viên';

    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF5F7FA),
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Colors.indigo.shade600,
        foregroundColor: Colors.white,
        title: const SizedBox.shrink(), // Bỏ chữ "Trang chủ"
        actions: [
          // Icon chuông thông báo với badge
          Stack(
            children: [
              IconButton(
                icon: const Icon(Icons.notifications),
                onPressed: () async {
                  final result = await Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => const EmployeeNotificationsPage(),
                    ),
                  );
                  // Reload số thông báo chưa đọc sau khi quay lại
                  if (result == true || mounted) {
                    final unreadCount = await EmployeeService.getUnreadNotificationCount();
                    setState(() {
                      _unreadNotificationCount = unreadCount;
                    });
                  }
                },
              ),
              if (_unreadNotificationCount > 0)
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      color: Colors.red,
                      shape: BoxShape.circle,
                    ),
                    constraints: const BoxConstraints(
                      minWidth: 16,
                      minHeight: 16,
                    ),
                    child: Text(
                      _unreadNotificationCount > 99 ? '99+' : '${_unreadNotificationCount}',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                ),
            ],
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              setState(() => _isLoading = true);
              _loadData();
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 🧑‍💼 Header với thông tin nhân viên
              Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Colors.indigo.shade600, Colors.indigo.shade400],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.indigo.withOpacity(0.3),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                padding: const EdgeInsets.all(20),
                child: Row(
                  children: [
                    // Ảnh đại diện hoặc chữ cái đầu
                    _buildAvatar((_profile?['id']?.toString() ?? widget.employeeData['id']?.toString()) ?? '', name),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Xin chào,',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.9),
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            name,
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                          Text(
                            position,
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.8),
                              fontSize: 14,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // 💵 Lương tháng hiện tại (Card đẹp hơn)
              if (_payroll != null) ...[
                Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [Colors.green.shade400, Colors.green.shade600],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.green.withOpacity(0.3),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Lương tháng ${DateTime.now().month}/${DateTime.now().year}',
                            style: TextStyle(
                              fontSize: 14,
                              color: Colors.white.withOpacity(0.9),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Icon(
                              Icons.account_balance_wallet,
                              color: Colors.white,
                              size: 20,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          '${(double.tryParse('${_payroll?['net_salary'] ?? _payroll?['gross_salary'] ?? _payroll?['total_salary'] ?? 0}') ?? 0).toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]},')}₫',
                          style: const TextStyle(
                            fontSize: 32,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          _buildInfoChip(
                            Icons.access_time,
                            '${_payroll?['total_hours'] ?? 0}h',
                            Colors.white.withOpacity(0.9),
                          ),
                          const SizedBox(width: 12),
                          _buildInfoChip(
                            Icons.timer,
                            'OT: ${_payroll?['ot_days'] ?? 0} ngày',
                            Colors.white.withOpacity(0.9),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
              ],

              // ⚡ Thao tác nhanh
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Thao tác nhanh',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.grey.shade800,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.qr_code_scanner,
                      title: 'Quét mã QR',
                      subtitle: 'Chấm công',
                      color: Colors.blue,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => const EmployeeCheckInPage(),
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.calendar_today,
                      title: 'Nghỉ phép',
                      subtitle: 'Xin nghỉ',
                      color: Colors.orange,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => const EmployeeLeaveRequestsPage(),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.history,
                      title: 'Lịch sử',
                      subtitle: 'Chấm công',
                      color: Colors.purple,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => const EmployeeAttendanceHistoryPage(),
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.account_balance_wallet,
                      title: 'Bảng lương',
                      subtitle: 'Chi tiết',
                      color: Colors.teal,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => EmployeePayrollPage(
                              employeeData: _profile ?? widget.employeeData,
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.help_outline,
                      title: 'Hỏi đáp',
                      subtitle: 'FAQ nhanh',
                      color: Colors.indigo,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => const EmployeeFaqPage(),
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _buildQuickActionCard(
                      icon: Icons.smart_toy,
                      title: 'Chat AI',
                      subtitle: 'Trả lời nhanh',
                      color: Colors.deepPurple,
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => const EmployeeAiChatPage(),
                          ),
                        );
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),

      // 🧭 Thanh điều hướng dưới
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedTab,
        onTap: (index) {
          setState(() => _selectedTab = index);
          if (index == 1) {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => const EmployeeAttendanceHistoryPage(),
              ),
            );
          } else if (index == 2) {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder:
                    (_) => EmployeePayrollPage(
                      employeeData: _profile ?? widget.employeeData,
                    ),
              ),
            );
          } else if (index == 3) {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => const EmployeeChatPage(),
              ),
            );
          } else if (index == 4) {
            Navigator.push(
              context,
              MaterialPageRoute(
                builder:
                    (_) => EmployeeProfilePage(
                      employeeData: _profile ?? widget.employeeData,
                    ),
              ),
            ).then((_) {
              // Reload dữ liệu khi quay lại từ trang profile
              _loadData();
            });
          }
        },
        selectedItemColor: Colors.indigo.shade600,
        unselectedItemColor: Colors.grey,
        type: BottomNavigationBarType.fixed,
        items: [
          BottomNavigationBarItem(
            icon: const Icon(Icons.home),
            label: AppLocalizations.of(context)?.translate('home') ?? 'Trang chủ',
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.access_time),
            label: AppLocalizations.of(context)?.translate('attendance') ?? 'Chấm công',
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.attach_money),
            label: AppLocalizations.of(context)?.translate('payroll') ?? 'Lương',
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.chat),
            label: AppLocalizations.of(context)?.translate('chat') ?? 'Chat',
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.person),
            label: AppLocalizations.of(context)?.translate('profile') ?? 'Cá nhân',
          ),
        ],
      ),
    );
  }

  // 🧩 Thẻ thao tác nhanh
  Widget _buildQuickActionCard({
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.05),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(
                icon,
                size: 32,
                color: color,
              ),
            ),
            const SizedBox(height: 12),
            Text(
              title,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              subtitle,
              style: TextStyle(
                fontSize: 12,
                color: Colors.grey.shade600,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // 🧩 Chip thông tin
  // Hiển thị ảnh đại diện hoặc chữ cái đầu
  Widget _buildAvatar(String employeeId, String name) {
    if (employeeId.isEmpty) {
      return CircleAvatar(
        radius: 35,
        backgroundColor: Colors.white,
        child: Text(
          name.isNotEmpty ? name[0].toUpperCase() : 'N',
          style: TextStyle(
            color: Colors.indigo.shade600,
            fontSize: 28,
            fontWeight: FontWeight.bold,
          ),
        ),
      );
    }

    final avatarUrl = '${BaseApi.baseUrl.replaceAll('/api', '')}/api/employee/avatar/$employeeId?t=${DateTime.now().millisecondsSinceEpoch}';
    
    return CircleAvatar(
      radius: 35,
      backgroundColor: Colors.white,
      child: ClipOval(
        child: Image.network(
          avatarUrl,
          width: 70,
          height: 70,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) {
            // Không log lỗi nếu là 404/204 (không có avatar là bình thường)
            // Chỉ log nếu là lỗi khác
            if (error.toString().contains('404') || error.toString().contains('204')) {
              // Im lặng, không log
            } else {
              print('⚠️ [Avatar] Lỗi load avatar (không phải 404): $error');
            }
            // Fallback về chữ cái đầu nếu không load được ảnh
            return Text(
              name.isNotEmpty ? name[0].toUpperCase() : 'N',
              style: TextStyle(
                color: Colors.indigo.shade600,
                fontSize: 28,
                fontWeight: FontWeight.bold,
              ),
            );
          },
          loadingBuilder: (context, child, loadingProgress) {
            if (loadingProgress == null) return child;
            // Hiển thị loading indicator khi đang tải
            return Center(
              child: CircularProgressIndicator(
                value: loadingProgress.expectedTotalBytes != null
                    ? loadingProgress.cumulativeBytesLoaded / loadingProgress.expectedTotalBytes!
                    : null,
                strokeWidth: 2,
                valueColor: AlwaysStoppedAnimation<Color>(Colors.indigo.shade600),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildInfoChip(IconData icon, String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.2),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 6),
          Text(
            text,
            style: TextStyle(
              fontSize: 12,
              color: color,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

