import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/contact_model.dart';
import '../controllers/khata_controller.dart';

class CreditPurchaseScreen extends StatefulWidget {
  final ContactModel? initialContact;

  const CreditPurchaseScreen({super.key, this.initialContact});

  @override
  State<CreditPurchaseScreen> createState() => _CreditPurchaseScreenState();
}

class _CreditPurchaseScreenState extends State<CreditPurchaseScreen> {
  final _formKey = GlobalKey<FormState>();
  final _amountController = TextEditingController();
  final _referenceController = TextEditingController();
  final _descriptionController = TextEditingController();

  ContactModel? _selectedContact;
  DateTime _selectedDate = DateTime.now();
  bool _isSubmitting = false;
  String? _errorMsg;

  @override
  void initState() {
    super.initState();
    _selectedContact = widget.initialContact;
  }

  @override
  void dispose() {
    _amountController.dispose();
    _referenceController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_selectedContact == null) {
      setState(() => _errorMsg = 'অনুগ্রহ করে সাপ্লায়ার নির্বাচন করুন');
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    int amountMinor;
    try {
      amountMinor = MoneyFormatter.parseToPoisha(_amountController.text);
      if (amountMinor <= 0) {
        setState(() => _errorMsg = 'টাকার পরিমাণ শূন্য হতে পারে না');
        return;
      }
    } catch (e) {
      setState(() => _errorMsg = 'সঠিক টাকার পরিমাণ লিখুন');
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMsg = null;
    });

    try {
      await KhataController().recordCreditPurchase(
        contactId: _selectedContact!.id,
        amountMinor: amountMinor,
        date: _selectedDate,
        reference: _referenceController.text.trim().isEmpty ? null : _referenceController.text.trim(),
        description: _descriptionController.text.trim().isEmpty ? null : _descriptionController.text.trim(),
      );

      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMsg = e.toString().replaceFirst('ApiException: ', '').replaceFirst('Exception: ', '');
          _isSubmitting = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: LocaleController(),
      builder: (context, _) {
        final loc = LocaleController().currentLanguageCode;
        final isBn = loc == 'bn';
        final suppliers = KhataController().contacts.where((c) => c.isSupplier && !c.isArchived).toList();

        return Scaffold(
          appBar: AppBar(
            title: Text(AppStrings.tr('khata_credit_purchase_btn', locale: loc)),
            backgroundColor: Colors.white,
            foregroundColor: const Color(0xFF0F172A),
            elevation: 0.5,
          ),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_errorMsg != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF2F2),
                        border: Border.all(color: const Color(0xFFFCA5A5)),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(_errorMsg!, style: const TextStyle(color: Color(0xFFDC2626), fontSize: 13)),
                    ),
                    const SizedBox(height: 16),
                  ],

                  // Supplier Selector
                  Text(
                    '${AppStrings.tr('khata_suppliers', locale: loc)} *',
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                  ),
                  const SizedBox(height: 6),
                  if (widget.initialContact != null)
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_selectedContact!.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 4),
                          Text(
                            '${AppStrings.tr('khata_outstanding_payable', locale: loc)}: ${MoneyFormatter.formatPoisha(_selectedContact!.payableDueMinor, isBengali: isBn)}',
                            style: const TextStyle(fontSize: 13, color: Color(0xFF2563EB), fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    )
                  else
                    DropdownButtonFormField<ContactModel>(
                      initialValue: _selectedContact,
                      items: suppliers.map((c) {
                        return DropdownMenuItem(
                          value: c,
                          child: Text('${c.name} (${MoneyFormatter.formatPoisha(c.payableDueMinor, isBengali: isBn)})'),
                        );
                      }).toList(),
                      onChanged: (v) => setState(() => _selectedContact = v),
                      decoration: InputDecoration(
                        hintText: 'সাপ্লায়ার নির্বাচন করুন',
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                      ),
                    ),
                  const SizedBox(height: 16),

                  // Amount
                  Text(
                    '${AppStrings.tr('khata_amount', locale: loc)} *',
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                  ),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _amountController,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                    decoration: InputDecoration(
                      prefixText: '৳ ',
                      prefixStyle: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Color(0xFF16C2FF)),
                      hintText: '০.০০',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                    validator: (v) {
                      if (v == null || v.trim().isEmpty) return 'টাকার পরিমাণ লিখুন';
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),

                  // Reference & Date Row
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(AppStrings.tr('khata_reference', locale: loc), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                            const SizedBox(height: 6),
                            TextFormField(
                              controller: _referenceController,
                              decoration: InputDecoration(
                                hintText: 'ক্রয় চালান / বিল নং',
                                filled: true,
                                fillColor: const Color(0xFFF8FAFC),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(AppStrings.tr('khata_date', locale: loc), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                            const SizedBox(height: 6),
                            InkWell(
                              onTap: () async {
                                final d = await showDatePicker(
                                  context: context,
                                  initialDate: _selectedDate,
                                  firstDate: DateTime(2020),
                                  lastDate: DateTime(2035),
                                );
                                if (d != null) setState(() => _selectedDate = d);
                              },
                              child: Container(
                                padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFF8FAFC),
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(color: const Color(0xFFE2E8F0)),
                                ),
                                child: Text(
                                  '${_selectedDate.day}/${_selectedDate.month}/${_selectedDate.year}',
                                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Description
                  Text(AppStrings.tr('khata_description', locale: loc), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _descriptionController,
                    maxLines: 2,
                    decoration: InputDecoration(
                      hintText: 'ক্রয়ের বিবরণ বা পণ্যের বিবরণ',
                      filled: true,
                      fillColor: const Color(0xFFF8FAFC),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                  ),
                  const SizedBox(height: 32),

                  // Submit Button
                  ElevatedButton(
                    onPressed: _isSubmitting ? null : _submit,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF2563EB), // Blue for Supplier credit purchase
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      elevation: 0,
                    ),
                    child: _isSubmitting
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Text(
                            AppStrings.tr('khata_credit_purchase_btn', locale: loc),
                            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                          ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
