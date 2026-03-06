import 'base_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LeaveService {
  // 🔹 Lấy token
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  // 🔹 Tạo đơn nghỉ phép
  static Future<Map<String, dynamic>> createLeaveRequest({
    required String leaveType,
    required String startDate,
    required String endDate,
    required String reason,
  }) async {
    try {
      final token = await getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final data = await BaseApi.post(
        '/employee/leave-requests',
        {
          'leave_type': leaveType,
          'start_date': startDate,
          'end_date': endDate,
          'reason': reason,
        },
        token: token,
      );

      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }

      if (data is Map && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      }

      return {'error': 'Tạo đơn nghỉ phép thất bại'};
    } catch (e) {
      print('❌ [createLeaveRequest] $e');
      return {'error': e.toString()};
    }
  }

  // 🔹 Lấy danh sách đơn nghỉ phép của mình
  static Future<List<dynamic>> getMyLeaveRequests() async {
    try {
      final token = await getToken();
      if (token == null) return [];

      final data = await BaseApi.get(
        '/employee/leave-requests/my',
        token: token,
      );

      if (data is Map && data['data'] is List) {
        return data['data'];
      }
      if (data is List) {
        return data;
      }
      return [];
    } catch (e) {
      print('❌ [getMyLeaveRequests] $e');
      return [];
    }
  }

  // 🔹 Xem chi tiết đơn nghỉ phép
  static Future<Map<String, dynamic>> getLeaveRequestDetail(int id) async {
    try {
      final token = await getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final data = await BaseApi.get(
        '/employee/leave-requests/$id',
        token: token,
      );

      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }

      if (data is Map && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      }

      return {'error': 'Không thể tải chi tiết đơn nghỉ phép'};
    } catch (e) {
      print('❌ [getLeaveRequestDetail] $e');
      return {'error': e.toString()};
    }
  }

  // 🔹 Hủy đơn nghỉ phép
  static Future<Map<String, dynamic>> cancelLeaveRequest(int id) async {
    try {
      final token = await getToken();
      if (token == null) return {'error': 'Chưa đăng nhập'};

      final data = await BaseApi.put(
        '/employee/leave-requests/$id/cancel',
        {},
        token: token,
      );

      if (data is Map && data['error'] != null) {
        return {'error': data['error']};
      }

      if (data is Map && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      }

      return {'error': 'Hủy đơn nghỉ phép thất bại'};
    } catch (e) {
      print('❌ [cancelLeaveRequest] $e');
      return {'error': e.toString()};
    }
  }

  // 🔹 Lấy loại nghỉ phép hiển thị
  static String getLeaveTypeDisplay(String type) {
    const types = {
      'ANNUAL': 'Phép năm',
      'SICK': 'Nghỉ ốm',
      'PERSONAL': 'Nghỉ cá nhân',
      'UNPAID': 'Nghỉ không lương',
    };
    return types[type] ?? type;
  }

  // 🔹 Lấy trạng thái hiển thị
  static String getStatusDisplay(String status) {
    const statuses = {
      'PENDING': 'Chờ duyệt',
      'APPROVED': 'Đã duyệt',
      'REJECTED': 'Từ chối',
      'CANCELLED': 'Đã hủy',
    };
    return statuses[status] ?? status;
  }
}

