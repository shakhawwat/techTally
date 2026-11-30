import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/pos_models.dart';
import 'pos_receipt_screen.dart';

class PosCheckoutSuccessScreen extends StatelessWidget {
  final String businessId;
  final String businessName;
  final PosCheckoutResult checkout;

  const PosCheckoutSuccessScreen({
    super.key,
    required this.businessId,
    required this.businessName,
    required this.checkout,
  });

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(isBn ? 'বিক্রয় সম্পন্ন' : 'Sale Completed'),
        automaticallyImplyLeading: false,
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Spacer(),
              // Success Badge
              Center(
                child: Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(
                    color: Colors.green.shade50,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.check_circle, size: 54, color: Colors.green),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                isBn ? 'বিক্রয় সফলভাবে সম্পন্ন হয়েছে!' : 'Sale Completed Successfully!',
                textAlign: TextAlign.center,
                style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 18),
              ),
              const SizedBox(height: 6),
              Text(
                isBn
                  ? 'লেজার ও স্টক স্বয়ংক্রিয়ভাবে সমন্বয় করা হয়েছে।'
                  : 'Ledger and stock have been posted.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
              ),
              const SizedBox(height: 24),

              // Summary Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppConstants.surfaceLightGray,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppConstants.borderGray),
                ),
                child: Column(
                  children: [
                    _buildRow(isBn ? 'রসিদ নম্বর:' : 'Receipt #:', checkout.receiptNumber, isBold: true),
                    const SizedBox(height: 6),
                    _buildRow(isBn ? 'চালান নম্বর:' : 'Invoice #:', checkout.invoiceNumber),
                    const SizedBox(height: 6),
                    _buildRow(
                      isBn ? 'গ্রাহক:' : 'Customer:',
                      checkout.customerName ?? (isBn ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in'),
                    ),
                    const Divider(height: 16),
                    _buildRow(
                      isBn ? 'সর্বমোট বিক্রয়:' : 'Total Sale:',
                      MoneyFormatter.formatPoisha(checkout.totalMinor, isBengali: isBn),
                      isBold: true,
                    ),
                    const SizedBox(height: 6),
                    _buildRow(
                      isBn ? 'পরিশোধ:' : 'Paid:',
                      MoneyFormatter.formatPoisha(checkout.paidMinor, isBengali: isBn),
                      color: Colors.green,
                    ),
                    if (checkout.changeDueMinor > 0) ...[
                      const SizedBox(height: 6),
                      _buildRow(
                        isBn ? 'ফেরত দেওয়া হয়েছে:' : 'Change Due:',
                        MoneyFormatter.formatPoisha(checkout.changeDueMinor, isBengali: isBn),
                        color: Colors.green,
                      ),
                    ],
                    if (checkout.outstandingMinor > 0) ...[
                      const SizedBox(height: 6),
                      _buildRow(
                        isBn ? 'বাকি রইল:' : 'Remaining Due:',
                        MoneyFormatter.formatPoisha(checkout.outstandingMinor, isBengali: isBn),
                        color: const Color(0xFFD97706),
                      ),
                    ],
                  ],
                ),
              ),
              const Spacer(),

              // View Receipt Action
              OutlinedButton.icon(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => PosReceiptScreen(
                        businessName: businessName,
                        checkout: checkout,
                      ),
                    ),
                  );
                },
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                icon: const Icon(Icons.receipt_long),
                label: Text(
                  isBn ? 'রসিদ দেখুন' : 'View Receipt',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
              const SizedBox(height: 10),

              // Start New Sale Action
              ElevatedButton(
                onPressed: () {
                  Navigator.of(context).pop();
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppConstants.primaryColor,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(
                  isBn ? 'নতুন বিক্রি শুরু করুন' : 'Start New Sale',
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 15),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRow(String label, String value, {bool isBold = false, Color? color}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
        Text(
          value,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
            color: color ?? AppConstants.textPrimary,
          ),
        ),
      ],
    );
  }
}
