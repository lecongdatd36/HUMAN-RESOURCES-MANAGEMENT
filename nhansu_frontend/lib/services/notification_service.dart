import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationService {
  static final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();
  static bool _initialized = false;

  static Future<void> init() async {
    if (_initialized) return;
    const android = AndroidInitializationSettings('@mipmap/ic_launcher');
    const settings = InitializationSettings(android: android);
    await _plugin.initialize(settings);
    _initialized = true;
  }

  static Future<void> showSimple({
    required String title,
    required String body,
    int id = 0,
  }) async {
    try {
      final androidDetails = AndroidNotificationDetails(
        'chat_channel',
        'Chat',
        channelDescription: 'Thông báo tin nhắn',
        importance: Importance.high,
        priority: Priority.high,
        playSound: true,
      );
      final details = NotificationDetails(android: androidDetails);
      await _plugin.show(id, title, body, details);
    } catch (_) {
      // Nuốt lỗi để không crash app
    }
  }
}





