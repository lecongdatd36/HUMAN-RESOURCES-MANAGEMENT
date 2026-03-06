import 'dart:convert';
import 'dart:io';
import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

class BaseApi {
  static String baseUrl = _resolveBaseUrl();
  static List<String> _candidates = _buildCandidates();

  static String _resolveBaseUrl() {
    const env = String.fromEnvironment('API_BASE_URL', defaultValue: '');
    if (env.isNotEmpty) return env;
    if (!kIsWeb && Platform.isAndroid) {
      return 'http://10.0.2.2:3000/api';
    }
    return 'http://192.168.1.19:3000/api';
  }

  static const Duration _timeout = Duration(
    seconds: 10,
  ); // Tăng timeout để dễ kết nối

  // Upload file (multipart) - dùng cho chat
  static Future<Map<String, dynamic>> uploadFile(
    String endpoint,
    File file, {
    String fieldName = 'file',
    String? token,
  }) async {
    try {
      final uri = Uri.parse('$baseUrl$endpoint');
      final req = http.MultipartRequest('POST', uri);
      req.files.add(await http.MultipartFile.fromPath(fieldName, file.path));
      req.headers.addAll({
        'Content-Type': 'multipart/form-data',
        if (token != null) 'Authorization': 'Bearer $token',
      });

      final streamed = await req.send().timeout(_timeout);
      final bodyText = await streamed.stream.bytesToString();
      final status = streamed.statusCode;

      dynamic body = {};
      try {
        body = bodyText.isNotEmpty ? jsonDecode(bodyText) : {};
      } catch (_) {
        body = {};
      }

      if (status >= 200 && status < 300) {
        return body is Map<String, dynamic>
            ? body
            : {'data': body, 'success': true};
      }

      final message =
          (body is Map && body['message'] is String)
              ? body['message']
              : 'Lỗi upload: $status';
      return {'error': message};
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  static List<String> _buildCandidates() {
    const env = String.fromEnvironment('API_BASE_URL', defaultValue: '');
    if (env.isNotEmpty) return [env];
    if (!kIsWeb && Platform.isAndroid) {
      // Thử cả 2 URL: emulator và điện thoại thật
      return ['http://192.168.1.19:3000/api', 'http://10.0.2.2:3000/api'];
    }
    return ['http://192.168.1.19:3000/api'];
  }

  static Future<http.Response> _requestWithFallback(
    Future<http.Response> Function(String base) exec,
  ) async {
    for (final b in _candidates) {
      try {
        print(' [BaseApi] Đang thử kết nối: $b');
        final res = await exec(b).timeout(_timeout);
        baseUrl = b;
        print(' [BaseApi] Kết nối thành công: $b');
        return res;
      } on TimeoutException catch (e) {
        print(' [BaseApi] Timeout: $b - ${e.message}');
        continue;
      } on SocketException catch (e) {
        print(' [BaseApi] Socket error: $b - ${e.message}');
        continue;
      } catch (e) {
        print(' [BaseApi] Error: $b - $e');
        continue;
      }
    }
    print(' [BaseApi] Tất cả URL đều thất bại');
    throw TimeoutException(
      'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.',
    );
  }

  // --- GET ---
  static Future<dynamic> get(String endpoint, {String? token}) async {
    try {
      final res = await _requestWithFallback(
        (b) => http.get(
          Uri.parse('$b$endpoint'),
          headers: {
            'Content-Type': 'application/json',
            if (token != null) 'Authorization': 'Bearer $token',
          },
        ),
      );
      return _handleResponse(res);
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // --- POST ---
  static Future<dynamic> post(
    String endpoint,
    Map<String, dynamic> data, {
    String? token,
  }) async {
    try {
      final res = await _requestWithFallback(
        (b) => http.post(
          Uri.parse('$b$endpoint'),
          headers: {
            'Content-Type': 'application/json',
            if (token != null) 'Authorization': 'Bearer $token',
          },
          body: jsonEncode(data),
        ),
      );
      return _handleResponse(res);
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // --- PUT ---
  static Future<dynamic> put(
    String endpoint,
    Map<String, dynamic> data, {
    String? token,
  }) async {
    try {
      final res = await _requestWithFallback(
        (b) => http.put(
          Uri.parse('$b$endpoint'),
          headers: {
            'Content-Type': 'application/json',
            if (token != null) 'Authorization': 'Bearer $token',
          },
          body: jsonEncode(data),
        ),
      );
      return _handleResponse(res);
    } catch (e) {
      return {'error': e.toString()};
    }
  }

  // --- Xử lý response chung ---
  static dynamic _handleResponse(http.Response res) {
    final text = res.body;
    dynamic body;
    try {
      body = text.isNotEmpty ? jsonDecode(text) : {};
    } catch (_) {
      body = {};
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return body;
    } else {
      final message =
          (body is Map && body['message'] is String)
              ? body['message']
              : 'Lỗi: ${res.statusCode}';
      return {'error': message};
    }
  }
}
