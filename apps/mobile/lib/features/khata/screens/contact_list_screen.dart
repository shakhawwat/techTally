import 'package:flutter/material.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../models/contact_model.dart';
import '../controllers/khata_controller.dart';
import 'contact_details_screen.dart';
import 'add_edit_contact_screen.dart';

class ContactListScreen extends StatelessWidget {
  const ContactListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: Listenable.merge([KhataController(), LocaleController()]),
      builder: (context, _) {
        final controller = KhataController();
        final loc = LocaleController().currentLanguageCode;
        final isBn = loc == 'bn';
        final contacts = controller.filteredContacts;

        return Scaffold(
          appBar: AppBar(
            title: Text('${AppStrings.tr('khata_customers', locale: loc)} ও ${AppStrings.tr('khata_suppliers', locale: loc)}'),
            backgroundColor: Colors.white,
            foregroundColor: const Color(0xFF0F172A),
            elevation: 0.5,
            actions: [
              IconButton(
                icon: const Icon(Icons.person_add_alt_1),
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AddEditContactScreen()),
                  );
                },
              ),
            ],
          ),
          body: Column(
            children: [
              // Search Bar
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: TextField(
                  onChanged: controller.setSearchQuery,
                  decoration: InputDecoration(
                    hintText: AppStrings.tr('khata_search_placeholder', locale: loc),
                    prefixIcon: const Icon(Icons.search, size: 20, color: Color(0xFF64748B)),
                    filled: true,
                    fillColor: const Color(0xFFF8FAFC),
                    contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 16),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: const BorderSide(color: Color(0xFFE2E8F0))),
                  ),
                ),
              ),

              // Filter Tabs (All, Customers, Suppliers)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: Row(
                  children: [
                    _buildTab(controller, 'ALL', AppStrings.tr('khata_all_contacts', locale: loc)),
                    const SizedBox(width: 8),
                    _buildTab(controller, 'CUSTOMER', AppStrings.tr('khata_customers', locale: loc)),
                    const SizedBox(width: 8),
                    _buildTab(controller, 'SUPPLIER', AppStrings.tr('khata_suppliers', locale: loc)),
                  ],
                ),
              ),
              const SizedBox(height: 8),

              // Contacts List
              Expanded(
                child: controller.isLoadingContacts
                    ? const Center(child: CircularProgressIndicator())
                    : contacts.isEmpty
                        ? Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(Icons.people_outline, size: 48, color: Color(0xFF94A3B8)),
                                const SizedBox(height: 12),
                                Text(AppStrings.tr('khata_empty_contacts', locale: loc), style: const TextStyle(color: Color(0xFF64748B))),
                              ],
                            ),
                          )
                        : RefreshIndicator(
                            onRefresh: () => controller.fetchContacts(silent: true),
                            child: ListView.separated(
                              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                              itemCount: contacts.length,
                              separatorBuilder: (_, __) => const Divider(height: 1, color: Color(0xFFF1F5F9)),
                              itemBuilder: (context, index) {
                                final c = contacts[index];
                                return _buildContactTile(context, c, isBn, loc);
                              },
                            ),
                          ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildTab(KhataController controller, String key, String label) {
    final isSelected = controller.selectedFilter == key;
    return Expanded(
      child: GestureDetector(
        onTap: () => controller.setFilter(key),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFF16C2FF) : const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: isSelected ? const Color(0xFF16C2FF) : const Color(0xFFE2E8F0)),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
              color: isSelected ? Colors.white : const Color(0xFF475569),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildContactTile(BuildContext context, ContactModel c, bool isBn, String loc) {
    return InkWell(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => ContactDetailsScreen(initialContact: c)),
        );
      },
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        child: Row(
          children: [
            CircleAvatar(
              backgroundColor: const Color(0xFF16C2FF).withValues(alpha: 0.12),
              child: Text(
                c.name.isNotEmpty ? c.name.substring(0, 1).toUpperCase() : '?',
                style: const TextStyle(color: Color(0xFF0284C7), fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(c.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: Color(0xFF0F172A))),
                  const SizedBox(height: 2),
                  Text(
                    c.phone ?? c.contactType,
                    style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                  ),
                ],
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (c.isCustomer && c.receivableDueMinor > 0)
                  Text(
                    '${AppStrings.tr('khata_receivable_due', locale: loc)}: ${MoneyFormatter.formatPoisha(c.receivableDueMinor, isBengali: isBn)}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFFEA580C)),
                  ),
                if (c.isSupplier && c.payableDueMinor > 0)
                  Text(
                    '${AppStrings.tr('khata_payable_due', locale: loc)}: ${MoneyFormatter.formatPoisha(c.payableDueMinor, isBengali: isBn)}',
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF2563EB)),
                  ),
                if (c.receivableDueMinor == 0 && c.payableDueMinor == 0)
                  const Text('৳ ০.০০', style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8))),
              ],
            ),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right, size: 18, color: Color(0xFF94A3B8)),
          ],
        ),
      ),
    );
  }
}
