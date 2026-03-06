import 'package:flutter/material.dart';
import '../../services/theme_service.dart';
import '../../services/locale_service.dart';
import '../../l10n/app_localizations.dart';
import '../../main.dart';

class SettingsPage extends StatefulWidget {
  const SettingsPage({super.key});

  @override
  State<SettingsPage> createState() => _SettingsPageState();
}

class _SettingsPageState extends State<SettingsPage> {
  ThemeMode _currentTheme = ThemeMode.system;
  Locale _currentLocale = const Locale('vi', 'VN');
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    final theme = await ThemeService.getThemeMode();
    final locale = await LocaleService.getLocale();
    setState(() {
      _currentTheme = theme;
      _currentLocale = locale;
      _isLoading = false;
    });
  }

  Future<void> _changeTheme(ThemeMode mode) async {
    await ThemeService.setThemeMode(mode);
    setState(() {
      _currentTheme = mode;
    });
    // Cập nhật theme trong MyApp
    final appState = MyApp.of(context);
    if (appState != null) {
      appState.setThemeMode(mode);
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)?.translate('update_success') ?? 'Cập nhật thành công'),
          backgroundColor: Colors.green,
        ),
      );
    }
  }

  Future<void> _changeLocale(Locale locale) async {
    await LocaleService.setLocale(locale);
    setState(() {
      _currentLocale = locale;
    });
    // Cập nhật locale trong MyApp
    final appState = MyApp.of(context);
    if (appState != null) {
      appState.setLocale(locale);
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)?.translate('update_success') ?? 'Cập nhật thành công'),
          backgroundColor: Colors.green,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    
    if (_isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n?.translate('settings') ?? 'Cài đặt'),
        backgroundColor: Colors.indigo.shade600,
        foregroundColor: Colors.white,
      ),
      body: ListView(
        children: [
          // Theme Section
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n?.translate('theme') ?? 'Giao diện',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                _buildThemeOption(
                  context,
                  ThemeMode.light,
                  l10n?.translate('light_mode') ?? 'Chế độ sáng',
                  Icons.light_mode,
                ),
                _buildThemeOption(
                  context,
                  ThemeMode.dark,
                  l10n?.translate('dark_mode') ?? 'Chế độ tối',
                  Icons.dark_mode,
                ),
                _buildThemeOption(
                  context,
                  ThemeMode.system,
                  l10n?.translate('system_mode') ?? 'Theo hệ thống',
                  Icons.brightness_auto,
                ),
              ],
            ),
          ),
          
          const Divider(),
          
          // Language Section
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n?.translate('language') ?? 'Ngôn ngữ',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                _buildLanguageOption(
                  context,
                  const Locale('vi', 'VN'),
                  l10n?.translate('vietnamese') ?? 'Tiếng Việt',
                  '🇻🇳',
                ),
                _buildLanguageOption(
                  context,
                  const Locale('en', 'US'),
                  l10n?.translate('english') ?? 'Tiếng Anh',
                  '🇺🇸',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildThemeOption(
    BuildContext context,
    ThemeMode mode,
    String title,
    IconData icon,
  ) {
    final isSelected = _currentTheme == mode;
    
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Icon(icon, color: isSelected ? Colors.indigo.shade600 : null),
        title: Text(title),
        trailing: isSelected
            ? Icon(Icons.check_circle, color: Colors.indigo.shade600)
            : null,
        onTap: () => _changeTheme(mode),
      ),
    );
  }

  Widget _buildLanguageOption(
    BuildContext context,
    Locale locale,
    String title,
    String flag,
  ) {
    final isSelected = _currentLocale.languageCode == locale.languageCode;
    
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Text(flag, style: const TextStyle(fontSize: 24)),
        title: Text(title),
        trailing: isSelected
            ? Icon(Icons.check_circle, color: Colors.indigo.shade600)
            : null,
        onTap: () => _changeLocale(locale),
      ),
    );
  }
}

