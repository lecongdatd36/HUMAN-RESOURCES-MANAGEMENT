import 'base_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

class EmployeeService {
  // 🔹 Đăng ký nhân viên đơn giản
  static Future<Map<String, dynamic>> registerSimple(
    String fullName,
    String phone,
    String email,
    String password,
  ) async {
    try {
      final data = await BaseApi.post('/employee/register', {
        'full_name': fullName,
        'phone': phone,
        'email': email,
        'password': password,
      });
      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }
      return Map<String, dynamic>.from(data);
    } catch (e) {
      print("❌ [RegisterSimple Error] $e");
      return {'error': e.toString()};
    }
  }

  // 🔹 Đăng nhập nhân viên
  static Future<Map<String, dynamic>> login(
    String phone,
    String password,
  ) async {
    try {
      print('📤 [Login] Gửi: $phone / ******');
      final response = await BaseApi.post('/employee/login', {
        'phone': phone,
        'password': password,
      });
      print('📥 [Login Response] $response');

      if (response is Map && response['success'] == true) {
        final data = response['data'];
        final token = data['token'];
        final employee = data['employee'];

        if (token != null && employee != null) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('token', token);
          
          // Convert employee_id to int safely
          final employeeId = employee['id'];
          if (employeeId != null) {
            final id = employeeId is int 
                ? employeeId 
                : (employeeId is String 
                    ? int.tryParse(employeeId) 
                    : null);
            if (id != null) {
              await prefs.setInt('employee_id', id);
            } else {
              print("⚠️ [Login] employee_id không hợp lệ: $employeeId");
            }
          }
          
          await prefs.setString(
            'employee_name',
            employee['name'] ?? employee['full_name'] ?? '',
          );
          await prefs.setString('employee_status', employee['status'] ?? '');
          print("✅ [Login] Lưu token và thông tin thành công");

          return {'token': token, 'employee': employee};
        }
      }
      return {
        'error':
            (response is Map && response['message'] is String)
                ? response['message']
                : 'Sai thông tin đăng nhập',
      };
    } catch (e) {
      print("❌ [Login Error] $e");
      return {'error': e.toString()};
    }
  }

  // 🔹 Lấy token nhanh
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  // 🔹 Lấy thông tin nhân viên đã lưu local
  static Future<Map<String, dynamic>> getLocalEmployee() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'id': prefs.getInt('employee_id'),
      'name': prefs.getString('employee_name'),
      'status': prefs.getString('employee_status'),
    };
  }

  // 🔹 Đăng xuất
  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    print("🚪 [Logout] Đã xóa token và dữ liệu nhân viên");
  }

  // --------------------------------------------------------
  // 🔹 LẤY HỒ SƠ NHÂN VIÊN
  // --------------------------------------------------------
  static Future<Map<String, dynamic>> getProfile() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return {'error': 'Chưa đăng nhập'};
      final data = await BaseApi.get('/employee/profile', token: token);
      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }
      return Map<String, dynamic>.from(data);
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // --------------------------------------------------------
  // 🔹 LẤY LỊCH SỬ CHẤM CÔNG CỦA NHÂN VIÊN
  // GET /api/attendance/my?month=X&year=Y
  // --------------------------------------------------------
  static Future<List<dynamic>> getMyAttendance({int? month, int? year}) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return [];
      
      String endpoint = '/attendance/my';
      if (month != null && year != null) {
        endpoint += '?month=$month&year=$year';
        print('📅 [getMyAttendance] Đang lấy dữ liệu tháng $month/$year');
      } else {
        print('📅 [getMyAttendance] Đang lấy tất cả dữ liệu');
      }
      
      print('🔗 [getMyAttendance] Endpoint: $endpoint');
      
      final data = await BaseApi.get(endpoint, token: token);
      
      print('📥 [getMyAttendance] Response type: ${data.runtimeType}');
      
      // Xử lý response - Backend trả về {success: true, data: [...]}
      if (data is Map) {
        if (data['data'] is List) {
          final list = data['data'] as List;
          print('📥 [getMyAttendance] Nhận được ${list.length} bản ghi từ Map.data');
          return list;
        }
        if (data['success'] == true && data['data'] is List) {
          final list = data['data'] as List;
          print('📥 [getMyAttendance] Nhận được ${list.length} bản ghi từ Map.success.data');
          return list;
        }
        print('⚠️ [getMyAttendance] Response Map nhưng không có data List. Keys: ${data.keys}');
        // Log toàn bộ response để debug (chỉ log một phần để không quá dài)
        if (data['data'] != null) {
          print('⚠️ [getMyAttendance] data type: ${data['data'].runtimeType}, value: ${data['data']}');
        }
      } else if (data is List) {
        print('📥 [getMyAttendance] Nhận được ${data.length} bản ghi (List trực tiếp)');
        return data;
      } else {
        print('⚠️ [getMyAttendance] Response không phải Map hoặc List: ${data.runtimeType}');
      }
      
      print('⚠️ [getMyAttendance] Trả về empty list');
      return [];
    } catch (e) {
      print('❌ [getMyAttendance] $e');
      return [];
    }
  }

  // --------------------------------------------------------
  // 🔹 LẤY BẢNG LƯƠNG THEO THÁNG
  // --------------------------------------------------------
  static Future<Map<String, dynamic>> getMonthlyPayroll() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final now = DateTime.now();
      final data = await BaseApi.get(
        '/employee/payroll/my?month=${now.month}&year=${now.year}',
        token: token,
      );
      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }
      if (data is Map && data['success'] == true && data['data'] != null) {
        return {'success': true, 'data': data['data']};
      }
      return {'success': true, 'data': data};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // --------------------------------------------------------
  // 🔹 QUÉT MÃ QR ĐỂ CHẤM CÔNG
  // --------------------------------------------------------
  static Future<Map<String, dynamic>> scanAttendance(String code) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return {'error': 'Chưa đăng nhập'};
      final data = await BaseApi.post(
        '/attendance/scan/$code',
        {},
        token: token,
      );
      if (data is Map && data['success'] == true) {
        return Map<String, dynamic>.from(data);
      }
      // Ưu tiên lấy message từ error hoặc message field
      return {
        'error':
            (data is Map && data['error'] is String)
                ? data['error']
                : (data is Map && data['message'] is String)
                ? data['message']
                : 'Chấm công thất bại',
      };
    } catch (e) {
      print('❌ [scanAttendance] $e');
      return {'error': e.toString()};
    }
  }

  // 🔹 LẤY DANH SÁCH THÔNG BÁO NHÂN VIÊN
  // GET /api/employee/notifications
  // --------------------------------------------------------
  static Future<List<dynamic>> getMyNotifications() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return [];
      final data = await BaseApi.get('/employee/notifications', token: token);
      if (data is Map && data['data'] is List) return data['data'];
      if (data is List) return data;
      return [];
    } catch (e) {
      print('❌ [getMyNotifications] $e');
      return [];
    }
  }

  // ✅ Đánh dấu đã đọc
  static Future<bool> markNotificationAsRead(int id) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return false;
      final data = await BaseApi.post(
        '/employee/notifications/$id/read',
        {},
        token: token,
      );
      if (data is Map && data['success'] == true) return true;
      return false;
    } catch (e) {
      print('❌ [markNotificationAsRead] $e');
      return false;
    }
  }

  // 📊 Lấy số thông báo chưa đọc
  static Future<int> getUnreadNotificationCount() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token');
      if (token == null) return 0;
      final data = await BaseApi.get(
        '/employee/notifications/unread-count',
        token: token,
      );
      if (data is Map && data['unread_count'] is int)
        return data['unread_count'];
      return 0;
    } catch (e) {
      print('❌ [getUnreadNotificationCount] $e');
      return 0;
    }
  }
}
