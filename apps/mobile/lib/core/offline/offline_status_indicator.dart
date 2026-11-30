import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'connectivity_controller.dart';
import '../localization/app_strings.dart';
import '../localization/locale_controller.dart';

class OfflineStatusIndicator extends StatelessWidget {
  final DateTime? lastSyncAt;
  final VoidCallback? onRefresh;
  final bool compact;

  const OfflineStatusIndicator({
    super.key,
    this.lastSyncAt,
    this.onRefresh,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: ConnectivityController(),
      builder: (context, _) {
        final connectivity = ConnectivityController();
        final locale = LocaleController().currentLanguageCode;

        if (connectivity.isOnline && lastSyncAt == null) {
          return const SizedBox.shrink();
        }

        if (connectivity.isOffline || connectivity.isBackendUnavailable) {
          if (compact) {
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFFCA5A5)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.cloud_off, size: 14, color: Color(0xFFDC2626)),
                  const SizedBox(width: 4),
                  Text(
                    AppStrings.tr('offline_mode', locale: locale),
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFFDC2626),
                    ),
                  ),
                ],
              ),
            );
          }

          return Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: const BoxDecoration(
              color: Color(0xFFFEF2F2),
              border: Border(
                bottom: BorderSide(color: Color(0xFFFCA5A5), width: 1),
              ),
            ),
            child: Row(
              children: [
                const Icon(Icons.cloud_off, size: 18, color: Color(0xFFDC2626)),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        AppStrings.tr('offline_mode', locale: locale),
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFFDC2626),
                        ),
                      ),
                      Text(
                        AppStrings.tr('offline_snapshot_outdated', locale: locale),
                        style: const TextStyle(
                          fontSize: 11,
                          color: Color(0xFF991B1B),
                        ),
                      ),
                      if (lastSyncAt != null)
                        Text(
                          '${AppStrings.tr('last_updated', locale: locale)}: ${DateFormat('hh:mm a, dd MMM').format(lastSyncAt!)}',
                          style: const TextStyle(
                            fontSize: 10,
                            color: Color(0xFF7F1D1D),
                          ),
                        ),
                    ],
                  ),
                ),
                if (onRefresh != null)
                  TextButton.icon(
                    onPressed: onRefresh,
                    icon: const Icon(Icons.refresh, size: 14, color: Color(0xFFDC2626)),
                    label: Text(
                      AppStrings.tr('retry', locale: locale),
                      style: const TextStyle(fontSize: 12, color: Color(0xFFDC2626)),
                    ),
                  ),
              ],
            ),
          );
        }

        // Online with sync info
        if (lastSyncAt != null && compact) {
          return Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.check_circle, size: 12, color: Color(0xFF10B981)),
              const SizedBox(width: 4),
              Text(
                '${AppStrings.tr('last_updated', locale: locale)}: ${DateFormat('hh:mm a').format(lastSyncAt!)}',
                style: const TextStyle(fontSize: 10, color: Color(0xFF64748B)),
              ),
            ],
          );
        }

        return const SizedBox.shrink();
      },
    );
  }
}
