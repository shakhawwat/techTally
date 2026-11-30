import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/pos_models.dart';

class PosReceiptScreen extends StatelessWidget {
  final String businessName;
  final PosCheckoutResult checkout;

  const PosReceiptScreen({
    super.key,
    required this.businessName,
    required this.checkout,
  });

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';

    return Scaffold(
      backgroundColor: Colors.grey.shade100,
      appBar: AppBar(
        title: Text(isBn ? 'ডিজিটাল রসিদ' : 'Digital Receipt'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: Container(
            constraints: const BoxConstraints(maxWidth: 420),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.05),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Shop Header
                Center(
                  child: Column(
                    children: [
                      Text(
                        businessName,
                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        isBn ? 'খুচরা বিক্রয় রসিদ' : 'Retail Sales Receipt',
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                const Divider(height: 1, thickness: 1),
                const SizedBox(height: 10),

                // Meta Info
                _buildReceiptRow(isBn ? 'রসিদ নম্বর:' : 'Receipt #:', checkout.receiptNumber, isBold: true),
                const SizedBox(height: 4),
                _buildReceiptRow(isBn ? 'চালান নম্বর:' : 'Invoice #:', checkout.invoiceNumber),
                const SizedBox(height: 4),
                _buildReceiptRow(
                  isBn ? 'গ্রাহক:' : 'Customer:',
                  checkout.customerName ?? (isBn ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in Customer'),
                ),
                const SizedBox(height: 4),
                _buildReceiptRow(
                  isBn ? 'তারিখ:' : 'Date:',
                  DateTime.tryParse(checkout.transactionDate)?.toLocal().toString().split('.')[0] ??
                      checkout.transactionDate,
                ),
                const SizedBox(height: 10),
                const Divider(height: 1, thickness: 1),
                const SizedBox(height: 10),

                // Items Table Header
                Row(
                  children: [
                    Expanded(
                      flex: 4,
                      child: Text(
                        isBn ? 'পণ্য' : 'Item',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        isBn ? 'সংখ্যা' : 'Qty',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11),
                      ),
                    ),
                    Expanded(
                      flex: 3,
                      child: Text(
                        isBn ? 'মোট' : 'Total',
                        textAlign: TextAlign.right,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Divider(height: 1),
                const SizedBox(height: 6),

                // Items List
                if (checkout.lineItems.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Text(
                      isBn ? 'আইটেম তালিকা' : 'Item summary',
                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                    ),
                  )
                else
                  ...checkout.lineItems.map((item) {
                    final map = item is Map<String, dynamic> ? item : <String, dynamic>{};
                    final name = map['productName'] as String? ?? 'Product';
                    final qty = map['quantity'] ?? 1;
                    final total = (map['lineTotalMinor'] as num?)?.toInt() ?? 0;

                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          Expanded(
                            flex: 4,
                            child: Text(
                              name,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Expanded(
                            flex: 2,
                            child: Text(
                              '$qty',
                              textAlign: TextAlign.center,
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                          Expanded(
                            flex: 3,
                            child: Text(
                              MoneyFormatter.formatPoisha(total, isBengali: isBn),
                              textAlign: TextAlign.right,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                            ),
                          ),
                        ],
                      ),
                    );
                  }),

                const SizedBox(height: 10),
                const Divider(height: 1, thickness: 1),
                const SizedBox(height: 10),

                // Totals
                _buildReceiptRow(isBn ? 'সাবটোটাল:' : 'Subtotal:', MoneyFormatter.formatPoisha(checkout.subtotalMinor, isBengali: isBn)),
                if (checkout.discountMinor > 0) ...[
                  const SizedBox(height: 4),
                  _buildReceiptRow(
                    isBn ? 'মোট ছাড়:' : 'Total Discount:',
                    '-${MoneyFormatter.formatPoisha(checkout.discountMinor, isBengali: isBn)}',
                    color: Colors.red,
                  ),
                ],
                const SizedBox(height: 6),
                _buildReceiptRow(
                  isBn ? 'সর্বমোট প্রদেয়:' : 'Grand Total:',
                  MoneyFormatter.formatPoisha(checkout.totalMinor, isBengali: isBn),
                  isBold: true,
                  fontSize: 15,
                  color: AppConstants.primaryColor,
                ),
                const SizedBox(height: 6),
                _buildReceiptRow(
                  isBn ? 'পরিশোধ মাধ্যম (${checkout.checkoutType}):' : 'Paid (${checkout.checkoutType}):',
                  MoneyFormatter.formatPoisha(checkout.paidMinor, isBengali: isBn),
                  color: Colors.green,
                ),
                if (checkout.changeDueMinor > 0) ...[
                  const SizedBox(height: 4),
                  _buildReceiptRow(
                    isBn ? 'ফেরত (Change Due):' : 'Change Due:',
                    MoneyFormatter.formatPoisha(checkout.changeDueMinor, isBengali: isBn),
                    color: Colors.green,
                  ),
                ],
                if (checkout.outstandingMinor > 0) ...[
                  const SizedBox(height: 4),
                  _buildReceiptRow(
                    isBn ? 'বাকি রইল (Khata Due):' : 'Remaining Due:',
                    MoneyFormatter.formatPoisha(checkout.outstandingMinor, isBengali: isBn),
                    color: const Color(0xFFD97706),
                  ),
                ],

                const SizedBox(height: 20),
                const Divider(height: 1),
                const SizedBox(height: 12),

                // Footer
                Center(
                  child: Column(
                    children: [
                      Text(
                        isBn ? 'ধন্যবাদ, আবার আসবেন!' : 'Thank you for your business!',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        isBn ? 'techyTally দ্বারা ডিজিটাল রসিদ মুদ্রিত' : 'Powered by techyTally POS',
                        style: TextStyle(fontSize: 10, color: Colors.grey.shade500),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildReceiptRow(
    String label,
    String value, {
    bool isBold = false,
    double fontSize = 12,
    Color? color,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: fontSize, color: Colors.grey.shade700)),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: TextStyle(
              fontSize: fontSize,
              fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
              color: color ?? AppConstants.textPrimary,
            ),
          ),
        ),
      ],
    );
  }
}
