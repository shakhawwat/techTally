import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../auth/controllers/auth_controller.dart';
import '../../auth/screens/welcome_screen.dart';
import '../../business/controllers/business_controller.dart';
import '../../sales/screens/sales_overview_screen.dart';
import '../../purchases/screens/purchase_overview_screen.dart';
import '../../pos/screens/pos_overview_screen.dart';
import '../../reports/screens/reports_overview_screen.dart';

class MenuScreen extends StatelessWidget {
  final VoidCallback onSwitchBusiness;
  final VoidCallback onAddBusiness;
  final VoidCallback? onNavigateToKhata;
  final VoidCallback? onNavigateToCashbox;

  const MenuScreen({
    super.key,
    required this.onSwitchBusiness,
    required this.onAddBusiness,
    this.onNavigateToKhata,
    this.onNavigateToCashbox,
  });

  void _showInfoDialog(
    BuildContext context, {
    required String title,
    required IconData icon,
    required String content,
    String? badge,
  }) {
    final lang = LocaleController().currentLanguageCode;
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: const Color(0xFF16C2FF).withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: const Color(0xFF0284C7), size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                title,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
              ),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (badge != null) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: const Color(0xFFBFDBFE)),
                ),
                child: Text(
                  badge,
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF1D4ED8)),
                ),
              ),
              const SizedBox(height: 12),
            ],
            Text(
              content,
              style: const TextStyle(fontSize: 13, height: 1.5, color: Color(0xFF334155)),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(lang == 'bn' ? 'বুঝেছি' : 'Close', style: const TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  void _showProUpgradeModal(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.workspace_premium, color: Color(0xFFD97706), size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          lang == 'bn' ? 'techyTally প্রো সাবস্ক্রিপশন' : 'techyTally Pro Subscription',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        Text(
                          lang == 'bn' ? 'ব্যবসার দ্রুত বৃদ্ধির স্মার্ট সমাধান' : 'Smart tools to scale your business',
                          style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              _buildFeatureRow(Icons.check_circle, lang == 'bn' ? 'আনলিমিটেড একাধিক ব্রাঞ্চ ও কর্মচারী এক্সেস' : 'Unlimited branch & staff permissions'),
              _buildFeatureRow(Icons.check_circle, lang == 'bn' ? 'কাস্টম ব্র্যান্ডের এসএমএস ও চালান প্রিন্টিং' : 'Custom branded SMS & thermal invoice printing'),
              _buildFeatureRow(Icons.check_circle, lang == 'bn' ? 'বিস্তারিত লাভ-ক্ষতি ও ব্যালেন্স শিট এক্সপোর্ট' : 'Advanced P&L & Balance Sheet PDF/Excel export'),
              _buildFeatureRow(Icons.check_circle, lang == 'bn' ? 'ডেডিকেটেড ২৪/৭ অ্যাকাউন্ট ম্যানেজার সাপোর্ট' : 'Dedicated 24/7 priority account manager'),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {
                  Navigator.of(ctx).pop();
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(lang == 'bn' ? 'আপগ্রেড রিকোয়েস্ট গৃহীত হয়েছে। শীঘ্রই যোগাযোগ করা হবে।' : 'Upgrade request received.'),
                      backgroundColor: const Color(0xFF059669),
                    ),
                  );
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppConstants.primaryColor,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(
                  AppStrings.of(lang, 'menu_premium_upgrade'),
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFeatureRow(IconData icon, String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(icon, size: 16, color: const Color(0xFF059669)),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text, style: const TextStyle(fontSize: 13, color: Color(0xFF334155))),
          ),
        ],
      ),
    );
  }

  Future<void> _handleLogout(BuildContext context, {bool all = false}) async {
    final lang = LocaleController().currentLanguageCode;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(AppStrings.of(lang, all ? 'sign_out_all' : 'sign_out')),
        content: Text(AppStrings.of(lang, all ? 'sign_out_all_confirm' : 'sign_out_confirm')),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(AppStrings.of(lang, 'cancel')),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: ElevatedButton.styleFrom(backgroundColor: AppConstants.errorColor),
            child: Text(AppStrings.of(lang, 'confirm'), style: const TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm == true) {
      if (all) {
        await AuthController().logoutAll();
      } else {
        await AuthController().logout();
      }
      if (context.mounted) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const WelcomeScreen()),
          (route) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final user = AuthController().currentUser;
    final active = BusinessController().activeBusiness;
    final role = BusinessController().activeMembership?.role ?? 'OWNER';

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 1. Account & Profile Hero Card
          Card(
            elevation: 0,
            color: const Color(0xFFF8FAFC),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 26,
                        backgroundColor: AppConstants.primaryColor,
                        foregroundColor: Colors.white,
                        child: Text(
                          user?.fullName.isNotEmpty == true ? user!.fullName.characters.first.toUpperCase() : 'U',
                          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user?.fullName ?? (lang == 'bn' ? 'ব্যবহারকারী' : 'User'),
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              user?.email ?? '',
                              style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                            ),
                            if (user?.phone != null && user!.phone!.isNotEmpty)
                              Text(
                                user.phone!,
                                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  const Divider(height: 1, color: Color(0xFFE2E8F0)),
                  const SizedBox(height: 12),
                  // Active Business Details
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            active?.name ?? (lang == 'bn' ? 'ব্যবসা নির্বাচন করুন' : 'Select Business'),
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${active?.businessType ?? 'Retail'} • BDT (৳)',
                            style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                          ),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppConstants.primaryColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          role,
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF0284C7)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: onSwitchBusiness,
                          icon: const Icon(Icons.swap_horiz, size: 16, color: Color(0xFF0284C7)),
                          label: Text(
                            AppStrings.of(lang, 'switch_business'),
                            style: const TextStyle(fontSize: 12, color: Color(0xFF0284C7), fontWeight: FontWeight.bold),
                          ),
                          style: OutlinedButton.styleFrom(
                            side: const BorderSide(color: Color(0xFF16C2FF)),
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: onAddBusiness,
                          icon: const Icon(Icons.add, size: 16, color: Color(0xFF0284C7)),
                          label: Text(
                            AppStrings.of(lang, 'add_business'),
                            style: const TextStyle(fontSize: 12, color: Color(0xFF0284C7), fontWeight: FontWeight.bold),
                          ),
                          style: OutlinedButton.styleFrom(
                            side: const BorderSide(color: Color(0xFF16C2FF)),
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // 2. Premium Section
          _buildSectionHeader(AppStrings.of(lang, 'menu_section_premium')),
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: ListTile(
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.workspace_premium, color: Color(0xFFD97706), size: 22),
              ),
              title: Row(
                children: [
                  Text(
                    lang == 'bn' ? 'বর্তমান প্ল্যান' : 'Current Plan',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFDCFCE7),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      AppStrings.of(lang, 'menu_premium_plan_badge'),
                      style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFF16A34A)),
                    ),
                  ),
                ],
              ),
              subtitle: Text(
                lang == 'bn' ? 'আনলিমিটেড খাতা ও ক্লাউড সিঙ্ক সক্রিয়' : 'Unlimited khata & cloud sync active',
                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
              ),
              trailing: const Icon(Icons.chevron_right, size: 20, color: Color(0xFF94A3B8)),
              onTap: () => _showProUpgradeModal(context),
            ),
          ),
          const SizedBox(height: 16),

          // 3. Accounts & Ledger Section
          _buildSectionHeader(AppStrings.of(lang, 'menu_section_accounts')),
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildMenuItem(
                  icon: Icons.account_tree_outlined,
                  title: AppStrings.of(lang, 'menu_chart_of_accounts'),
                  subtitle: lang == 'bn' ? 'সম্পদ, দায়, মালিকানা স্বত্ব, আয় ও ব্যয়' : 'Assets, Liabilities, Equity, Revenue, Expense',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_chart_of_accounts'),
                    icon: Icons.account_tree_outlined,
                    badge: 'Double-Entry Core Engine',
                    content: lang == 'bn'
                        ? 'techyTally সম্পূর্ণ ডাবল-এন্ট্রি অ্যাকাউন্টিং ইঞ্জিন দ্বারা পরিচালিত। প্রতিটি বাকি, পেমেন্ট এবং ব্যয় স্বয়ংক্রিয়ভাবে চার্ট অব অ্যাকাউন্টসে নির্ভুলভাবে ডেবিট ও ক্রেডিট হয়।'
                        : 'techyTally runs on an authoritative double-entry general ledger. All transactions post balancing journal entries across standard account charts.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.history_rounded,
                  title: AppStrings.of(lang, 'menu_transaction_history'),
                  subtitle: lang == 'bn' ? 'সকল লেনদেনের নিরীক্ষিত অডিট ট্রেইল' : 'Complete immutable journal ledger audit trail',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_transaction_history'),
                    icon: Icons.history_rounded,
                    badge: 'Audit Trail Verified',
                    content: lang == 'bn'
                        ? 'সকল আর্থিক এন্ট্রি অপরিবর্তনীয় এবং যেকোনো সংশোধনে বিপরীত জাবেদা দাখিলা (reversal journal) সংরক্ষণ করা হয়।'
                        : 'Every transaction has an immutable audit log. Corrections require explicit compensating reversal entries.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.tune_rounded,
                  title: AppStrings.of(lang, 'menu_limits_charges'),
                  subtitle: lang == 'bn' ? 'দৈনিক লেনদেন নীতি ও চার্জ বিবরণী' : 'Policy limits and zero hidden platform charges',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_limits_charges'),
                    icon: Icons.tune_rounded,
                    content: lang == 'bn'
                        ? 'ডিজিটাল খাতা ও ক্যাশবক্সের জন্য কোনো লেনদেন ফি বা গোপন চার্জ নেই। লেনদেন সীমাহীন।'
                        : 'No platform transaction fees or hidden ledger charges for standard digital khata operations.',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 4. Business Accounting Section
          _buildSectionHeader(AppStrings.of(lang, 'menu_section_business_accounting')),
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildMenuItem(
                  icon: Icons.receipt_long_outlined,
                  title: AppStrings.of(lang, 'menu_expense_tracking'),
                  subtitle: lang == 'bn' ? 'দোকানের ভাড়া, বিদ্যুৎ ও বিবিধ খরচ' : 'Shop rent, electricity, utilities & petty expenses',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_expense_tracking'),
                    icon: Icons.receipt_long_outlined,
                    badge: lang == 'bn' ? 'ক্যাশবক্সে উপলব্ধ' : 'Available in Cashbox',
                    content: lang == 'bn'
                        ? 'দৈনিক খরচের হিসাব ক্যাশবাক্স মডিউলের মাধ্যমে ক্যাশ ও ব্যাংক থেকে সমন্বয় করতে পারবেন।'
                        : 'Record and categorize daily expenses directly against petty cash and bank reserves.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.menu_book_outlined,
                  title: AppStrings.of(lang, 'menu_due_tracking'),
                  subtitle: lang == 'bn' ? 'কাস্টমার ও সাপ্লায়ারের বকেয়া লেজার' : 'Customer receivables and supplier payables',
                  onTap: () {
                    if (onNavigateToKhata != null) onNavigateToKhata!();
                  },
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.point_of_sale_outlined,
                  title: AppStrings.of(lang, 'menu_cash_accounting'),
                  subtitle: lang == 'bn' ? 'দৈনিক ক্যাশ বিক্রি ও নগদ ড্রয়ার ব্যালেন্স' : 'Daily cash flow and register reconciliation',
                  onTap: () {
                    if (onNavigateToCashbox != null) onNavigateToCashbox!();
                  },
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.sell_outlined,
                  title: AppStrings.of(lang, 'sales_title'),
                  subtitle: lang == 'bn' ? 'গ্রাহকদের চালান তৈরি, রসিদ ও বকেয়া আদায়' : 'Sales invoices, receipts & receivables',
                  onTap: () {
                    final biz = BusinessController().activeBusiness;
                    if (biz != null) {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => SalesOverviewScreen(
                            businessId: biz.id,
                            businessName: biz.name,
                          ),
                        ),
                      );
                    }
                  },
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.shopping_bag_outlined,
                  title: AppStrings.of(lang, 'purchases_title'),
                  subtitle: lang == 'bn' ? 'সরবরাহকারী বিল, পণ্য ক্রয় ও দেনা পরিশোধ' : 'Purchases, bills & supplier payables',
                  onTap: () {
                    final biz = BusinessController().activeBusiness;
                    if (biz != null) {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => PurchaseOverviewScreen(
                            businessId: biz.id,
                            businessName: biz.name,
                          ),
                        ),
                      );
                    }
                  },
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.flash_on_outlined,
                  title: lang == 'bn' ? 'পয়েন্ট অব সেল (POS)' : 'Point of Sale (POS)',
                  subtitle: lang == 'bn' ? 'দ্রুত খুচরা বিক্রি, বারকোড স্ক্যান ও ডিজিটাল রসিদ' : 'Retail checkout, barcode scanner & receipts',
                  onTap: () {
                    final biz = BusinessController().activeBusiness;
                    if (biz != null) {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => PosOverviewScreen(
                            businessId: biz.id,
                            businessName: biz.name,
                          ),
                        ),
                      );
                    }
                  },
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.analytics_outlined,
                  title: AppStrings.of(lang, 'menu_owner_reports'),
                  subtitle: lang == 'bn' ? 'ট্রায়াল ব্যালেন্স, লাভ-ক্ষতি ও সারসংক্ষেপ' : 'Trial balance, profit & loss, financial overview',
                  onTap: () {
                    final biz = BusinessController().activeBusiness;
                    if (biz != null) {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => ReportsOverviewScreen(
                            businessId: biz.id,
                            businessName: biz.name,
                          ),
                        ),
                      );
                    }
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 5. Tools & Settings Section
          _buildSectionHeader(AppStrings.of(lang, 'menu_section_tools')),
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildMenuItem(
                  icon: Icons.settings_outlined,
                  title: AppStrings.of(lang, 'menu_app_settings'),
                  subtitle: lang == 'bn' ? 'ভাষা: বাংলা • মুদ্রা: BDT' : 'Language: English • Currency: BDT',
                  trailing: TextButton(
                    onPressed: () => LocaleController().toggleLanguage(),
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      backgroundColor: const Color(0xFFF1F5F9),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: Text(
                      lang == 'bn' ? 'EN' : 'বাং',
                      style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0F172A), fontSize: 12),
                    ),
                  ),
                  onTap: () => LocaleController().toggleLanguage(),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.cloud_sync_outlined,
                  title: AppStrings.of(lang, 'menu_cloud_backup'),
                  subtitle: lang == 'bn' ? 'রিয়েল-টাইম ক্লাউড সিঙ্ক সক্রিয়' : 'Real-time multi-region cloud sync active',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_cloud_backup'),
                    icon: Icons.cloud_sync_outlined,
                    badge: 'Real-time Sync Active',
                    content: lang == 'bn'
                        ? 'আপনার সকল ডিজিটাল হিসাব সুরক্ষিত ক্লাউড ডাটাবেজে এনক্রিপ্ট করে ব্যাকআপ রাখা হচ্ছে।'
                        : 'All financial data is persistently saved with real-time replication and encryption.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.sms_outlined,
                  title: AppStrings.of(lang, 'menu_messaging_settings'),
                  subtitle: lang == 'bn' ? 'বাকি তাগাদা ও লেনদেন এসএমএস' : 'Due reminders and customer notification alerts',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_messaging_settings'),
                    icon: Icons.sms_outlined,
                    content: lang == 'bn'
                        ? 'কাস্টমারদের কাছে লেনদেনের পর স্বয়ংক্রিয় এসএমএস এবং বাকি পরিশোধের নোটিফিকেশন সেটিংস।'
                        : 'Configure automated SMS templates for receipts, due reminders, and balance statements.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.share_outlined,
                  title: AppStrings.of(lang, 'menu_referral'),
                  subtitle: lang == 'bn' ? 'অন্য ব্যবসায়ীদের আমন্ত্রণ জানান' : 'Invite fellow business owners to techyTally',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_referral'),
                    icon: Icons.share_outlined,
                    content: lang == 'bn'
                        ? 'অন্যান্য দোকানদার ও ব্যবসায়ীদের techyTally রেফার করে প্রো সাবস্ক্রিপশনে বিশেষ ডিসকাউন্ট পান।'
                        : 'Invite friends and retail merchants to earn bonus months on techyTally Pro.',
                  ),
                ),
                const Divider(height: 1, indent: 56),
                _buildMenuItem(
                  icon: Icons.support_agent_outlined,
                  title: AppStrings.of(lang, 'menu_help_support'),
                  subtitle: 'Techy Fellow Limited • support@techytally.com',
                  onTap: () => _showInfoDialog(
                    context,
                    title: AppStrings.of(lang, 'menu_help_support'),
                    icon: Icons.support_agent_outlined,
                    content: lang == 'bn'
                        ? 'যে কোনো প্রয়োজনে আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন:\n\nকোম্পানি: Techy Fellow Limited\nইমেইল: support@techytally.com\nওয়েবসাইট: techytally.com\nহটলাইন: ০৯৬XXXXXXXX (সকাল ৯টা - রাত ৯টা)'
                        : 'Get in touch with customer support:\n\nTechy Fellow Limited\nEmail: support@techytally.com\nWebsite: techytally.com\nOperating Hours: 9:00 AM - 9:00 PM',
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // 6. Session Management Section
          _buildSectionHeader(AppStrings.of(lang, 'menu_section_session')),
          OutlinedButton.icon(
            onPressed: () => _handleLogout(context, all: false),
            icon: const Icon(Icons.logout, color: AppConstants.errorColor),
            label: Text(
              AppStrings.of(lang, 'sign_out'),
              style: const TextStyle(color: AppConstants.errorColor, fontWeight: FontWeight.bold),
            ),
            style: OutlinedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 14),
              side: const BorderSide(color: AppConstants.errorColor),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
          ),
          const SizedBox(height: 10),
          TextButton(
            onPressed: () => _handleLogout(context, all: true),
            child: Text(
              AppStrings.of(lang, 'sign_out_all'),
              style: const TextStyle(color: Color(0xFF64748B), fontSize: 13),
            ),
          ),
          const SizedBox(height: 24),

          // App Footer
          Center(
            child: Text(
              '${AppConstants.appName} v${AppConstants.appVersion}\n${AppConstants.companyName}',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 11, color: Colors.grey.shade400, height: 1.5),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(left: 4, bottom: 8),
      child: Text(
        title,
        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF64748B)),
      ),
    );
  }

  Widget _buildMenuItem({
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
    Widget? trailing,
  }) {
    return ListTile(
      leading: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: const Color(0xFF16C2FF).withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, color: const Color(0xFF0284C7), size: 20),
      ),
      title: Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF0F172A))),
      subtitle: Text(subtitle, style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
      trailing: trailing ?? const Icon(Icons.chevron_right, size: 20, color: Color(0xFF94A3B8)),
      onTap: onTap,
    );
  }
}
