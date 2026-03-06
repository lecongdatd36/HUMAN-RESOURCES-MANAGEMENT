import 'base_api.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class EmployeeDataService {
  // Lấy token từ SharedPreferences
  static Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  // 🖼️ Upload avatar bằng multipart/form-data
  static Future<Map<String, dynamic>> uploadAvatarBytes(List<int> bytes) async {
    try {
      final token = await _getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final uri = Uri.parse('${BaseApi.baseUrl}/employee/avatar');
      final req = http.MultipartRequest('POST', uri);
      req.headers['Authorization'] = 'Bearer $token';
      req.files.add(
        http.MultipartFile.fromBytes('image', bytes, filename: 'avatar.png'),
      );

      final resp = await req.send();
      final body = await resp.stream.bytesToString();
      final data = jsonDecode(body);

      if (resp.statusCode >= 200 && resp.statusCode < 300) {
        return {'success': true, 'data': data};
      }
      return {'error': data['message'] ?? 'Lỗi: ${resp.statusCode}'};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 🖼️ Upload avatar bằng base64 (sử dụng PUT /employee/profile)
  static Future<Map<String, dynamic>> uploadAvatarBase64(
    List<int> bytes,
  ) async {
    try {
      final token = await _getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final base64Str = base64Encode(bytes);
      final response = await BaseApi.put('/employee/profile', {
        'avatar': base64Str,
      }, token: token);

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }
      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  static Future<Map<String, dynamic>> changePassword(
    String oldPassword,
    String newPassword,
  ) async {
    try {
      final token = await _getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};
      final response = await BaseApi.put('/employee/change-password', {
        'old_password': oldPassword,
        'new_password': newPassword,
      }, token: token);
      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }
      if (response is Map && response['message'] is String) {
        return {'success': true, 'message': response['message']};
      }
      return {'success': true};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 📝 Cập nhật thông tin cá nhân
  static Future<Map<String, dynamic>> updateProfile({
    String? fullName,
    String? email,
    String? address,
    String? dateOfBirth,
  }) async {
    try {
      final token = await _getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      // Tạo body chỉ với các field không null
      final Map<String, dynamic> body = {};
      if (fullName != null) body['full_name'] = fullName;
      if (email != null) body['email'] = email;
      if (address != null) body['address'] = address;
      if (dateOfBirth != null) body['date_of_birth'] = dateOfBirth;

      final response = await BaseApi.put(
        '/employee/profile',
        body,
        token: token,
      );

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      if (response is Map && response['message'] is String) {
        return {'success': true, 'message': response['message']};
      }

      return {'success': true};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // Lấy employee ID từ SharedPreferences
  static Future<int?> _getEmployeeId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getInt('employee_id');
  }

  // 📋 Lấy thông tin profile nhân viên
  static Future<Map<String, dynamic>> getProfile() async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      final response = await BaseApi.get('/employee/profile', token: token);

      print('🔵 [getProfile] Response: $response');

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      // Backend trả về format: {success, message, data: {...}}
      if (response['success'] == true && response['data'] != null) {
        return {'success': true, 'data': response['data']};
      }

      return {'success': true, 'data': response};
    } catch (e) {
      print('❌ [getProfile] Error: $e');
      return {'error': e.toString()};
    }
  }

  // ⏰ Lấy lịch sử chấm công
  static Future<Map<String, dynamic>> getAttendanceHistory({
    String? month,
    String? year,
  }) async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      // Backend API: GET /api/attendance/my (không hỗ trợ filter month/year)
      String endpoint = '/attendance/my';

      final response = await BaseApi.get(endpoint, token: token);

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 📊 Lấy thống kê chấm công tháng này
  static Future<Map<String, dynamic>> getAttendanceStats() async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      // TODO: Backend chưa có API này, tạm thời trả về empty
      // Cần thêm: GET /api/attendance/stats?month=X&year=Y
      return {
        'success': true,
        'data': {
          'total_days': 0,
          'late_days': 0,
          'ot_days': 0,
          'total_hours': 0,
          'work_days': 0,
        },
      };

      // KHI BACKEND CÓ API, BỎ COMMENT CODE NÀY:
      // final now = DateTime.now();
      // final response = await BaseApi.get(
      //   '/attendance/stats?month=${now.month}&year=${now.year}',
      //   token: token,
      // );
      // if (response is Map && response['error'] != null) {
      //   return Map<String, dynamic>.from(response);
      // }
      // return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 💰 Lấy bảng lương của chính mình theo tháng/năm
  static Future<Map<String, dynamic>> getMyPayroll({
    int? month,
    int? year,
  }) async {
    try {
      final token = await _getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final now = DateTime.now();
      final m = month ?? now.month;
      final y = year ?? now.year;

      final response = await BaseApi.get(
        '/employee/payroll/my?month=$m&year=$y',
        token: token,
      );

      if (response is Map && response['error'] != null) {
        return {'error': response['error']};
      }

      // Backend trả về: {success: true, data: [array], message: '...'}
      // Lấy phần tử đầu tiên của array
      final data = response['data'];
      if (data is List && data.isNotEmpty) {
        return {'success': true, 'data': Map<String, dynamic>.from(data[0])};
      }

      // Nếu không có data hoặc array rỗng
      return {'success': true, 'data': null};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 🔄 Lấy QR code đang active để chấm công
  static Future<Map<String, dynamic>> getActiveQR() async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      // Backend API: GET /api/attendance/current?type=IN (hoặc OUT)
      final response = await BaseApi.get('/attendance/current', token: token);

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // ✅ Quét QR để chấm công
  static Future<Map<String, dynamic>> scanQR(String qrCode) async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      // Backend API: POST /api/attendance/scan/:code (code ở URL, không phải body)
      final response = await BaseApi.post(
        '/attendance/scan/$qrCode',
        {}, // Empty body
        token: token,
      );

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 💰 Lấy bảng lương theo tháng (DEPRECATED - Dùng getMyPayroll thay thế)
  static Future<Map<String, dynamic>> getPayroll({
    int? month,
    int? year,
  }) async {
    // Chuyển sang dùng getMyPayroll
    return getMyPayroll(month: month, year: year);
  }

  // 📜 Lấy lịch sử lương (6 tháng gần nhất)
  static Future<Map<String, dynamic>> getPayrollHistory() async {
    try {
      final token = await _getToken();
      final employeeId = await _getEmployeeId();

      if (token == null || employeeId == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      // TODO: Backend chưa có API này
      // Tạm thời trả về empty array
      return {'success': true, 'data': []};

      // KHI BACKEND CÓ API, BỎ COMMENT CODE NÀY:
      // final response = await BaseApi.get('/payroll/history', token: token);
      // if (response is Map && response['error'] != null) {
      //   return Map<String, dynamic>.from(response);
      // }
      // return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // 🔔 Lấy danh sách thông báo
  static Future<Map<String, dynamic>> getNotifications() async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      final response = await BaseApi.get(
        '/employee/notifications',
        token: token,
      );

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // ✅ Đánh dấu thông báo đã đọc
  static Future<Map<String, dynamic>> markNotificationAsRead(
    int notificationId,
  ) async {
    try {
      final token = await _getToken();
      if (token == null) {
        return {'error': 'Chưa đăng nhập'};
      }

      final response = await BaseApi.post(
        '/employee/notifications/$notificationId/read',
        {},
        token: token,
      );

      if (response is Map && response['error'] != null) {
        return Map<String, dynamic>.from(response);
      }

      return {'success': true, 'data': response};
    } catch (e) {
      return {'error': e.toString()};
    }
  }
}
