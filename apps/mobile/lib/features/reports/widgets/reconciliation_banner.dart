import 'package:flutter/material.dart';
import '../models/report_models.dart';

class ReconciliationBanner extends StatelessWidget {
  final ReportReconciliationResult? reconciliation;
  final VoidCallback? onViewDetails;

  const ReconciliationBanner({
    super.key,
    required this.reconciliation,
    this.onViewDetails,
  });

  @override
  Widget build(BuildContext context) {
    final isBalanced = reconciliation?.isBalanced ?? true;

    final bgColor = isBalanced ? const Color(0xFFF0FDF4) : const Color(0xFFFEF2F2);
    final borderColor = isBalanced ? const Color(0xFF86EFAC) : const Color(0xFFFCA5A5);
    final textColor = isBalanced ? const Color(0xFF166534) : const Color(0xFF991B1B);
    final subtextColor = isBalanced ? const Color(0xFF15803D) : const Color(0xFFB91C1C);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        children: [
          Icon(
            isBalanced ? Icons.verified_user_outlined : Icons.warning_amber_rounded,
            color: textColor,
            size: 24,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  isBalanced
                      ? '৭টি আর্থিক হিসাব নিরীক্ষা সফল'
                      : 'আর্থিক অসঙ্গতি সনাক্ত হয়েছে',
                  style: TextStyle(
                    color: textColor,
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
                Text(
                  isBalanced
                      ? 'ট্রায়াল ব্যালেন্স, ব্যালেন্স শিট ও ক্যাশ সমতা ১০০% নিখুঁত'
                      : 'পুনরায় নিরীক্ষা এবং সামঞ্জস্য প্রয়োজন',
                  style: TextStyle(
                    color: subtextColor,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          if (onViewDetails != null)
            TextButton(
              onPressed: onViewDetails,
              style: TextButton.styleFrom(
                foregroundColor: textColor,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: const Text(
                'নিরীক্ষা',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
              ),
            ),
        ],
      ),
    );
  }
}
