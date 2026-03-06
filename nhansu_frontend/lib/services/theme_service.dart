import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ThemeService {
  static const String _themeKey = 'theme_mode';
  static const String _lightTheme = 'light';
  static const String _darkTheme = 'dark';
  static const String _systemTheme = 'system';

  // Lấy theme mode từ SharedPreferences
  static Future<ThemeMode> getThemeMode() async {
    final prefs = await SharedPreferences.getInstance();
    final themeString = prefs.getString(_themeKey) ?? _systemTheme;
    
    switch (themeString) {
      case _lightTheme:
        return ThemeMode.light;
      case _darkTheme:
        return ThemeMode.dark;
      default:
        return ThemeMode.system;
    }
  }

  // Lưu theme mode vào SharedPreferences
  static Future<void> setThemeMode(ThemeMode mode) async {
    final prefs = await SharedPreferences.getInstance();
    String themeString;
    
    switch (mode) {
      case ThemeMode.light:
        themeString = _lightTheme;
        break;
      case ThemeMode.dark:
        themeString = _darkTheme;
        break;
      default:
        themeString = _systemTheme;
    }
    
    await prefs.setString(_themeKey, themeString);
  }

  // Toggle giữa light và dark (không dùng system)
  static Future<ThemeMode> toggleTheme() async {
    final currentMode = await getThemeMode();
    final newMode = currentMode == ThemeMode.light 
        ? ThemeMode.dark 
        : ThemeMode.light;
    await setThemeMode(newMode);
    return newMode;
  }
}

