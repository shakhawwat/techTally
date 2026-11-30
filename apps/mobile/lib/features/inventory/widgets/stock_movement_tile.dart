import 'package:flutter/material.dart';
import '../models/inventory_models.dart';

class StockMovementTile extends StatelessWidget {
  final StockMovementModel movement;
  final Function(String id)? onReverse;

  const StockMovementTile({
    super.key,
    required this.movement,
    this.onReverse,
  });

  String _formatMovementType(String type) {
    switch (type) {
      case 'OPENING_STOCK':
        return 'প্রারম্ভিক স্টক';
      case 'STOCK_RECEIPT':
        return 'পণ্য গ্রহণ';
      case 'STOCK_ISSUE':
        return 'পণ্য প্রদান';
      case 'STOCK_ADJUSTMENT_IN':
        return 'স্টক বৃদ্ধি সমন্বয়';
      case 'STOCK_ADJUSTMENT_OUT':
        return 'স্টক হ্রাস সমন্বয়';
      case 'PURCHASE_RECEIPT':
        return 'ক্রয় গ্রহণ';
      case 'SALE_ISSUE':
        return 'বিক্রয় ডেলিভারি';
      case 'REVERSAL':
        return 'সংশোধনী রিভার্সাল';
      default:
        return type;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isInflow = movement.isInflow;
    final isReversed = movement.status == 'REVERSED';

    final Color badgeBg = isReversed
        ? const Color(0xFF94A3B8).withValues(alpha: 0.1)
        : isInflow
            ? const Color(0xFF10B981).withValues(alpha: 0.1)
            : const Color(0xFFEF4444).withValues(alpha: 0.1);

    final Color badgeColor = isReversed
        ? const Color(0xFF64748B)
        : isInflow
            ? const Color(0xFF059669)
            : const Color(0xFFDC2626);

    final String sign = isInflow ? '+' : '-';

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: badgeBg,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(
              isInflow ? Icons.arrow_downward_rounded : Icons.arrow_upward_rounded,
              size: 16,
              color: badgeColor,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      _formatMovementType(movement.movementType),
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF0F172A),
                      ),
                    ),
                    if (isReversed) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'রিভার্সড',
                          style: TextStyle(fontSize: 9, color: Color(0xFF64748B)),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  movement.productNameBn ?? movement.productName ?? 'পণ্য ID: ${movement.productId}',
                  style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                if (movement.reason != null && movement.reason!.isNotEmpty)
                  Text(
                    'কারণ: ${movement.reason}',
                    style: const TextStyle(fontSize: 10, color: Color(0xFF94A3B8)),
                  ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '$sign${movement.quantity} ${movement.unit}',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: badgeColor,
                ),
              ),
              if (movement.totalCostMinor != null)
                Text(
                  '৳${(movement.totalCostMinor! / 100).toStringAsFixed(2)}',
                  style: const TextStyle(fontSize: 10, color: Color(0xFF64748B)),
                ),
              if (!isReversed && onReverse != null)
                GestureDetector(
                  onTap: () => onReverse!(movement.id),
                  child: const Padding(
                    padding: EdgeInsets.only(top: 2),
                    child: Text(
                      'রিভার্স',
                      style: TextStyle(fontSize: 10, color: Color(0xFFDC2626), fontWeight: FontWeight.w600),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
