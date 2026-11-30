import 'package:flutter/material.dart';
import 'connectivity_controller.dart';

class FinancialMutationOfflineException implements Exception {
  final String message;
  FinancialMutationOfflineException([this.message = 'Internet connection required to complete this financial transaction.']);

  @override
  String toString() => 'FinancialMutationOfflineException: $message';
}

class FinancialGuard {
  static const String defaultMessageEn = 'Internet connection required to complete this financial transaction.';
  static const String defaultMessageBn = 'এই আর্থিক লেনদেন সম্পন্ন করতে ইন্টারনেট সংযোগ প্রয়োজন।';

  /// Returns true if mutation is allowed (online), otherwise blocks and displays warning
  static bool canMutate({
    BuildContext? context,
    String? locale,
    bool showWarning = true,
  }) {
    final connectivity = ConnectivityController();
    if (!connectivity.isOnlineAndReachable) {
      if (showWarning && context != null && context.mounted) {
        final lang = locale ?? 'bn';
        final message = lang == 'bn' ? defaultMessageBn : defaultMessageEn;

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.cloud_off, color: Colors.white, size: 20),
                const SizedBox(width: 8),
                Expanded(child: Text(message)),
              ],
            ),
            backgroundColor: const Color(0xFFEF4444),
            duration: const Duration(seconds: 4),
          ),
        );
      }
      return false;
    }
    return true;
  }

  /// Strict assertion that throws if offline
  static void assertOnline([String? message]) {
    if (!ConnectivityController().isOnlineAndReachable) {
      throw FinancialMutationOfflineException(message ?? defaultMessageEn);
    }
  }
}
