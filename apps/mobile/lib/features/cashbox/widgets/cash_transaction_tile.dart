import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../models/cashbox_models.dart';

class CashTransactionTile extends StatelessWidget {
  final CashTransactionItemModel transaction;
  final bool isBengali;
  final VoidCallback? onReverse;

  const CashTransactionTile({
    super.key,
    required this.transaction,
    required this.isBengali,
    this.onReverse,
  });

  String _formatTk(int poisha) {
    return '৳${(poisha / 100).toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    final isInflow = transaction.isInflow;
    final color = transaction.isReversed
        ? Colors.grey
        : isInflow
            ? Colors.green.shade600
            : Colors.red.shade600;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              transaction.isReversed
                  ? Icons.block
                  : isInflow
                      ? Icons.arrow_downward
                      : Icons.arrow_upward,
              color: color,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  transaction.description,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: AppConstants.textPrimary,
                    decoration: transaction.isReversed
                        ? TextDecoration.lineThrough
                        : null,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  [
                    if (transaction.payeeOrPayerName != null)
                      transaction.payeeOrPayerName,
                    if (transaction.categoryName != null ||
                        transaction.categoryCode != null)
                      transaction.categoryName ?? transaction.categoryCode,
                    transaction.sourceReference.isNotEmpty
                        ? transaction.sourceReference
                        : transaction.sourceType,
                  ].where((e) => e != null && e.isNotEmpty).join(' • '),
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${isInflow ? "+" : "-"}${_formatTk(transaction.amountPoisha)}',
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 14,
                  color: color,
                  decoration: transaction.isReversed
                      ? TextDecoration.lineThrough
                      : null,
                ),
              ),
              if (transaction.runningBalancePoisha != null) ...[
                const SizedBox(height: 2),
                Text(
                  '${isBengali ? "ব্যালেন্স" : "Bal"}: ${_formatTk(transaction.runningBalancePoisha!)}',
                  style: TextStyle(fontSize: 10, color: Colors.grey.shade500),
                ),
              ],
            ],
          ),
          if (!transaction.isReversed &&
              transaction.id.startsWith('csh_') &&
              onReverse != null) ...[
            const SizedBox(width: 6),
            IconButton(
              icon: const Icon(Icons.undo, size: 18, color: Colors.red),
              onPressed: onReverse,
              tooltip: isBengali ? 'লেনদেন বাতিল' : 'Reverse',
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(),
            ),
          ],
        ],
      ),
    );
  }
}
