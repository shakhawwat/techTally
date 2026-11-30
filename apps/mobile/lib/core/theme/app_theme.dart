import 'package:flutter/material.dart';
import '../constants/app_constants.dart';

class AppTheme {
  AppTheme._();

  static ThemeData get lightTheme {
    final ColorScheme colorScheme = ColorScheme.fromSeed(
      seedColor: AppConstants.primaryColor,
      primary: AppConstants.primaryColor,
      onPrimary: Colors.white,
      surface: AppConstants.surfaceLightGray,
      onSurface: AppConstants.darkNavy,
      brightness: Brightness.light,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: Colors.white,
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.darkNavy,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: AppConstants.darkNavy,
          fontSize: 20,
          fontWeight: FontWeight.w600,
          letterSpacing: -0.2,
        ),
      ),
      cardTheme: CardThemeData(
        color: AppConstants.surfaceLightGray,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: AppConstants.borderGray, width: 1),
        ),
      ),
      textTheme: const TextTheme(
        displayLarge: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.bold),
        displayMedium: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.bold),
        headlineLarge: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.w600),
        headlineMedium: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.w600),
        titleLarge: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.w600),
        titleMedium: TextStyle(color: AppConstants.darkNavy, fontWeight: FontWeight.w500),
        bodyLarge: TextStyle(color: AppConstants.darkNavy),
        bodyMedium: TextStyle(color: AppConstants.darkNavy),
        bodySmall: TextStyle(color: AppConstants.textMuted),
      ),
    );
  }
}
