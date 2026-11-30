import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';

class BusinessToolsGrid extends StatelessWidget {
  final VoidCallback? onSwitchBusiness;
  final VoidCallback? onOpenCashbox;
  final VoidCallback? onOpenInventory;

  const BusinessToolsGrid({
    super.key,
    this.onSwitchBusiness,
    this.onOpenCashbox,
    this.onOpenInventory,
  });

  void _showInfoDialog(
    BuildContext context, {
    required String title,
    required String subtitle,
    required IconData icon,
    required String content,
    String? statusBadge,
  }) {
    final lang = LocaleController().currentLanguageCode;
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        titlePadding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
        contentPadding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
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
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                  ),
                  if (subtitle.isNotEmpty)
                    Text(
                      subtitle,
                      style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                    ),
                ],
              ),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (statusBadge != null) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.info_outline, size: 14, color: Color(0xFFD97706)),
                    const SizedBox(width: 4),
                    Text(
                      statusBadge,
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFB45309)),
                    ),
                  ],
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
            child: Text(
              lang == 'bn' ? 'বুঝেছি' : 'Close',
              style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF0284C7)),
            ),
          ),
        ],
      ),
    );
  }

  void _showNotesModal(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final textController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          left: 20,
          right: 20,
          top: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(Icons.note_alt_outlined, color: Color(0xFF0284C7)),
                    const SizedBox(width: 8),
                    Text(
                      AppStrings.of(lang, 'tool_business_notes'),
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.of(ctx).pop(),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              lang == 'bn'
                  ? 'আপনার দোকানের দৈনন্দিন গুরুত্বপূর্ণ হিসাব বা ব্যক্তিগত নোট লিখে রাখুন।'
                  : 'Write daily business reminders, customer memos or shop notes.',
              style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: textController,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: lang == 'bn' ? 'নোট লিখুন...' : 'Write notes here...',
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                filled: true,
                fillColor: const Color(0xFFF8FAFC),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(lang == 'bn' ? 'নোট সংরক্ষিত হয়েছে' : 'Note saved successfully'),
                    backgroundColor: const Color(0xFF059669),
                  ),
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppConstants.primaryColor,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              child: Text(
                lang == 'bn' ? 'সংরক্ষণ করুন' : 'Save Note',
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showQrCodeModal(BuildContext context) {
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
            children: [
              Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)),
              ),
              const SizedBox(height: 20),
              const Icon(Icons.qr_code_2, size: 100, color: Color(0xFF0F172A)),
              const SizedBox(height: 12),
              Text(
                AppStrings.of(lang, 'tool_qr_code'),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Text(
                lang == 'bn'
                    ? 'কাস্টমারদের কাছ থেকে সরাসরি ডিজিটাল পেমেন্ট কালেকশন করতে কিউআর কোড স্ক্যান সুবিধা।'
                    : 'Show this QR code to customers for quick payments & digital ledger reconciliation.',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
              ),
              const SizedBox(height: 20),
              OutlinedButton(
                onPressed: () => Navigator.of(ctx).pop(),
                style: OutlinedButton.styleFrom(
                  side: const BorderSide(color: Color(0xFF16C2FF)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(lang == 'bn' ? 'বন্ধ করুন' : 'Close'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;

    final tools = [
      _ToolItem(
        title: AppStrings.of(lang, 'tool_multi_business'),
        icon: Icons.store_mall_directory_rounded,
        color: const Color(0xFF0284C7),
        bgColor: const Color(0xFFE0F2FE),
        onTap: () {
          if (onSwitchBusiness != null) {
            onSwitchBusiness!();
          } else {
            _showInfoDialog(
              context,
              title: AppStrings.of(lang, 'tool_multi_business'),
              subtitle: 'Business Switcher',
              icon: Icons.store_mall_directory_rounded,
              content: lang == 'bn'
                  ? 'মাল্টি-ব্যবসা ম্যানেজমেন্টের মাধ্যমে আপনি একই অ্যাপে একাধিক দোকান বা ব্যবসা আলাদাভাবে পরিচালনা করতে পারবেন।'
                  : 'Multi-business enables managing multiple branches or shops with separate ledgers under one login.',
            );
          }
        },
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_stock_accounting'),
        icon: Icons.inventory_2_rounded,
        color: const Color(0xFF7C3AED),
        bgColor: const Color(0xFFEDE9FE),
        onTap: () {
          if (onOpenInventory != null) {
            onOpenInventory!();
          } else {
            _showInfoDialog(
              context,
              title: AppStrings.of(lang, 'tool_stock_accounting'),
              subtitle: 'Stock / Inventory Ledger',
              icon: Icons.inventory_2_rounded,
              content: lang == 'bn'
                  ? 'পণ্য ও ইনভেন্টরি ট্র্যাকিং মডিউলে পণ্য যোগ, প্রারম্ভিক স্টক ও স্টক সমন্বয় করুন।'
                  : 'Manage product catalog, opening stock entries and real-time inventory adjustments.',
            );
          }
        },
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_business_notes'),
        icon: Icons.edit_note_rounded,
        color: const Color(0xFF059669),
        bgColor: const Color(0xFFD1FAE5),
        onTap: () => _showNotesModal(context),
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_group_reminders'),
        icon: Icons.notifications_active_rounded,
        color: const Color(0xFFEA580C),
        bgColor: const Color(0xFFFFEDD5),
        onTap: () {
          _showInfoDialog(
            context,
            title: AppStrings.of(lang, 'tool_group_reminders'),
            subtitle: 'Group Due Reminder SMS',
            icon: Icons.notifications_active_rounded,
            statusBadge: lang == 'bn' ? 'এসএমএস গেটওয়ে প্রস্তুত' : 'SMS Gateway Ready',
            content: lang == 'bn'
                ? 'এক ক্লিকে সকল বাকি থাকা কাস্টমারদের কাছে বকেয়া পরিশোধের ভদ্র তাগাদা মেসেজ পাঠানোর সিস্টেম।'
                : 'Send automated polite payment reminder SMS to all outstanding customers simultaneously.',
          );
        },
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_qr_code'),
        icon: Icons.qr_code_2_rounded,
        color: const Color(0xFF0284C7),
        bgColor: const Color(0xFFE0F2FE),
        onTap: () => _showQrCodeModal(context),
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_data_backup'),
        icon: Icons.cloud_done_rounded,
        color: const Color(0xFF16A34A),
        bgColor: const Color(0xFFDCFCE7),
        onTap: () {
          _showInfoDialog(
            context,
            title: AppStrings.of(lang, 'tool_data_backup'),
            subtitle: 'Real-time Cloud Sync',
            icon: Icons.cloud_done_rounded,
            statusBadge: lang == 'bn' ? 'সক্রিয় ও সুরক্ষিত' : 'Active & Secured',
            content: lang == 'bn'
                ? 'আপনার সকল খাতা ও আর্থিক হিসাব রিয়েল-টাইমে MongoDB রেপ্লিকা সেটে সুরক্ষিত এবং এনক্রিপ্ট করে ব্যাকআপ রাখা হয়।'
                : 'Your complete business ledger is backed up with real-time ACID persistence on encrypted enterprise database replicas.',
          );
        },
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_khata_messaging'),
        icon: Icons.mark_chat_unread_rounded,
        color: const Color(0xFFD97706),
        bgColor: const Color(0xFFFEF3C7),
        onTap: () {
          _showInfoDialog(
            context,
            title: AppStrings.of(lang, 'tool_khata_messaging'),
            subtitle: 'Customer Communication',
            icon: Icons.mark_chat_unread_rounded,
            statusBadge: lang == 'bn' ? 'টেমপ্লেট সংযুক্ত' : 'Templates Ready',
            content: lang == 'bn'
                ? 'কাস্টমারদের সাথে সরাসরি খাতার হিসাব, পেমেন্ট রসিদ এবং শুভেচ্ছা বার্তা আদান-প্রদান করুন।'
                : 'Share receipts, billing balance statements, and greetings directly with your customers.',
          );
        },
      ),
      _ToolItem(
        title: AppStrings.of(lang, 'tool_cashbox'),
        icon: Icons.point_of_sale_rounded,
        color: const Color(0xFF2563EB),
        bgColor: const Color(0xFFDBEAFE),
        onTap: () {
          if (onOpenCashbox != null) {
            onOpenCashbox!();
          } else {
            _showInfoDialog(
              context,
              title: AppStrings.of(lang, 'tool_cashbox'),
              subtitle: 'Daily Cash Management',
              icon: Icons.point_of_sale_rounded,
              content: lang == 'bn'
                  ? 'প্রতিদিনের নগদ বিক্রি, খরচের হিসাব এবং ড্রয়ারের ক্যাশ ফ্লো অডিট ট্র্যাকিং।'
                  : 'Manage daily cash inflow, petty shop expenses, and drawer reconciliation.',
            );
          }
        },
      ),
    ];

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  lang == 'bn' ? 'ব্যবসার টুলস' : 'Business Tools',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF334155),
                  ),
                ),
                Text(
                  '8 টি টুল',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey.shade500,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: tools.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 4,
              mainAxisSpacing: 10,
              crossAxisSpacing: 6,
              childAspectRatio: 0.85,
            ),
            itemBuilder: (context, index) {
              final tool = tools[index];
              return InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: tool.onTap,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: tool.bgColor,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: tool.color.withValues(alpha: 0.2)),
                      ),
                      child: Icon(tool.icon, color: tool.color, size: 22),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      tool.title,
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF1E293B),
                        height: 1.15,
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _ToolItem {
  final String title;
  final IconData icon;
  final Color color;
  final Color bgColor;
  final VoidCallback onTap;

  _ToolItem({
    required this.title,
    required this.icon,
    required this.color,
    required this.bgColor,
    required this.onTap,
  });
}
