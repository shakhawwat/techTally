import 'package:flutter/foundation.dart';

class ApiConfig {
  ApiConfig._();

  static String? _customBaseUrl;

  static void setBaseUrl(String url) {
    _customBaseUrl = url;
  }

  static String get baseUrl {
    if (_customBaseUrl != null && _customBaseUrl!.isNotEmpty) {
      return _customBaseUrl!;
    }

    if (kIsWeb) {
      return 'http://127.0.0.1:4000/api/v1';
    }

    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        // 10.0.2.2 maps to host 127.0.0.1 in standard Android emulators.
        // For physical devices connected via ADB: 'adb reverse tcp:4000 tcp:4000'
        return 'http://10.0.2.2:4000/api/v1';
      case TargetPlatform.iOS:
      case TargetPlatform.linux:
      case TargetPlatform.macOS:
      case TargetPlatform.windows:
      default:
        return 'http://127.0.0.1:4000/api/v1';
    }
  }
}
