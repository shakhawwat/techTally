import 'package:flutter/material.dart';
import '../models/inventory_models.dart';

class InventorySummaryCard extends StatelessWidget {
  final InventorySummaryModel? summary;
  final bool isLoading;
  final VoidCallback? onRefresh;

  const InventorySummaryCard({
    super.key,
    required this.summary,
    this.isLoading = false,
    this.onRefresh,
  });

  String _formatCurrency(int minor) {
    final taka = minor / 100.0;
    return '৳${taka.toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    if (isLoading && summary == null) {
      return Card(
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: Color(0xFFE2E8F0)),
        ),
        color: Colors.white,
        child: const Padding(
          padding: EdgeInsets.all(24.0),
          child: Center(
            child: CircularProgressIndicator(color: Color(0xFF16C2FF)),
          ),
        ),
      );
    }

    final totalProducts = summary?.totalProducts ?? 0;
    final totalValuation = summary?.totalStockValueMinor ?? 0;
    final lowStock = summary?.lowStockCount ?? 0;
    final outOfStock = summary?.outOfStockCount ?? 0;
    final isReconciled = summary?.isReconciled ?? true;

    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // GL Reconciliation Ribbon
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isReconciled
                    ? const Color(0xFF10B981).withValues(alpha: 0.1)
                    : const Color(0xFFEF4444).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: isReconciled
                      ? const Color(0xFF10B981).withValues(alpha: 0.25)
                      : const Color(0xFFEF4444).withValues(alpha: 0.25),
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    isReconciled ? Icons.check_circle_rounded : Icons.warning_rounded,
                    size: 16,
                    color: isReconciled ? const Color(0xFF059669) : const Color(0xFFDC2626),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      isReconciled
                          ? 'লেজার (1200) ও স্টক সম্পূর্ণ সমন্বিত'
                          : 'সতর্কতা: লেজার ব্যালেন্স ও ইনভেন্টরিতে অমিল',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: isReconciled ? const Color(0xFF059669) : const Color(0xFFDC2626),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),

            // 4 Metrics Grid
            Row(
              children: [
                Expanded(
                  child: _buildMetricBox(
                    label: 'মোট পণ্য',
                    value: '$totalProducts',
                    subtitle: 'সক্রিয় পণ্য',
                    icon: Icons.inventory_2_outlined,
                    iconBg: const Color(0xFF16C2FF).withValues(alpha: 0.1),
                    iconColor: const Color(0xFF16C2FF),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildMetricBox(
                    label: 'মোট স্টক মূল্য',
                    value: _formatCurrency(totalValuation),
                    subtitle: 'WAC ভিত্তিক',
                    icon: Icons.account_balance_wallet_outlined,
                    iconBg: const Color(0xFF10B981).withValues(alpha: 0.1),
                    iconColor: const Color(0xFF10B981),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _buildMetricBox(
                    label: 'কম স্টক',
                    value: '$lowStock',
                    subtitle: 'রি-অর্ডার প্রয়োজন',
                    icon: Icons.trending_down_rounded,
                    iconBg: const Color(0xFFF59E0B).withValues(alpha: 0.1),
                    iconColor: const Color(0xFFD97706),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildMetricBox(
                    label: 'স্টক শেষ',
                    value: '$outOfStock',
                    subtitle: 'অবিলম্বে ক্রয় করুন',
                    icon: Icons.remove_circle_outline_rounded,
                    iconBg: const Color(0xFFEF4444).withValues(alpha: 0.1),
                    iconColor: const Color(0xFFDC2626),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMetricBox({
    required String label,
    required String value,
    required String subtitle,
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF64748B),
                ),
              ),
              Container(
                padding: const EdgeInsets.all(5),
                decoration: BoxDecoration(
                  color: iconBg,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Icon(icon, size: 14, color: iconColor),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            value,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              color: Color(0xFF0F172A),
              letterSpacing: -0.2,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: const TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w500,
              color: Color(0xFF94A3B8),
            ),
          ),
        ],
      ),
    );
  }
}
