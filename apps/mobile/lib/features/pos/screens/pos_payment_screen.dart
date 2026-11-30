import 'dart:math';
import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/offline/financial_guard.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/pos_controller.dart';
import 'pos_checkout_success_screen.dart';

class PosPaymentScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosPaymentScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosPaymentScreen> createState() => _PosPaymentScreenState();
}

class _PosPaymentScreenState extends State<PosPaymentScreen> {
  final PosController _controller = PosController();
  final TextEditingController _tenderedController = TextEditingController();
  final TextEditingController _partialCashController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();

  String _selectedMethod = 'CASH'; // 'CASH', 'CREDIT', 'PARTIAL', 'BANK'
  bool _isSubmitting = false;
  String? _errorMessage;

  // Stable idempotency key per screen lifecycle
  late final String _idempotencyKey;

  @override
  void initState() {
    super.initState();
    _idempotencyKey = 'mpos-${DateTime.now().millisecondsSinceEpoch}-${Random().nextInt(99999)}';
    final grandTotal = _controller.cartGrandTotalMinor;
    _tenderedController.text = '${grandTotal ~/ 100}';
  }

  @override
  void dispose() {
    _tenderedController.dispose();
    _partialCashController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  void _handleConfirm() async {
    setState(() {
      _errorMessage = null;
    });

    if (!FinancialGuard.canMutate(context: context)) {
      setState(() {
        _errorMessage = LocaleController().currentLanguageCode == 'bn'
            ? 'এই আর্থিক লেনদেন সম্পন্ন করতে ইন্টারনেট সংযোগ প্রয়োজন।'
            : 'Internet connection required to complete this financial transaction.';
      });
      return;
    }

    final grandTotal = _controller.cartGrandTotalMinor;
    final selectedCustomer = _controller.selectedCustomer;

    int? amountTenderedMinor;

    if (_selectedMethod == 'CASH') {
      final tendered = (double.tryParse(_tenderedController.text) ?? 0) * 100;
      if (tendered < grandTotal) {
        setState(() {
          _errorMessage = LocaleController().currentLanguageCode == 'bn'
              ? 'নগদ প্রাপ্তি সর্বমোট টাকার চেয়ে কম হতে পারে না।'
              : 'Tendered cash cannot be less than grand total.';
        });
        return;
      }
      amountTenderedMinor = tendered.toInt();
    } else if (_selectedMethod == 'CREDIT') {
      if (selectedCustomer == null) {
        setState(() {
          _errorMessage = LocaleController().currentLanguageCode == 'bn'
              ? 'বাকি বিক্রির জন্য রেজিস্টার্ড গ্রাহক আবশ্যক!'
              : 'Registered customer is required for credit sales!';
        });
        return;
      }
    } else if (_selectedMethod == 'PARTIAL') {
      if (selectedCustomer == null) {
        setState(() {
          _errorMessage = LocaleController().currentLanguageCode == 'bn'
              ? 'আংশিক বিক্রির জন্য রেজিস্টার্ড গ্রাহক আবশ্যক!'
              : 'Registered customer is required for partial sales!';
        });
        return;
      }

      final cashGiven = (double.tryParse(_partialCashController.text) ?? 0) * 100;
      if (cashGiven <= 0 || cashGiven >= grandTotal) {
        setState(() {
          _errorMessage = LocaleController().currentLanguageCode == 'bn'
              ? 'নগদ জমার পরিমাণ সঠিক নয় (শূন্যের বেশি ও মোট বিলের চেয়ে কম হতে হবে)।'
              : 'Invalid cash deposit amount for partial sale.';
        });
        return;
      }
      amountTenderedMinor = cashGiven.toInt();
    } else if (_selectedMethod == 'BANK') {
      amountTenderedMinor = grandTotal;
    }

    setState(() {
      _isSubmitting = true;
    });

    try {
      final checkoutResult = await _controller.checkout(
        widget.businessId,
        checkoutType: _selectedMethod,
        amountTenderedMinor: amountTenderedMinor,
        notes: _notesController.text.trim().isNotEmpty ? _notesController.text.trim() : null,
        idempotencyKey: _idempotencyKey,
      );

      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => PosCheckoutSuccessScreen(
              businessId: widget.businessId,
              businessName: widget.businessName,
              checkout: checkoutResult,
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = e.toString().replaceAll('Exception:', '').trim();
          _isSubmitting = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final grandTotal = _controller.cartGrandTotalMinor;
    final selectedCust = _controller.selectedCustomer;

    final tenderedVal = ((double.tryParse(_tenderedController.text) ?? 0) * 100).toInt();
    final changeDue = max(0, tenderedVal - grandTotal);

    final partialCashVal = ((double.tryParse(_partialCashController.text) ?? 0) * 100).toInt();
    final partialRemaining = max(0, grandTotal - partialCashVal);

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(isBn ? 'পেমেন্ট ও চেকআউট' : 'Payment & Checkout'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Bill Amount Pill
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFF0F9FF),
                border: Border.all(color: const Color(0xFFBAE6FD)),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        isBn ? 'সর্বমোট প্রদেয় বিল:' : 'Total Payable:',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0369A1)),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        selectedCust != null
                            ? (selectedCust['displayName'] ?? 'Customer')
                            : (isBn ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in'),
                        style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                      ),
                    ],
                  ),
                  Text(
                    MoneyFormatter.formatPoisha(grandTotal, isBengali: isBn),
                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 20, color: Color(0xFF0284C7)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Payment Methods Grid
            Text(
              isBn ? 'পরিশোধের মাধ্যম:' : 'Payment Method:',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                _buildMethodChip('CASH', isBn ? 'নগদ (Cash)' : 'Cash', Icons.money),
                const SizedBox(width: 8),
                _buildMethodChip('CREDIT', isBn ? 'বাকি (Credit)' : 'Credit', Icons.menu_book),
                const SizedBox(width: 8),
                _buildMethodChip('PARTIAL', isBn ? 'আংশিক (Partial)' : 'Partial', Icons.pie_chart_outline),
                const SizedBox(width: 8),
                _buildMethodChip('BANK', isBn ? 'ব্যাংক (Bank)' : 'Bank', Icons.account_balance),
              ],
            ),
            const SizedBox(height: 16),

