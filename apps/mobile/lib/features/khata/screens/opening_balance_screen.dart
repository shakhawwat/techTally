import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/contact_model.dart';
import '../controllers/khata_controller.dart';

class OpeningBalanceScreen extends StatefulWidget {
  final ContactModel? initialContact;

  const OpeningBalanceScreen({super.key, this.initialContact});

  @override
  State<OpeningBalanceScreen> createState() => _OpeningBalanceScreenState();
}

class _OpeningBalanceScreenState extends State<OpeningBalanceScreen> {
  final _formKey = GlobalKey<FormState>();
  final _amountController = TextEditingController();
  final _notesController = TextEditingController();

  ContactModel? _selectedContact;
  DateTime _selectedDate = DateTime.now();
  String _balanceType = 'RECEIVABLE'; // 'RECEIVABLE' (পাবো) or 'PAYABLE' (দেবো)
  bool _isSubmitting = false;
  String? _errorMsg;

  @override
  void initState() {
    super.initState();
    _selectedContact = widget.initialContact;
    if (_selectedContact != null) {
      if (_selectedContact!.contactType == 'SUPPLIER') {
        _balanceType = 'PAYABLE';
      } else {
        _balanceType = 'RECEIVABLE';
      }
    }
  }

  @override
  void dispose() {
    _amountController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_selectedContact == null) {
      setState(() => _errorMsg = 'অনুগ্রহ করে কাস্টমার বা সাপ্লায়ার নির্বাচন করুন');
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
      await KhataController().recordOpeningBalance(
        contactId: _selectedContact!.id,
        balanceType: _balanceType,
        amountMinor: amountMinor,
        date: _selectedDate,
        notes: _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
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
        final contacts = KhataController().contacts.where((c) => !c.isArchived).toList();

        return Scaffold(
          appBar: AppBar(
            title: Text(AppStrings.tr('khata_opening_balance_btn', locale: loc)),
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

                  // Contact Selector
                  Text(
                    '${AppStrings.tr('khata_contact_name', locale: loc)} *',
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
                      child: Text(_selectedContact!.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    )
                  else
                    DropdownButtonFormField<ContactModel>(
                      initialValue: _selectedContact,
                      items: contacts.map((c) {
                        return DropdownMenuItem(
                          value: c,
                          child: Text('${c.name} (${c.contactType})'),
                        );
                      }).toList(),
                      onChanged: (v) {
                        setState(() {
                          _selectedContact = v;
                          if (v != null && v.contactType == 'SUPPLIER') {
                            _balanceType = 'PAYABLE';
                          } else {
                            _balanceType = 'RECEIVABLE';
                          }
                        });
                      },
                      decoration: InputDecoration(
                        hintText: 'কাস্টমার বা সাপ্লায়ার নির্বাচন করুন',
                        filled: true,
                        fillColor: const Color(0xFFF8FAFC),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                      ),
                    ),
                  const SizedBox(height: 16),

                  // Balance Type (Receivable or Payable)
                  Text(AppStrings.tr('khata_balance_type', locale: loc), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      _buildTypeOption('RECEIVABLE', AppStrings.tr('khata_balance_type_receivable', locale: loc), const Color(0xFFEA580C)),
                      const SizedBox(width: 8),
                      _buildTypeOption('PAYABLE', AppStrings.tr('khata_balance_type_payable', locale: loc), const Color(0xFF2563EB)),
                    ],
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

                  // Date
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
                  const SizedBox(height: 16),

                  // Notes
                  Text(AppStrings.tr('khata_description', locale: loc), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
                  const SizedBox(height: 6),
                  TextFormField(
                    controller: _notesController,
                    maxLines: 2,
                    decoration: InputDecoration(
                      hintText: 'পূর্ববর্তী খাতা বা বহির প্রারম্ভিক বাকি',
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
                      backgroundColor: const Color(0xFF0284C7),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      elevation: 0,
                    ),
                    child: _isSubmitting
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Text(
                            AppStrings.tr('khata_opening_balance_btn', locale: loc),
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

  Widget _buildTypeOption(String type, String label, Color accentColor) {
    final isSelected = _balanceType == type;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _balanceType = type),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
          decoration: BoxDecoration(
            color: isSelected ? accentColor.withValues(alpha: 0.12) : const Color(0xFFF8FAFC),
            border: Border.all(
              color: isSelected ? accentColor : const Color(0xFFE2E8F0),
              width: isSelected ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(8),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12,
              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
              color: isSelected ? accentColor : const Color(0xFF475569),
            ),
          ),
        ),
      ),
    );
  }
}
