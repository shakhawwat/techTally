import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/contact_model.dart';
import '../controllers/khata_controller.dart';
import 'credit_sale_screen.dart';
import 'customer_payment_screen.dart';
import 'credit_purchase_screen.dart';
import 'supplier_payment_screen.dart';
import 'opening_balance_screen.dart';
import 'khata_statement_screen.dart';
import 'add_edit_contact_screen.dart';

class ContactDetailsScreen extends StatefulWidget {
  final ContactModel initialContact;

  const ContactDetailsScreen({super.key, required this.initialContact});

  @override
  State<ContactDetailsScreen> createState() => _ContactDetailsScreenState();
}

class _ContactDetailsScreenState extends State<ContactDetailsScreen> {
  late ContactModel _contact;

  @override
  void initState() {
    super.initState();
    _contact = widget.initialContact;
    _refreshContact();
  }

  Future<void> _refreshContact() async {
    await KhataController().fetchContacts(silent: true);
    final updated = KhataController().contacts.firstWhere(
      (c) => c.id == _contact.id,
      orElse: () => _contact,
    );
    if (mounted) {
      setState(() {
        _contact = updated;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: LocaleController(),
      builder: (context, _) {
        final loc = LocaleController().currentLanguageCode;
        final isBn = loc == 'bn';

        return Scaffold(
          appBar: AppBar(
            title: Text(_contact.name),
            backgroundColor: Colors.white,
            foregroundColor: const Color(0xFF0F172A),
            elevation: 0.5,
            actions: [
              IconButton(
                icon: const Icon(Icons.edit_outlined),
                onPressed: () async {
                  final res = await Navigator.of(context).push<bool>(
                    MaterialPageRoute(builder: (_) => AddEditContactScreen(contact: _contact)),
                  );
                  if (res == true) _refreshContact();
                },
              ),
              IconButton(
                icon: const Icon(Icons.refresh),
                onPressed: _refreshContact,
              ),
            ],
          ),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Contact Header Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              _contact.name,
                              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFF16C2FF).withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              _contact.contactType,
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF0284C7)),
                            ),
                          ),
                        ],
                      ),
                      if (_contact.phone != null && _contact.phone!.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            const Icon(Icons.phone, size: 14, color: Color(0xFF64748B)),
                            const SizedBox(width: 6),
                            Text(_contact.phone!, style: const TextStyle(fontSize: 13, color: Color(0xFF475569))),
                          ],
                        ),
                      ],
                      if (_contact.address != null && _contact.address!.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            const Icon(Icons.location_on_outlined, size: 14, color: Color(0xFF64748B)),
                            const SizedBox(width: 6),
                            Expanded(child: Text(_contact.address!, style: const TextStyle(fontSize: 13, color: Color(0xFF64748B)))),
                          ],
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // Outstanding Dues - NON-NETTING ISOLATION:
                // If BOTH, show both cards cleanly separated.
                if (_contact.isCustomer) ...[
                  _buildDueCard(
                    title: AppStrings.tr('khata_receivable_due', locale: loc),
                    subtitle: 'কাস্টমার আপনাকে দেবে',
                    minor: _contact.receivableDueMinor,
                    color: const Color(0xFFEA580C),
                    isBn: isBn,
                  ),
                  const SizedBox(height: 12),
                ],

                if (_contact.isSupplier) ...[
                  _buildDueCard(
                    title: AppStrings.tr('khata_payable_due', locale: loc),
                    subtitle: 'আপনি সাপ্লায়ারকে দেবেন',
                    minor: _contact.payableDueMinor,
                    color: const Color(0xFF2563EB),
                    isBn: isBn,
                  ),
                  const SizedBox(height: 12),
                ],

                const SizedBox(height: 8),

                // Quick Action Buttons
                const Text(
                  'দ্রুত লেনদেন এন্ট্রি',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 10),

                // Buttons relevant to contact type
                if (_contact.isCustomer) ...[
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () async {
                            final res = await Navigator.of(context).push<bool>(
                              MaterialPageRoute(builder: (_) => CreditSaleScreen(initialContact: _contact)),
                            );
                            if (res == true) _refreshContact();
                          },
                          icon: const Icon(Icons.add_shopping_cart, size: 16),
                          label: Text(AppStrings.tr('khata_credit_sale_btn', locale: loc)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFEA580C),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () async {
                            final res = await Navigator.of(context).push<bool>(
                              MaterialPageRoute(builder: (_) => CustomerPaymentScreen(initialContact: _contact)),
                            );
                            if (res == true) _refreshContact();
                          },
                          icon: const Icon(Icons.payments, size: 16),
                          label: Text(AppStrings.tr('khata_customer_payment_btn', locale: loc)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF059669),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],

                if (_contact.isSupplier) ...[
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () async {
                            final res = await Navigator.of(context).push<bool>(
                              MaterialPageRoute(builder: (_) => CreditPurchaseScreen(initialContact: _contact)),
                            );
                            if (res == true) _refreshContact();
                          },
                          icon: const Icon(Icons.shopping_bag_outlined, size: 16),
                          label: Text(AppStrings.tr('khata_credit_purchase_btn', locale: loc)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF2563EB),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () async {
                            final res = await Navigator.of(context).push<bool>(
                              MaterialPageRoute(builder: (_) => SupplierPaymentScreen(initialContact: _contact)),
                            );
                            if (res == true) _refreshContact();
                          },
                          icon: const Icon(Icons.send_rounded, size: 16),
                          label: Text(AppStrings.tr('khata_supplier_payment_btn', locale: loc)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4F46E5),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],

                // Opening Balance & Statement full view
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final res = await Navigator.of(context).push<bool>(
                            MaterialPageRoute(builder: (_) => OpeningBalanceScreen(initialContact: _contact)),
                          );
                          if (res == true) _refreshContact();
                        },
                        icon: const Icon(Icons.bookmark_add_outlined, size: 16),
                        label: Text(AppStrings.tr('khata_opening_balance_btn', locale: loc)),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(builder: (_) => KhataStatementScreen(contact: _contact)),
                          );
                        },
                        icon: const Icon(Icons.receipt_long, size: 16),
                        label: Text(AppStrings.tr('khata_statement_btn', locale: loc)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0F172A),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildDueCard({
    required String title,
    required String subtitle,
    required int minor,
    required Color color,
    required bool isBn,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: color)),
              const SizedBox(height: 2),
              Text(subtitle, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
            ],
          ),
          Text(
            MoneyFormatter.formatPoisha(minor, isBengali: isBn),
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color),
          ),
        ],
      ),
    );
  }
}