            // Cash Mode Controls
            if (_selectedMethod == 'CASH') ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppConstants.borderGray),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isBn ? 'গ্রাহক থেকে নগদ প্রাপ্তি (৳):' : 'Cash Received (৳):',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _tenderedController,
                      keyboardType: TextInputType.number,
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
                      decoration: InputDecoration(
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      ),
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 10),

                    // Quick Cash Chips
                    Wrap(
                      spacing: 6,
                      children: [
                        ActionChip(
                          label: Text(isBn ? 'হুবহু টাকা' : 'Exact', style: const TextStyle(fontSize: 11)),
                          onPressed: () {
                            _tenderedController.text = '${grandTotal ~/ 100}';
                            setState(() {});
                          },
                        ),
                        ActionChip(
                          label: const Text('+৳১০০', style: TextStyle(fontSize: 11)),
                          onPressed: () {
                            final cur = double.tryParse(_tenderedController.text) ?? 0;
                            _tenderedController.text = '${(cur + 100).toInt()}';
                            setState(() {});
                          },
                        ),
                        ActionChip(
                          label: const Text('+৳৫০০', style: TextStyle(fontSize: 11)),
                          onPressed: () {
                            final cur = double.tryParse(_tenderedController.text) ?? 0;
                            _tenderedController.text = '${(cur + 500).toInt()}';
                            setState(() {});
                          },
                        ),
                      ],
                    ),
                    const Divider(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          isBn ? 'ফেরত দিন (Change Due):' : 'Change Due:',
                          style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.green),
                        ),
                        Text(
                          MoneyFormatter.formatPoisha(changeDue, isBengali: isBn),
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: Colors.green),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],

            // Credit Mode Notice
            if (_selectedMethod == 'CREDIT') ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFFCD34D)),
                ),
                child: Text(
                  selectedCust != null
                      ? (isBn
                          ? 'গ্রাহক "${selectedCust['displayName']}" এর খাতা লেজারে মোট ${MoneyFormatter.formatPoisha(grandTotal, isBengali: isBn)} বকেয়া পাওনা রেকর্ড হবে।'
                          : 'Full ${MoneyFormatter.formatPoisha(grandTotal, isBengali: isBn)} will be added to ${selectedCust['displayName']}\'s receivable.')
                      : (isBn
                          ? '⚠️ সতর্কতা: বাকি বিক্রির জন্য গ্রাহক আবশ্যক!'
                          : '⚠️ Registered customer is required for credit sales!'),
                  style: const TextStyle(fontSize: 12, color: Color(0xFF78350F), fontWeight: FontWeight.w600),
                ),
              ),
            ],

            // Partial Mode Controls
            if (_selectedMethod == 'PARTIAL') ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppConstants.borderGray),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isBn ? 'নগদ জমা নেওয়া হলো (৳):' : 'Cash Received (৳):',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _partialCashController,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        hintText: '0',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                      ),
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          isBn ? 'বাকি রইল (Khata Due):' : 'Remaining Due:',
                          style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFFD97706)),
                        ),
                        Text(
                          MoneyFormatter.formatPoisha(partialRemaining, isBengali: isBn),
                          style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: Color(0xFFD97706)),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],

            // Bank Mode Notice
            if (_selectedMethod == 'BANK') ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0F9FF),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFBAE6FD)),
                ),
                child: Text(
                  isBn
                      ? '🏛️ অভ্যন্তরীণ ব্যাংক লেজার এন্ট্রি (হিসাব ১০১০)। রিয়েল কোনো অনলাইন কার্ড চার্জ নয়।'
                      : 'Internal bank ledger journal entry (Account 1010). No real card transaction.',
                  style: const TextStyle(fontSize: 12, color: Color(0xFF0369A1)),
                ),
              ),
            ],

            const SizedBox(height: 16),

            // Notes Field
            TextField(
              controller: _notesController,
              decoration: InputDecoration(
                labelText: isBn ? 'মন্তব্য (ঐচ্ছিক)' : 'Note (Optional)',
                filled: true,
                fillColor: Colors.white,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              ),
            ),

            if (_errorMessage != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.red.shade50,
                  border: Border.all(color: Colors.red.shade200),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  _errorMessage!,
                  style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold, fontSize: 12),
                ),
              ),
            ],

            const SizedBox(height: 24),

            // Confirm Button
            ElevatedButton(
              onPressed: _isSubmitting ? null : _handleConfirm,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppConstants.primaryColor,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: _isSubmitting
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                    )
                  : Text(
                      isBn ? 'বিক্রয় নিশ্চিত করুন' : 'Confirm Sale',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.white),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMethodChip(String method, String label, IconData icon) {
    final isSelected = _selectedMethod == method;
    return Expanded(
      child: InkWell(
        onTap: () {
          setState(() {
            _selectedMethod = method;
            _errorMessage = null;
          });
        },
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
          decoration: BoxDecoration(
            color: isSelected ? AppConstants.primaryColor.withValues(alpha: 0.12) : Colors.white,
            border: Border.all(
              color: isSelected ? AppConstants.primaryColor : AppConstants.borderGray,
            ),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Column(
            children: [
              Icon(icon, size: 20, color: isSelected ? AppConstants.primaryColor : Colors.grey.shade600),
              const SizedBox(height: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: isSelected ? AppConstants.primaryColor : AppConstants.textPrimary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
