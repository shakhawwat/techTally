import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';

class CashSummaryCard extends StatelessWidget {
  final String title;
  final String amountFormatted;
  final String? subtitle;
  final String type; // 'balance', 'inflow', 'outflow', 'net'
  final VoidCallback? onTap;

  const CashSummaryCard({
    super.key,
    required this.title,
    required this.amountFormatted,
    this.subtitle,
    required this.type,
    this.onTap,
  });

  Color _getAccentColor() {
    switch (type) {
      case 'inflow':
        return Colors.green.shade600;
      case 'outflow':
        return Colors.red.shade600;
      case 'net':
        return Colors.indigo.shade600;
      case 'balance':
      default:
        return AppConstants.primaryColor;
    }
  }

  IconData _getIcon() {
    switch (type) {
      case 'inflow':
        return Icons.arrow_downward;
      case 'outflow':
        return Icons.arrow_upward;
      case 'net':
        return Icons.insights;
      case 'balance':
      default:
        return Icons.account_balance_wallet;
    }
  }

  @override
  Widget build(BuildContext context) {
    final accent = _getAccentColor();

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.grey.shade200),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.02),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Colors.grey.shade600,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  width: 28,
                  height: 28,
                  decoration: BoxDecoration(
                    color: accent.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(_getIcon(), size: 16, color: accent),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              amountFormatted,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: AppConstants.textPrimary,
                letterSpacing: -0.5,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 4),
              Text(
                subtitle!,
                style: TextStyle(fontSize: 10, color: Colors.grey.shade500),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
