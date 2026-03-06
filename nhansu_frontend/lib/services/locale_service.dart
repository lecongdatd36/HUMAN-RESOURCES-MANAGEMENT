import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LocaleService {
  static const String _localeKey = 'app_locale';
  static const Locale _defaultLocale = Locale('vi', 'VN');

  // Lấy locale từ SharedPreferences
  static Future<Locale> getLocale() async {
    final prefs = await SharedPreferences.getInstance();
    final localeString = prefs.getString(_localeKey);
    
    if (localeString == null) {
      return _defaultLocale;
    }
    
    final parts = localeString.split('_');
    if (parts.length == 2) {
      return Locale(parts[0], parts[1]);
    }
    
    return _defaultLocale;
  }

  // Lưu locale vào SharedPreferences
  static Future<void> setLocale(Locale locale) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_localeKey, '${locale.languageCode}_${locale.countryCode}');
  }

  // Toggle giữa tiếng Việt và tiếng Anh
  static Future<Locale> toggleLocale() async {
    final currentLocale = await getLocale();
    final newLocale = currentLocale.languageCode == 'vi'
        ? const Locale('en', 'US')
        : const Locale('vi', 'VN');
    await setLocale(newLocale);
    return newLocale;
  }

  // Danh sách các locale được hỗ trợ
  static const List<Locale> supportedLocales = [
    Locale('vi', 'VN'),
    Locale('en', 'US'),
  ];
}

