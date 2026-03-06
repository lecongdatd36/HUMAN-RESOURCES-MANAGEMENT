import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import '../../services/employee_data_service.dart';
import '../../services/base_api.dart';
import '../../services/employee_service.dart';
import 'change_password_page.dart';
import 'update_profile_page.dart';
import 'employee_login_page.dart';
import 'settings_page.dart';

class EmployeeProfilePage extends StatefulWidget {
  final Map<String, dynamic> employeeData;
  const EmployeeProfilePage({super.key, required this.employeeData});

  @override
  State<EmployeeProfilePage> createState() => _EmployeeProfilePageState();
}

class _EmployeeProfilePageState extends State<EmployeeProfilePage> {
  bool _loading = false;
  Map<String, dynamic>? _profile;
  String? _error;
  int _avatarVersion = 0; // Để force reload ảnh sau khi upload

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final res = await EmployeeDataService.getProfile();
    setState(() {
      _loading = false;
      _error = res['error'];
      _profile = res['data'];
    });
  }

  String? _avatarUrlOf(String id) {
    if (id.isEmpty) return null;
    final ts = DateTime.now().millisecondsSinceEpoch;
    // Thêm _avatarVersion vào URL để force reload khi upload mới
    final url = '${BaseApi.baseUrl}/employee/avatar/$id?ts=$ts&v=$_avatarVersion';
    print('🖼️ Avatar URL: $url');
    return url;
  }

  String _formatDate(String? raw) {
    if (raw == null || raw.isEmpty) return '—';
    try {
      final d = DateTime.parse(raw);
      return DateFormat('dd/MM/yyyy').format(d);
    } catch (_) {
      return raw;
    }
  }

  Future<void> _pickAndUploadAvatar() async {
    // Lưu context của parent widget
    final scaffoldContext = context;
    
    final picker = ImagePicker();
    final choice = await showModalBottomSheet<ImageSource>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (dialogContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library),
              title: const Text('Chọn từ thư viện'),
              onTap: () => Navigator.pop(dialogContext, ImageSource.gallery),
            ),
            ListTile(
              leading: const Icon(Icons.photo_camera),
              title: const Text('Chụp ảnh mới'),
              onTap: () => Navigator.pop(dialogContext, ImageSource.camera),
            ),
          ],
        ),
      ),
    );
    if (choice == null) return;

    // Hiển thị loading
    if (!mounted) return;
    showDialog(
      context: scaffoldContext,
      barrierDismissible: false,
      builder: (context) => const Center(
        child: CircularProgressIndicator(),
      ),
    );

    try {
      final x = await picker.pickImage(
        source: choice,
        maxWidth: 1024,
        imageQuality: 85,
      );
      
      if (x == null) {
        if (mounted) Navigator.pop(scaffoldContext);
        return;
      }

      final Uint8List bytes = await x.readAsBytes();
      final res = await EmployeeDataService.uploadAvatarBytes(bytes);

      if (!mounted) return;
      
      // Đóng loading dialog
      Navigator.pop(scaffoldContext);
      
      if (res['error'] != null) {
        ScaffoldMessenger.of(scaffoldContext).showSnackBar(
          SnackBar(
            content: Text('❌ Lỗi tải ảnh: ${res['error']}'),
            backgroundColor: Colors.red,
          ),
        );
      } else {
        ScaffoldMessenger.of(scaffoldContext).showSnackBar(
          const SnackBar(
            content: Text('✅ Ảnh đại diện đã cập nhật'),
            backgroundColor: Colors.green,
          ),
        );
        // Force reload ảnh bằng cách tăng version và reload profile
        if (mounted) {
          setState(() {
            _avatarVersion++; // Tăng version để force reload ảnh
          });
          // Đợi một chút để đảm bảo backend đã lưu ảnh
          await Future.delayed(const Duration(milliseconds: 300));
          await _load(); // Reload profile
        }
      }
    } catch (e) {
      if (mounted) {
        Navigator.pop(scaffoldContext);
        ScaffoldMessenger.of(scaffoldContext).showSnackBar(
          SnackBar(
            content: Text('❌ Lỗi: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _openChangePassword() async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const ChangePasswordPage()),
    );

    // Nếu đổi mật khẩu thành công, có thể reload profile (tuỳ chọn)
    if (result == true) {
      // Do nothing for now, password change doesn't affect profile data
    }
  }

  Future<void> _openUpdateProfile() async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => UpdateProfilePage(
              currentProfile: _profile ?? widget.employeeData,
            ),
      ),
    );

    // Nếu cập nhật thành công, reload lại profile
    if (result == true) {
      await _load(); // Reload profile data
    }
  }

  Future<void> _handleLogout() async {
    // Hiển thị dialog xác nhận
    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Xác nhận đăng xuất'),
        content: const Text('Bạn có chắc chắn muốn đăng xuất?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Hủy'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: const Text('Đăng xuất'),
          ),
        ],
      ),
    );

    if (confirm == true) {
      // Xóa token và dữ liệu
      await EmployeeService.logout();
      
      if (!mounted) return;
      
      // Chuyển về trang đăng nhập và xóa toàn bộ navigation stack
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => const EmployeeLoginPage()),
        (route) => false, // Xóa tất cả routes trước đó
      );
      
      // Hiển thị thông báo
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Đã đăng xuất thành công'),
          backgroundColor: Colors.green,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = _profile ?? widget.employeeData;
    final id = (data['id'] ?? '').toString();
    final name = data['full_name'] ?? 'Nhân viên';
    final email = data['email'] ?? '—';
    final phone = data['phone'] ?? '—';
    final department = data['department_name'] ?? data['department'] ?? '—';
    final position = data['position_name'] ?? data['position'] ?? '—';
    final joinDate = _formatDate(data['join_date']);
    final salaryGrade = data['salary_grade_name'] ?? '—';

    return Scaffold(
      backgroundColor: const Color(0xFFF6F7FB),
      appBar: AppBar(
        backgroundColor: Colors.indigo.shade600,
        elevation: 0,
        actions: [
          // icon Settings
          IconButton(
            icon: const Icon(Icons.settings),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const SettingsPage()),
              );
            },
          ),
          // icon tải lại nhỏ
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: IconButton(
              icon:
                  _loading
                      ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(
                          color: Colors.white,
                          strokeWidth: 2,
                        ),
                      )
                      : const Icon(Icons.refresh),
              onPressed: _loading ? null : _load,
            ),
          ),
        ],
      ),
      body:
          _error != null
              ? _ErrorBlock(message: _error!, onRetry: _load)
              : ListView(
                padding: EdgeInsets.zero,
                children: [
                  // Header gradient + avatar
                  _ProfileHeader(
                    name: name,
                    position: position,
                    avatarUrl: id.isEmpty ? null : _avatarUrlOf(id),
                    onChangeAvatar: _pickAndUploadAvatar,
                  ),
                  const SizedBox(height: 12),

                  // Quick stats
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: _QuickStats(
                      items: [
                        _Stat(
                          icon: Icons.badge,
                          label: 'Mã NV',
                          value: id.isEmpty ? '—' : id,
                        ),
                        _Stat(
                          icon: Icons.stars,
                          label: 'Bậc lương',
                          value: salaryGrade,
                        ),
                        _Stat(
                          icon: Icons.calendar_month,
                          label: 'Vào làm',
                          value: joinDate,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Info card
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: _InfoCard(
                      children: [
                        _infoTile(Icons.person, 'Họ và tên', name),
                        _divider(),
                        _infoTile(Icons.work, 'Chức vụ', position),
                        _divider(),
                        _infoTile(Icons.apartment, 'Phòng ban', department),
                        _divider(),
                        _infoTile(Icons.phone, 'Số điện thoại', phone),
                        _divider(),
                        _infoTile(Icons.email, 'Email', email),
                        _divider(),
                        _infoTile(
                          Icons.home,
                          'Địa chỉ',
                          data['address'] ?? '—',
                        ),
                        _divider(),
                        _infoTile(
                          Icons.cake,
                          'Ngày sinh',
                          _formatDate(data['date_of_birth']),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: ElevatedButton.icon(
                      onPressed: _openChangePassword,
                      icon: const Icon(Icons.lock_reset),
                      label: const Text('Đổi mật khẩu'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.indigo.shade600,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: ElevatedButton.icon(
                      onPressed: _openUpdateProfile,
                      icon: const Icon(Icons.edit),
                      label: const Text('Cập nhật hồ sơ'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green.shade600,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: ElevatedButton.icon(
                      onPressed: _handleLogout,
                      icon: const Icon(Icons.logout),
                      label: const Text('Đăng xuất'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.red.shade600,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                ],
              ),
    );
  }

  Widget _infoTile(IconData icon, String label, String value) {
    return ListTile(
      dense: true,
      leading: CircleAvatar(
        radius: 18,
        backgroundColor: Colors.indigo.shade50,
        child: Icon(icon, color: Colors.indigo.shade600, size: 20),
      ),
      title: Text(
        label,
        style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
      ),
      subtitle: Text(
        value,
        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 2),
    );
  }

  Widget _divider() => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 12),
    child: Divider(height: 1, color: Colors.grey.shade200),
  );
}

/* ---------- Widgets phụ ---------- */

class _ProfileHeader extends StatelessWidget {
  final String name;
  final String position;
  final String? avatarUrl;
  final VoidCallback onChangeAvatar;

  const _ProfileHeader({
    required this.name,
    required this.position,
    required this.avatarUrl,
    required this.onChangeAvatar,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Container(
          height: 140,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [Colors.indigo.shade600, Colors.indigo.shade400],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: const BorderRadius.only(
              bottomLeft: Radius.circular(22),
              bottomRight: Radius.circular(22),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.only(top: 70),
          child: Center(
            child: Column(
              children: [
                Stack(
                  alignment: Alignment.bottomRight,
                  children: [
                    CircleAvatar(
                      radius: 54,
                      backgroundColor: Colors.white,
                      child: CircleAvatar(
                        radius: 50,
                        backgroundColor: Colors.indigo.shade100,
                        child: (avatarUrl != null)
                            ? ClipOval(
                                child: Image.network(
                                  avatarUrl!,
                                  key: ValueKey(avatarUrl), // Key unique để force reload khi URL thay đổi
                                  width: 100,
                                  height: 100,
                                  fit: BoxFit.cover,
                                  errorBuilder: (context, error, stackTrace) {
                                    // Không log lỗi nếu là 404/204 (không có avatar là bình thường)
                                    if (!error.toString().contains('404') && !error.toString().contains('204')) {
                                      print('⚠️ [Avatar] Lỗi load avatar (không phải 404): $error');
                                    }
                                    // Nếu load ảnh lỗi, hiển thị chữ cái đầu
                                    return Text(
                                      name.isNotEmpty ? name[0].toUpperCase() : 'N',
                                      style: const TextStyle(
                                        fontSize: 36,
                                        fontWeight: FontWeight.bold,
                                        color: Colors.white,
                                      ),
                                    );
                                  },
                                  loadingBuilder: (context, child, loadingProgress) {
                                    if (loadingProgress == null) return child;
                                    return const Center(
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                                      ),
                                    );
                                  },
                                ),
                              )
                            : Text(
                                name.isNotEmpty ? name[0].toUpperCase() : 'N',
                                style: const TextStyle(
                                  fontSize: 36,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                ),
                              ),
                      ),
                    ),
                    InkWell(
                      onTap: onChangeAvatar,
                      child: CircleAvatar(
                        radius: 18,
                        backgroundColor: Colors.white,
                        child: CircleAvatar(
                          radius: 16,
                          backgroundColor: Colors.indigo.shade600,
                          child: const Icon(
                            Icons.edit,
                            size: 16,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  name,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  position,
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
                ),
                const SizedBox(height: 10),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _QuickStats extends StatelessWidget {
  final List<_Stat> items;
  const _QuickStats({required this.items});

  @override
  Widget build(BuildContext context) {
    return Row(
      children:
          items
              .map(
                (s) => Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    margin: const EdgeInsets.symmetric(horizontal: 6),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: const [
                        BoxShadow(
                          color: Colors.black12,
                          blurRadius: 10,
                          offset: Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(s.icon, color: Colors.indigo.shade600, size: 20),
                        const SizedBox(height: 10),
                        Text(
                          s.value,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          s.label,
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              )
              .toList(),
    );
  }
}

class _Stat {
  final IconData icon;
  final String label;
  final String value;
  _Stat({required this.icon, required this.label, required this.value});
}

class _InfoCard extends StatelessWidget {
  final List<Widget> children;
  const _InfoCard({required this.children});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: const [
          BoxShadow(
            color: Colors.black12,
            blurRadius: 10,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(children: children),
    );
  }
}

class _ErrorBlock extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _ErrorBlock({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline, size: 60, color: Colors.red),
            const SizedBox(height: 12),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh),
              label: const Text('Thử lại'),
            ),
          ],
        ),
      ),
    );
  }
}
