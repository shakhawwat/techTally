import 'package:flutter/material.dart';

class AppConstants {
  AppConstants._();

  static const String appName = 'techyTally';
  static const String tagline = 'Simple Accounting. Smarter Business.';
  static const String taglineBn = 'সহজ হিসাব। স্মার্ট ব্যবসা।';
  static const String companyName = 'Techy Fellow Limited';
  static const String appVersion = '1.0.0';

  // Branding Colors
  static const Color primaryColor = Color(0xFF16C2FF);
  static const Color darkNavy = Color(0xFF0F172A);
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF64748B);
  static const Color surfaceLightGray = Color(0xFFF8FAFC);
  static const Color borderGray = Color(0xFFE2E8F0);
  static const Color textMuted = Color(0xFF64748B);
  static const Color successColor = Color(0xFF16A34A);
  static const Color errorColor = Color(0xFFDC2626);

  // Supported Locales
  static const List<Locale> supportedLocales = [
    Locale('bn', 'BD'),
    Locale('en', 'US'),
  ];
}
