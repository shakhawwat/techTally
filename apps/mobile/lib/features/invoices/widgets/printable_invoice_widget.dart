import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/invoice_models.dart';
import 'invoice_status_badge.dart';
import 'payment_status_badge.dart';

class PrintableInvoiceWidget extends StatelessWidget {
  final String invoiceNumber;
  final String partnerName;
  final bool isCustomer;
  final String date;
  final String dueDate;
  final String paymentType;
  final String invoiceStatus;
  final String paymentStatus;
  final List<InvoiceLineItemModel> lineItems;
  final int subtotalMinor;
  final int discountMinor;
  final int taxMinor;
  final int totalMinor;
  final int paidMinor;
  final int outstandingMinor;
  final String? notes;
  final String businessName;
  final bool isBengali;

  const PrintableInvoiceWidget({
    super.key,
    required this.invoiceNumber,
    required this.partnerName,
    required this.isCustomer,
    required this.date,
    required this.dueDate,
    required this.paymentType,
    required this.invoiceStatus,
    required this.paymentStatus,
    required this.lineItems,
    required this.subtotalMinor,
    required this.discountMinor,
    required this.taxMinor,
    required this.totalMinor,
    required this.paidMinor,
    required this.outstandingMinor,
    this.notes,
    required this.businessName,
    this.isBengali = true,
  });

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.15),
              blurRadius: 20,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Top Action Bar
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: const BoxDecoration(
                color: Color(0xFF0F172A),
                borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    isBengali ? 'বাণিজ্যিক চালান ভিউ' : 'Commercial Invoice Preview',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                  Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.print, color: Colors.white, size: 20),
                        tooltip: isBengali ? 'প্রিন্ট' : 'Print',
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                isBengali
                                    ? 'প্রিন্ট কমান্ড সম্পন্ন হয়েছে'
                                    : 'Print layout prepared successfully',
                              ),
                            ),
                          );
                        },
                      ),
                      IconButton(
                        icon: const Icon(Icons.close, color: Colors.white, size: 20),
                        onPressed: () => Navigator.of(context).pop(),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // Scrollable Receipt Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Header
                    Center(
                      child: Column(
                        children: [
                          Text(
                            businessName.isNotEmpty ? businessName : 'techyTally Business',
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: AppConstants.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            isCustomer
                                ? (isBengali ? 'বিক্রয় চালান' : 'SALES INVOICE')
                                : (isBengali ? 'ক্রয় বিল' : 'PURCHASE BILL'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppConstants.primaryColor,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.5,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '#$invoiceNumber',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppConstants.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              InvoiceStatusBadge(status: invoiceStatus, isBengali: isBengali),
                              const SizedBox(width: 8),
                              PaymentStatusBadge(status: paymentStatus, isBengali: isBengali),
                            ],
                          ),
                        ],
                      ),
                    ),

                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Divider(color: Color(0xFFE2E8F0)),
                    ),

                    // Bill To / Date Row
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isCustomer
                                    ? (isBengali ? 'গ্রাহক:' : 'Billed To:')
                                    : (isBengali ? 'সরবরাহকারী:' : 'Supplier:'),
                                style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), fontWeight: FontWeight.bold),
                              ),
                              Text(
                                partnerName,
                                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                              ),
                              Text(
                                '${isBengali ? 'পেমেন্ট: ' : 'Type: '}$paymentType',
                                style: const TextStyle(fontSize: 11, color: Color(0xFF475569)),
                              ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '${isBengali ? 'তারিখ: ' : 'Date: '}$date',
                              style: const TextStyle(fontSize: 11, color: Color(0xFF475569)),
                            ),
                            Text(
                              '${isBengali ? 'মেয়াদ: ' : 'Due: '}$dueDate',
                              style: const TextStyle(fontSize: 11, color: Color(0xFF475569), fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      ],
                    ),

                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Divider(color: Color(0xFFE2E8F0)),
                    ),

                    // Line Items
                    Text(
                      isBengali ? 'আইটেম তালিকা' : 'Line Items',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF334155)),
                    ),
                    const SizedBox(height: 8),
                    ...lineItems.asMap().entries.map((entry) {
                      final item = entry.value;
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                '${entry.key + 1}. ${item.productName} (${item.quantity} ${item.unit})',
                                style: const TextStyle(fontSize: 12, color: Color(0xFF0F172A)),
                              ),
                            ),
                            Text(
                              MoneyFormatter.formatPoisha(item.lineTotalMinor, isBengali: isBengali),
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                            ),
                          ],
                        ),
                      );
                    }),

                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Divider(color: Color(0xFFCBD5E1)),
                    ),

                    // Totals
                    _buildTotalRow(isBengali ? 'সাবটোটাল:' : 'Subtotal:', subtotalMinor),
                    if (discountMinor > 0)
                      _buildTotalRow(isBengali ? 'ছাড়:' : 'Discount:', -discountMinor, isDiscount: true),
                    if (taxMinor > 0)
                      _buildTotalRow(isBengali ? 'ভ্যাট/ট্যাক্স:' : 'Tax:', taxMinor),
                    const SizedBox(height: 4),
                    _buildTotalRow(isBengali ? 'সর্বমোট:' : 'Total Amount:', totalMinor, isBold: true),
                    _buildTotalRow(isBengali ? 'পরিশোধিত:' : 'Paid:', paidMinor, isGreen: true),
                    _buildTotalRow(
                      isBengali ? 'বকেয়া পাওনা:' : 'Balance Due:',
                      outstandingMinor,
                      isBold: true,
                      isRed: outstandingMinor > 0,
                    ),

                    if (notes != null && notes!.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Text(
                          notes!,
                          style: const TextStyle(fontSize: 11, color: Color(0xFF475569)),
                        ),
                      ),
                    ],

                    const SizedBox(height: 32),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        _buildSignatureLine(isBengali ? 'গ্রাহকের স্বাক্ষর' : 'Customer'),
                        _buildSignatureLine(isBengali ? 'অনুমোদিত স্বাক্ষর' : 'Authorized'),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTotalRow(String label, int amountMinor, {bool isBold = false, bool isDiscount = false, bool isGreen = false, bool isRed = false}) {
    Color color = const Color(0xFF0F172A);
    if (isDiscount || isGreen) color = const Color(0xFF059669);
    if (isRed) color = const Color(0xFFDC2626);

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(fontSize: 12, fontWeight: isBold ? FontWeight.bold : FontWeight.w500, color: color)),
          Text(
            MoneyFormatter.formatPoisha(amountMinor.abs(), isBengali: isBengali),
            style: TextStyle(fontSize: 12, fontWeight: isBold ? FontWeight.bold : FontWeight.w600, color: color),
          ),
        ],
      ),
    );
  }

  Widget _buildSignatureLine(String label) {
    return Column(
      children: [
        Container(width: 100, height: 1, color: const Color(0xFFCBD5E1)),
        const SizedBox(height: 4),
        Text(label, style: const TextStyle(fontSize: 10, color: Color(0xFF64748B))),
      ],
    );
  }
}
