import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/purchases_controller.dart';
import '../models/purchases_models.dart';

class RecordSupplierPaymentScreen extends StatefulWidget {
  final String businessId;
  final PurchaseInvoiceModel invoice;

  const RecordSupplierPaymentScreen({
    super.key,
    required this.businessId,
    required this.invoice,
  });

  @override
  State<RecordSupplierPaymentScreen> createState() => _RecordSupplierPaymentScreenState();
}

class _RecordSupplierPaymentScreenState extends State<RecordSupplierPaymentScreen> {
  final PurchasesController _controller = PurchasesController();
  final LocaleController _localeController = LocaleController();

  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _amountController;
  final TextEditingController _voucherController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();

  String _paymentMethod = 'CASH';
  final DateTime _paymentDate = DateTime.now();
  bool _isLoading = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _amountController = TextEditingController(
      text: (widget.invoice.outstandingMinor / 100).toStringAsFixed(2),
    );
  }

  @override
  void dispose() {
    _amountController.dispose();
    _voucherController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    final text = _amountController.text.trim();
    int amountMinor = 0;
    try {
      amountMinor = MoneyFormatter.parseToPoisha(text);
    } catch (_) {
      setState(() => _errorMessage = isBn ? 'সঠিক টাকার পরিমাণ দিন' : 'Enter valid amount');
      return;
    }

    if (amountMinor <= 0) {
      setState(() => _errorMessage = isBn ? 'টাকার পরিমাণ ০ এর বেশি হতে হবে' : 'Amount must be greater than zero');
      return;
    }

    if (amountMinor > widget.invoice.outstandingMinor) {
      setState(() => _errorMessage = isBn
          ? 'পরিশোধের পরিমাণ বকেয়া দেনা (${MoneyFormatter.formatPoisha(widget.invoice.outstandingMinor, isBengali: isBn)}) এর বেশি হতে পারে না'
          : 'Payout cannot exceed balance due');
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final updated = await _controller.recordPayment(
        widget.businessId,
        widget.invoice.publicId,
        amountMinor: amountMinor,
        paymentMethod: _paymentMethod,
        receiptNumber: _voucherController.text.trim().isNotEmpty ? _voucherController.text.trim() : null,
        description: _notesController.text.trim().isNotEmpty ? _notesController.text.trim() : null,
        paymentDate: _paymentDate.toIso8601String(),
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              isBn ? 'দেনা পরিশোধ সফলভাবে সংরক্ষিত হয়েছে' : 'Payout recorded successfully',
            ),
            backgroundColor: AppConstants.successColor,
          ),
        );
        Navigator.of(context).pop(updated);
      }
    } catch (e) {
      setState(() => _errorMessage = e.toString());
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(
          isBn ? 'সরবরাহকারী বিল পরিশোধ' : 'Record Supplier Payout',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.textPrimary,
        elevation: 0.5,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Bill Due Summary Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            '#${widget.invoice.invoiceNumber}',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          Text(
                            widget.invoice.supplierName ?? (isBn ? 'সরবরাহকারী' : 'Supplier'),
                            style: const TextStyle(color: Color(0xFF64748B), fontSize: 13),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                isBn ? 'মোট বিল' : 'Bill Total',
                                style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                              ),
                              Text(
                                MoneyFormatter.formatPoisha(widget.invoice.totalMinor, isBengali: isBn),
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                              ),
                            ],
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                isBn ? 'বকেয়া দেনা' : 'Balance Due',
                                style: const TextStyle(fontSize: 11, color: Color(0xFFDC2626), fontWeight: FontWeight.bold),
                              ),
                              Text(
                                MoneyFormatter.formatPoisha(widget.invoice.outstandingMinor, isBengali: isBn),
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Color(0xFFDC2626)),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 20),

                if (_errorMessage != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Text(
                      _errorMessage!,
                      style: const TextStyle(color: Color(0xFFDC2626), fontSize: 13),
                    ),
                  ),

                // Amount
                Text(
                  isBn ? 'পরিশোধের পরিমাণ (টাকা)*' : 'Payout Amount (BDT)*',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _amountController,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: InputDecoration(
                    prefixIcon: const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      child: Text('৳', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF059669))),
                    ),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  validator: (val) {
                    if (val == null || val.trim().isEmpty) {
                      return isBn ? 'টাকার পরিমাণ দিন' : 'Enter amount';
                    }
                    return null;
                  },
                ),

                const SizedBox(height: 16),

                // Payment Method
                Text(
                  isBn ? 'পরিশোধ মাধ্যম*' : 'Payment Method*',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() => _paymentMethod = 'CASH'),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _paymentMethod == 'CASH' ? const Color(0xFF059669).withValues(alpha: 0.1) : Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: _paymentMethod == 'CASH' ? const Color(0xFF059669) : Colors.grey.shade300),
                          ),
                          child: Center(
                            child: Text(
                              isBn ? '💵 নগদ ক্যাশ' : '💵 Cash',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: _paymentMethod == 'CASH' ? const Color(0xFF059669) : Colors.grey.shade700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() => _paymentMethod = 'BANK'),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _paymentMethod == 'BANK' ? const Color(0xFF059669).withValues(alpha: 0.1) : Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: _paymentMethod == 'BANK' ? const Color(0xFF059669) : Colors.grey.shade300),
                          ),
                          child: Center(
                            child: Text(
                              isBn ? '🏦 ব্যাংক / চেক' : '🏦 Bank / Cheque',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: _paymentMethod == 'BANK' ? const Color(0xFF059669) : Colors.grey.shade700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Voucher Ref
                Text(
                  isBn ? 'ভাউচার / চেক নম্বর (ঐচ্ছিক)' : 'Voucher / Ref No (Optional)',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _voucherController,
                  decoration: InputDecoration(
                    hintText: 'VR-2026-001',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),

                const SizedBox(height: 16),

                // Notes
                Text(
                  isBn ? 'বিবরণ / নোট (ঐচ্ছিক)' : 'Notes / Remarks (Optional)',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _notesController,
                  decoration: InputDecoration(
                    hintText: isBn ? 'সরবরাহকারী বিল পরিশোধ' : 'Supplier due settlement',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),

                const SizedBox(height: 28),

                // Submit Button
                ElevatedButton(
                  onPressed: _isLoading ? null : _submit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    elevation: 0,
                  ),
                  child: _isLoading
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : Text(
                          isBn ? 'পরিশোধ নিশ্চিত করুন' : 'Confirm Payout',
                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                        ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
