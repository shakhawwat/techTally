import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/khata_controller.dart';
import '../models/contact_model.dart';
import 'contact_list_screen.dart';
import 'add_edit_contact_screen.dart';
import 'credit_sale_screen.dart';
import 'customer_payment_screen.dart';
import 'credit_purchase_screen.dart';
import 'supplier_payment_screen.dart';
import 'contact_details_screen.dart';
import '../widgets/business_tools_grid.dart';

class KhataOverviewScreen extends StatefulWidget {
  final VoidCallback? onSwitchBusiness;
  final VoidCallback? onOpenCashbox;
  final VoidCallback? onOpenInventory;

  const KhataOverviewScreen({
    super.key,
    this.onSwitchBusiness,
    this.onOpenCashbox,
    this.onOpenInventory,
  });

  @override
  State<KhataOverviewScreen> createState() => _KhataOverviewScreenState();
}

class _KhataOverviewScreenState extends State<KhataOverviewScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      KhataController().fetchSummary();
      KhataController().fetchContacts();
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([KhataController(), LocaleController()]),
      builder: (context, _) {
        final controller = KhataController();
        final loc = LocaleController().currentLanguageCode;
        final isBn = loc == 'bn';
        final summary = controller.summary;
        final contacts = controller.filteredContacts;

        return RefreshIndicator(
          onRefresh: () => controller.refreshAll(),
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // 8 Business Shortcuts Grid (Screen A)
                BusinessToolsGrid(
                  onSwitchBusiness: widget.onSwitchBusiness,
                  onOpenCashbox: widget.onOpenCashbox,
                  onOpenInventory: widget.onOpenInventory,
                ),
                const SizedBox(height: 16),

                // Top Financial Metrics Card (মোট পাবো & মোট দেবো)
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 10, offset: const Offset(0, 4)),
                    ],
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          _buildMetricItem(
                            label: AppStrings.tr('khata_total_receivable', locale: loc),
                            amountMinor: summary?.totalReceivableMinor ?? 0,
                            isBn: isBn,
                            count: summary?.customerCount,
                            countLabel: AppStrings.tr('khata_customers', locale: loc),
                            accentColor: const Color(0xFFFB923C), // Warm orange
                          ),
                          Container(width: 1, height: 45, color: Colors.white24),
                          _buildMetricItem(
                            label: AppStrings.tr('khata_total_payable', locale: loc),
                            amountMinor: summary?.totalPayableMinor ?? 0,
                            isBn: isBn,
                            count: summary?.supplierCount,
                            countLabel: AppStrings.tr('khata_suppliers', locale: loc),
                            accentColor: const Color(0xFF38BDF8), // Techy cyan
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      const Divider(color: Colors.white12, height: 1),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            AppStrings.tr('khata_net_balance', locale: loc),
                            style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w500),
                          ),
                          Text(
                            MoneyFormatter.formatPoisha(summary?.netBalanceMinor ?? 0, isBengali: isBn),
                            style: TextStyle(
                              color: (summary?.netBalanceMinor ?? 0) >= 0 ? const Color(0xFF4ADE80) : const Color(0xFFF87171),
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // Quick Action Bar (4 Primary Khata Operations)
                Row(
                  children: [
                    _buildActionButton(
                      label: AppStrings.tr('khata_credit_sale_btn', locale: loc),
                      icon: Icons.add_shopping_cart,
                      color: const Color(0xFFEA580C),
                      onTap: () async {
                        final res = await Navigator.of(context).push<bool>(
                          MaterialPageRoute(builder: (_) => const CreditSaleScreen()),
                        );
                        if (res == true) controller.refreshAll();
                      },
                    ),
                    const SizedBox(width: 8),
                    _buildActionButton(
                      label: AppStrings.tr('khata_customer_payment_btn', locale: loc),
                      icon: Icons.payments,
                      color: const Color(0xFF059669),
                      onTap: () async {
                        final res = await Navigator.of(context).push<bool>(
                          MaterialPageRoute(builder: (_) => const CustomerPaymentScreen()),
                        );
                        if (res == true) controller.refreshAll();
                      },
                    ),
                    const SizedBox(width: 8),
                    _buildActionButton(
                      label: AppStrings.tr('khata_credit_purchase_btn', locale: loc),
                      icon: Icons.shopping_bag_outlined,
                      color: const Color(0xFF2563EB),
                      onTap: () async {
                        final res = await Navigator.of(context).push<bool>(
                          MaterialPageRoute(builder: (_) => const CreditPurchaseScreen()),
                        );
                        if (res == true) controller.refreshAll();
                      },
                    ),
                    const SizedBox(width: 8),
                    _buildActionButton(
                      label: AppStrings.tr('khata_supplier_payment_btn', locale: loc),
                      icon: Icons.send_rounded,
                      color: const Color(0xFF4F46E5),
                      onTap: () async {
                        final res = await Navigator.of(context).push<bool>(
                          MaterialPageRoute(builder: (_) => const SupplierPaymentScreen()),
                        );
                        if (res == true) controller.refreshAll();
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                // Directory Header & Add Contact Button
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${AppStrings.tr('khata_customers', locale: loc)} ও ${AppStrings.tr('khata_suppliers', locale: loc)}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                    ),
                    InkWell(
                      onTap: () async {
                        final res = await Navigator.of(context).push<bool>(
                          MaterialPageRoute(builder: (_) => const AddEditContactScreen()),
                        );
                        if (res == true) controller.refreshAll();
                      },
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        child: Text(
                          '+ ${AppStrings.tr('khata_add_contact_btn', locale: loc)}',
                          style: const TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.w700, fontSize: 13),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                // Search & Filter Tabs
                Row(
                  children: [
                    Expanded(
                      child: SizedBox(
                        height: 38,
                        child: TextField(
                          onChanged: controller.setSearchQuery,
                          decoration: InputDecoration(
                            hintText: AppStrings.tr('khata_search_placeholder', locale: loc),
                            prefixIcon: const Icon(Icons.search, size: 18, color: Color(0xFF64748B)),
                            filled: true,
                            fillColor: const Color(0xFFF8FAFC),
                            contentPadding: EdgeInsets.zero,
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    _buildFilterChip(controller, 'ALL', AppStrings.tr('khata_all_contacts', locale: loc)),
                    const SizedBox(width: 4),
                    _buildFilterChip(controller, 'CUSTOMER', AppStrings.tr('khata_customers', locale: loc)),
                    const SizedBox(width: 4),
                    _buildFilterChip(controller, 'SUPPLIER', AppStrings.tr('khata_suppliers', locale: loc)),
                  ],
                ),
                const SizedBox(height: 12),

                // Contacts List
                if (controller.isLoadingContacts)
                  const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
                else if (contacts.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(32),
                    alignment: Alignment.center,
                    child: Column(
                      children: [
                        const Icon(Icons.contact_phone_outlined, size: 40, color: Color(0xFFCBD5E1)),
                        const SizedBox(height: 8),
                        Text(AppStrings.tr('khata_empty_contacts', locale: loc), style: const TextStyle(color: Color(0xFF64748B), fontSize: 13)),
                      ],
                    ),
                  )
                else
                  ListView.separated(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: contacts.length > 8 ? 8 : contacts.length,
                    separatorBuilder: (_, __) => const Divider(height: 1, color: Color(0xFFF1F5F9)),
                    itemBuilder: (context, index) {
                      final c = contacts[index];
                      return _buildContactRow(context, c, isBn, loc);
                    },
                  ),

                if (contacts.length > 8) ...[
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const ContactListScreen()),
                      );
                    },
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: Color(0xFF16C2FF)),
                      foregroundColor: const Color(0xFF0284C7),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    ),
                    child: Text('সকল ${contacts.length} কন্টাক্ট দেখুন', style: const TextStyle(fontWeight: FontWeight.w700)),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildMetricItem({
    required String label,
    required int amountMinor,
    required bool isBn,
    required Color accentColor,
    int? count,
    String? countLabel,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(label, style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w500)),
            if (count != null) ...[
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: Colors.white12,
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  isBn ? '$count $countLabel' : '$count $countLabel',
                  style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 4),
        Text(
          MoneyFormatter.formatPoisha(amountMinor, isBengali: isBn),
          style: TextStyle(color: accentColor, fontSize: 19, fontWeight: FontWeight.w800),
        ),
      ],
    );
  }

  Widget _buildActionButton({
    required String label,
    required IconData icon,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: color.withValues(alpha: 0.2)),
          ),
          child: Column(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: color,
                child: Icon(icon, size: 16, color: Colors.white),
              ),
              const SizedBox(height: 6),
              Text(
                label,
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: color),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFilterChip(KhataController controller, String key, String label) {
    final isSelected = controller.selectedFilter == key;
    return GestureDetector(
      onTap: () => controller.setFilter(key),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFF0F172A) : const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
            color: isSelected ? Colors.white : const Color(0xFF475569),
          ),
        ),
      ),
    );
  }

  Widget _buildContactRow(BuildContext context, ContactModel c, bool isBn, String loc) {
    return InkWell(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => ContactDetailsScreen(initialContact: c)),
        );
      },
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
        child: Row(
          children: [
            CircleAvatar(
              radius: 18,
              backgroundColor: const Color(0xFF16C2FF).withValues(alpha: 0.12),
              child: Text(
                c.name.isNotEmpty ? c.name.substring(0, 1).toUpperCase() : '?',
                style: const TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.w700, fontSize: 13),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(c.name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF0F172A))),
                  const SizedBox(height: 2),
                  Text(c.phone ?? c.contactType, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                ],
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (c.isCustomer && c.receivableDueMinor > 0)
                  Text(
                    MoneyFormatter.formatPoisha(c.receivableDueMinor, isBengali: isBn),
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFFEA580C)),
                  ),
                if (c.isSupplier && c.payableDueMinor > 0)
                  Text(
                    MoneyFormatter.formatPoisha(c.payableDueMinor, isBengali: isBn),
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF2563EB)),
                  ),
                if (c.receivableDueMinor == 0 && c.payableDueMinor == 0)
                  const Text('৳ ০.০০', style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8))),
              ],
            ),
            const SizedBox(width: 2),
            const Icon(Icons.chevron_right, size: 16, color: Color(0xFF94A3B8)),
          ],
        ),
      ),
    );
  }
}
