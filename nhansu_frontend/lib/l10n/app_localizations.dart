import 'package:flutter/material.dart';

class AppLocalizations {
  final Locale locale;

  AppLocalizations(this.locale);

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  static final Map<String, Map<String, String>> _localizedValues = {
    'vi': {
      // Common
      'app_name': 'Quản lý Nhân sự',
      'loading': 'Đang tải...',
      'error': 'Lỗi',
      'success': 'Thành công',
      'cancel': 'Hủy',
      'save': 'Lưu',
      'edit': 'Sửa',
      'delete': 'Xóa',
      'confirm': 'Xác nhận',
      'back': 'Quay lại',
      'next': 'Tiếp theo',
      'done': 'Hoàn thành',
      
      // Login & Register
      'login': 'Đăng nhập',
      'logout': 'Đăng xuất',
      'register': 'Đăng ký',
      'phone': 'Số điện thoại',
      'password': 'Mật khẩu',
      'confirm_password': 'Xác nhận mật khẩu',
      'forgot_password': 'Quên mật khẩu?',
      'login_success': 'Đăng nhập thành công',
      'login_failed': 'Đăng nhập thất bại',
      'register_success': 'Đăng ký thành công',
      'register_failed': 'Đăng ký thất bại',
      'please_fill_all_fields': 'Vui lòng nhập đầy đủ thông tin',
      'password_not_match': 'Mật khẩu không khớp',
      
      // Home
      'home': 'Trang chủ',
      'welcome': 'Chào mừng',
      'employee': 'Nhân viên',
      'quick_actions': 'Thao tác nhanh',
      'check_in': 'Chấm công',
      'attendance_history': 'Lịch sử chấm công',
      'leave_request': 'Xin nghỉ phép',
      'notifications': 'Thông báo',
      'unread_notifications': 'Thông báo chưa đọc',
      
      // Profile
      'profile': 'Hồ sơ',
      'personal_info': 'Thông tin cá nhân',
      'full_name': 'Họ và tên',
      'email': 'Email',
      'address': 'Địa chỉ',
      'date_of_birth': 'Ngày sinh',
      'gender': 'Giới tính',
      'male': 'Nam',
      'female': 'Nữ',
      'other': 'Khác',
      'department': 'Phòng ban',
      'position': 'Chức vụ',
      'join_date': 'Ngày vào làm',
      'update_profile': 'Cập nhật hồ sơ',
      'change_password': 'Đổi mật khẩu',
      'old_password': 'Mật khẩu cũ',
      'new_password': 'Mật khẩu mới',
      'update_success': 'Cập nhật thành công',
      'update_failed': 'Cập nhật thất bại',
      
      // Attendance
      'attendance': 'Chấm công',
      'check_in_time': 'Giờ vào',
      'check_out_time': 'Giờ ra',
      'total_hours': 'Tổng giờ',
      'work_date': 'Ngày làm việc',
      'status': 'Trạng thái',
      'working': 'Đang làm việc',
      'completed': 'Hoàn thành',
      'absent': 'Vắng mặt',
      'late': 'Đi trễ',
      'overtime': 'Làm thêm giờ',
      'scan_qr': 'Quét mã QR',
      'scan_qr_to_checkin': 'Quét mã QR để chấm công',
      'checkin_success': 'Chấm công vào thành công',
      'checkout_success': 'Chấm công ra thành công',
      'already_checked_in': 'Bạn đã chấm công vào rồi',
      'not_checked_in': 'Bạn chưa chấm công vào',
      'qr_expired': 'Mã QR đã hết hạn',
      'invalid_qr': 'Mã QR không hợp lệ',
      
      // Leave
      'leave': 'Nghỉ phép',
      'leave_requests': 'Đơn nghỉ phép',
      'create_leave_request': 'Tạo đơn nghỉ phép',
      'leave_type': 'Loại nghỉ phép',
      'annual_leave': 'Nghỉ phép năm',
      'sick_leave': 'Nghỉ ốm',
      'personal_leave': 'Nghỉ cá nhân',
      'unpaid_leave': 'Nghỉ không lương',
      'start_date': 'Ngày bắt đầu',
      'end_date': 'Ngày kết thúc',
      'reason': 'Lý do',
      'pending': 'Chờ duyệt',
      'approved': 'Đã duyệt',
      'rejected': 'Từ chối',
      'cancelled': 'Đã hủy',
      'create_success': 'Tạo đơn thành công',
      'cancel_leave': 'Hủy đơn nghỉ phép',
      
      // Payroll
      'payroll': 'Lương',
      'my_payroll': 'Bảng lương của tôi',
      'month': 'Tháng',
      'year': 'Năm',
      'base_salary': 'Lương cơ bản',
      'total_salary': 'Tổng lương',
      'bonus': 'Thưởng',
      'deduction': 'Khấu trừ',
      'paid': 'Đã trả',
      'pending_payment': 'Chờ thanh toán',
      
      // Notifications
      'notification': 'Thông báo',
      'no_notifications': 'Không có thông báo',
      'mark_as_read': 'Đánh dấu đã đọc',
      'mark_all_as_read': 'Đánh dấu tất cả đã đọc',
      
      // Settings
      'settings': 'Cài đặt',
      'theme': 'Giao diện',
      'language': 'Ngôn ngữ',
      'light_mode': 'Chế độ sáng',
      'dark_mode': 'Chế độ tối',
      'system_mode': 'Theo hệ thống',
      'vietnamese': 'Tiếng Việt',
      'english': 'Tiếng Anh',
      
      // Errors
      'network_error': 'Lỗi kết nối',
      'server_error': 'Lỗi máy chủ',
      'unknown_error': 'Lỗi không xác định',
      'try_again': 'Thử lại',
    },
    'en': {
      // Common
      'app_name': 'HR Management',
      'loading': 'Loading...',
      'error': 'Error',
      'success': 'Success',
      'cancel': 'Cancel',
      'save': 'Save',
      'edit': 'Edit',
      'delete': 'Delete',
      'confirm': 'Confirm',
      'back': 'Back',
      'next': 'Next',
      'done': 'Done',
      
      // Login & Register
      'login': 'Login',
      'logout': 'Logout',
      'register': 'Register',
      'phone': 'Phone',
      'password': 'Password',
      'confirm_password': 'Confirm Password',
      'forgot_password': 'Forgot Password?',
      'login_success': 'Login successful',
      'login_failed': 'Login failed',
      'register_success': 'Registration successful',
      'register_failed': 'Registration failed',
      'please_fill_all_fields': 'Please fill all fields',
      'password_not_match': 'Passwords do not match',
      
      // Home
      'home': 'Home',
      'welcome': 'Welcome',
      'employee': 'Employee',
      'quick_actions': 'Quick Actions',
      'check_in': 'Check In',
      'attendance_history': 'Attendance History',
      'leave_request': 'Leave Request',
      'notifications': 'Notifications',
      'unread_notifications': 'Unread Notifications',
      
      // Profile
      'profile': 'Profile',
      'personal_info': 'Personal Information',
      'full_name': 'Full Name',
      'email': 'Email',
      'address': 'Address',
      'date_of_birth': 'Date of Birth',
      'gender': 'Gender',
      'male': 'Male',
      'female': 'Female',
      'other': 'Other',
      'department': 'Department',
      'position': 'Position',
      'join_date': 'Join Date',
      'update_profile': 'Update Profile',
      'change_password': 'Change Password',
      'old_password': 'Old Password',
      'new_password': 'New Password',
      'update_success': 'Update successful',
      'update_failed': 'Update failed',
      
      // Attendance
      'attendance': 'Attendance',
      'check_in_time': 'Check In Time',
      'check_out_time': 'Check Out Time',
      'total_hours': 'Total Hours',
      'work_date': 'Work Date',
      'status': 'Status',
      'working': 'Working',
      'completed': 'Completed',
      'absent': 'Absent',
      'late': 'Late',
      'overtime': 'Overtime',
      'scan_qr': 'Scan QR Code',
      'scan_qr_to_checkin': 'Scan QR code to check in',
      'checkin_success': 'Check in successful',
      'checkout_success': 'Check out successful',
      'already_checked_in': 'You have already checked in',
      'not_checked_in': 'You have not checked in',
      'qr_expired': 'QR code expired',
      'invalid_qr': 'Invalid QR code',
      
      // Leave
      'leave': 'Leave',
      'leave_requests': 'Leave Requests',
      'create_leave_request': 'Create Leave Request',
      'leave_type': 'Leave Type',
      'annual_leave': 'Annual Leave',
      'sick_leave': 'Sick Leave',
      'personal_leave': 'Personal Leave',
      'unpaid_leave': 'Unpaid Leave',
      'start_date': 'Start Date',
      'end_date': 'End Date',
      'reason': 'Reason',
      'pending': 'Pending',
      'approved': 'Approved',
      'rejected': 'Rejected',
      'cancelled': 'Cancelled',
      'create_success': 'Created successfully',
      'cancel_leave': 'Cancel Leave',
      
      // Payroll
      'payroll': 'Payroll',
      'my_payroll': 'My Payroll',
      'month': 'Month',
      'year': 'Year',
      'base_salary': 'Base Salary',
      'total_salary': 'Total Salary',
      'bonus': 'Bonus',
      'deduction': 'Deduction',
      'paid': 'Paid',
      'pending_payment': 'Pending Payment',
      
      // Notifications
      'notification': 'Notification',
      'no_notifications': 'No notifications',
      'mark_as_read': 'Mark as read',
      'mark_all_as_read': 'Mark all as read',
      
      // Settings
      'settings': 'Settings',
      'theme': 'Theme',
      'language': 'Language',
      'light_mode': 'Light Mode',
      'dark_mode': 'Dark Mode',
      'system_mode': 'System Mode',
      'vietnamese': 'Vietnamese',
      'english': 'English',
      
      // Errors
      'network_error': 'Network error',
      'server_error': 'Server error',
      'unknown_error': 'Unknown error',
      'try_again': 'Try again',
    },
  };

  String translate(String key) {
    return _localizedValues[locale.languageCode]?[key] ?? key;
  }

  // Getters cho các key thường dùng
  String get appName => translate('app_name');
  String get loading => translate('loading');
  String get login => translate('login');
  String get logout => translate('logout');
  String get home => translate('home');
  String get profile => translate('profile');
  String get settings => translate('settings');
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) {
    return ['vi', 'en'].contains(locale.languageCode);
  }

  @override
  Future<AppLocalizations> load(Locale locale) async {
    return AppLocalizations(locale);
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}
