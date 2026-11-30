import 'package:flutter/material.dart';
import '../../../core/utils/money_formatter.dart';

class InvoiceTotalsPanel extends StatelessWidget {
  final int subtotalMinor;
  final int discountMinor;
  final int taxMinor;
  final int totalMinor;
  final int paidMinor;
  final int outstandingMinor;
  final bool isBengali;

  const InvoiceTotalsPanel({
    super.key,
    required this.subtotalMinor,
    required this.discountMinor,
    required this.taxMinor,
    required this.totalMinor,
    required this.paidMinor,
    required this.outstandingMinor,
    this.isBengali = true,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildRow(
            label: isBengali ? 'সাবটোটাল' : 'Subtotal',
            amountMinor: subtotalMinor,
            color: const Color(0xFF475569),
          ),
          if (discountMinor > 0) ...[
            const SizedBox(height: 6),
            _buildRow(
              label: isBengali ? 'ছাড়' : 'Discount',
              amountMinor: -discountMinor,
              color: const Color(0xFF059669),
            ),
          ],
          if (taxMinor > 0) ...[
            const SizedBox(height: 6),
            _buildRow(
              label: isBengali ? 'ভ্যাট / ট্যাক্স' : 'Tax / VAT',
              amountMinor: taxMinor,
              color: const Color(0xFF475569),
            ),
          ],
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Divider(color: Color(0xFFCBD5E1), height: 1),
          ),
          _buildRow(
            label: isBengali ? 'সর্বমোট' : 'Total Amount',
            amountMinor: totalMinor,
            color: const Color(0xFF0F172A),
            isBold: true,
            fontSize: 15,
          ),
          const SizedBox(height: 6),
          _buildRow(
            label: isBengali ? 'পরিশোধিত' : 'Paid Amount',
            amountMinor: paidMinor,
            color: const Color(0xFF059669),
            isBold: true,
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Divider(color: Color(0xFFCBD5E1), height: 1),
          ),
          _buildRow(
            label: isBengali ? 'বকেয়া' : 'Balance Due',
            amountMinor: outstandingMinor,
            color: outstandingMinor > 0 ? const Color(0xFFDC2626) : const Color(0xFF059669),
            isBold: true,
            fontSize: 15,
          ),
        ],
      ),
    );
  }

  Widget _buildRow({
    required String label,
    required int amountMinor,
    required Color color,
    bool isBold = false,
    double fontSize = 13,
  }) {
    final prefix = amountMinor < 0 ? '- ' : '';
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: fontSize,
            color: color,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w500,
          ),
        ),
        Text(
          '$prefix${MoneyFormatter.formatPoisha(amountMinor.abs(), isBengali: isBengali)}',
          style: TextStyle(
            fontSize: fontSize,
            color: color,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
          ),
        ),
      ],
    );
  }
}
