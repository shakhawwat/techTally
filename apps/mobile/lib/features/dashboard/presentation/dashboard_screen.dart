import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../business/controllers/business_controller.dart';
import '../../business/models/business_model.dart';
import '../../business/screens/onboarding_screen.dart';
import '../../khata/controllers/khata_controller.dart';
import '../../khata/screens/khata_overview_screen.dart';
import '../../cashbox/screens/cashbox_overview_screen.dart';
import '../../inventory/screens/inventory_overview_screen.dart';
import '../../payments/screens/wallet_screen.dart';
import 'menu_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _selectedTabIndex = 0;
  final BusinessController _businessController = BusinessController();
  final LocaleController _localeController = LocaleController();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    await _businessController.loadBusinesses();
    if (mounted) setState(() {});
  }

  void _showBusinessSwitcherModal() {
    final lang = _localeController.currentLanguageCode;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final businesses = _businessController.businesses;
            final active = _businessController.activeBusiness;

            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade300,
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          AppStrings.of(lang, 'switch_business'),
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        IconButton(
                          icon: const Icon(Icons.close),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (businesses.isEmpty)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 24),
                        child: Center(
                          child: Text(
                            lang == 'bn' ? 'কোনো ব্যবসা পাওয়া যায়নি' : 'No businesses found',
                            style: TextStyle(color: Colors.grey.shade600),
                          ),
                        ),
                      )
                    else
                      Flexible(
                        child: ListView.separated(
                          shrinkWrap: true,
                          itemCount: businesses.length,
                          separatorBuilder: (_, __) => const Divider(height: 1),
                          itemBuilder: (context, index) {
                            final b = businesses[index];
                            final isCurrent = active?.id == b.id;

                            return ListTile(
                              contentPadding: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
                              leading: CircleAvatar(
                                backgroundColor: isCurrent
                                    ? AppConstants.primaryColor
                                    : Colors.grey.shade200,
                                foregroundColor: isCurrent ? Colors.white : AppConstants.textPrimary,
                                child: Text(
                                  b.name.isNotEmpty ? b.name.characters.first.toUpperCase() : 'B',
                                  style: const TextStyle(fontWeight: FontWeight.bold),
                                ),
                              ),
                              title: Text(
                                b.name,
                                style: TextStyle(
                                  fontWeight: isCurrent ? FontWeight.bold : FontWeight.w500,
                                  color: isCurrent ? AppConstants.primaryColor : AppConstants.textPrimary,
                                ),
                              ),
                              subtitle: Text(
                                '${b.businessType} • ${b.currency}',
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                              ),
                              trailing: isCurrent
                                  ? const Icon(Icons.check_circle, color: AppConstants.primaryColor)
                                  : null,
                              onTap: () async {
                                final nav = Navigator.of(ctx);
                                await _businessController.switchBusiness(b);
                                KhataController().onBusinessSwitched(b.id);
                                if (mounted) {
                                  setState(() {});
                                  nav.pop();
                                }
                              },
                            );
                          },
                        ),
                      ),
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: () async {
                        final navigator = Navigator.of(this.context);
                        Navigator.of(ctx).pop();
                        final created = await navigator.push<BusinessModel>(
                          MaterialPageRoute(builder: (_) => const BusinessOnboardingScreen()),
                        );
                        if (created != null && mounted) {
                          await _businessController.loadBusinesses();
                          setState(() {});
                        }
                      },
                      icon: const Icon(Icons.add, color: AppConstants.primaryColor),
                      label: Text(
                        AppStrings.of(lang, 'add_business'),
                        style: const TextStyle(color: AppConstants.primaryColor, fontWeight: FontWeight.bold),
                      ),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        side: const BorderSide(color: AppConstants.primaryColor),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildTopHeader(String lang) {
    final active = _businessController.activeBusiness;
    final role = _businessController.activeMembership?.role ?? 'OWNER';

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          // Business badge / switcher trigger
          Expanded(
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: _showBusinessSwitcherModal,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 18,
                      backgroundColor: AppConstants.primaryColor.withValues(alpha: 0.12),
                      child: Text(
                        active?.name.isNotEmpty == true ? active!.name.characters.first.toUpperCase() : 'B',
                        style: const TextStyle(
                          color: AppConstants.primaryColor,
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  active?.name ?? (lang == 'bn' ? 'ব্যবসা নির্বাচন করুন' : 'Select Business'),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 15,
                                    color: AppConstants.textPrimary,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(Icons.arrow_drop_down, size: 20, color: AppConstants.textSecondary),
                            ],
                          ),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                decoration: BoxDecoration(
                                  color: AppConstants.primaryColor.withValues(alpha: 0.1),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  role,
                                  style: const TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                    color: AppConstants.primaryColor,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                active?.businessType ?? 'Retail',
                                style: const TextStyle(fontSize: 12, color: AppConstants.textSecondary),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Language Switcher Pill
          TextButton(
            onPressed: () {
              _localeController.toggleLanguage();
              setState(() {});
            },
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              backgroundColor: Colors.grey.shade100,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            ),
            child: Text(
              lang == 'bn' ? 'EN' : 'বাং',
              style: const TextStyle(fontWeight: FontWeight.bold, color: AppConstants.textPrimary),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;

    final activeBizId = _businessController.activeBusiness?.id ?? '';

    final tabs = [
      KhataOverviewScreen(
        onSwitchBusiness: _showBusinessSwitcherModal,
        onOpenCashbox: () => setState(() => _selectedTabIndex = 1),
        onOpenInventory: () => setState(() => _selectedTabIndex = 2),
      ),
      CashboxOverviewScreen(
        onSwitchBusiness: _showBusinessSwitcherModal,
      ),
      InventoryOverviewScreen(
        businessId: activeBizId,
      ),
      const WalletScreen(),
      MenuScreen(
        onSwitchBusiness: _showBusinessSwitcherModal,
        onAddBusiness: () async {
          final created = await Navigator.of(context).push<BusinessModel>(
            MaterialPageRoute(builder: (_) => const BusinessOnboardingScreen()),
          );
          if (created != null && mounted) {
            await _businessController.loadBusinesses();
            setState(() {});
          }
        },
        onNavigateToKhata: () => setState(() => _selectedTabIndex = 0),
        onNavigateToCashbox: () => setState(() => _selectedTabIndex = 1),
      ),
    ];

    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          children: [
            _buildTopHeader(lang),
            Expanded(child: tabs[_selectedTabIndex]),
          ],
        ),
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedTabIndex,
        onTap: (index) => setState(() => _selectedTabIndex = index),
        type: BottomNavigationBarType.fixed,
        selectedItemColor: AppConstants.primaryColor,
        unselectedItemColor: AppConstants.textSecondary,
        selectedFontSize: 12,
        unselectedFontSize: 11,
        items: [
          BottomNavigationBarItem(
            icon: const Icon(Icons.menu_book),
            label: AppStrings.of(lang, 'tab_khata'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.point_of_sale),
            label: AppStrings.of(lang, 'tab_cashbox'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.inventory_2_rounded),
            label: lang == 'bn' ? 'স্টক' : 'Stock',
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.payment),
            label: AppStrings.of(lang, 'tab_payments'),
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.more_horiz),
            label: AppStrings.of(lang, 'tab_more'),
          ),
        ],
      ),
    );
  }
}
