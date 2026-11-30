import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../business/controllers/business_controller.dart';

class WalletScreen extends StatelessWidget {
  const WalletScreen({super.key});

  void _showServiceModal(
    BuildContext context, {
    required String title,
    required IconData icon,
    required String description,
  }) {
    final lang = LocaleController().currentLanguageCode;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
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
              const SizedBox(height: 20),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFF16C2FF).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(icon, color: const Color(0xFF0284C7), size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
                        ),
                        const SizedBox(height: 2),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF3C7),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            AppStrings.of(lang, 'wallet_integration_required_title'),
                            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFFB45309)),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Divider(),
              const SizedBox(height: 12),
              Text(
                description,
                style: const TextStyle(fontSize: 13, height: 1.5, color: Color(0xFF334155)),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.shield_outlined, size: 16, color: Color(0xFF64748B)),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        AppStrings.of(lang, 'wallet_integration_required_desc'),
                        style: const TextStyle(fontSize: 11, color: Color(0xFF64748B), height: 1.4),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () => Navigator.of(ctx).pop(),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppConstants.primaryColor,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(
                  lang == 'bn' ? 'বুঝেছি' : 'Understood',
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                ),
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
    final activeBusiness = BusinessController().activeBusiness;

    final services = [
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_add_money'),
        icon: Icons.add_card_rounded,
        color: const Color(0xFF0284C7),
        bgColor: const Color(0xFFE0F2FE),
        description: lang == 'bn'
            ? 'ব্যাংক কার্ড বা এমএফএস (বিকাশ, নগদ) থেকে ওয়ালেটে ফান্ড যুক্ত করার সেবা।'
            : 'Top up business payment wallet via debit card, credit card, or MFS gateway.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_send_money'),
        icon: Icons.send_rounded,
        color: const Color(0xFF059669),
        bgColor: const Color(0xFFD1FAE5),
        description: lang == 'bn'
            ? 'যেকোনো ব্যক্তিগত বিকাশ বা নগদ অ্যাকাউন্টে তাৎক্ষণিক ফান্ড পাঠানোর সুবিধা।'
            : 'Send funds instantly to any registered mobile financial wallet or contact.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_bank_transfer'),
        icon: Icons.account_balance_rounded,
        color: const Color(0xFF2563EB),
        bgColor: const Color(0xFFDBEAFE),
        description: lang == 'bn'
            ? 'BEFTN / NPSB / RTGS এর মাধ্যমে যেকোনো তফসিলি ব্যাংক অ্যাকাউন্টে তহবিল স্থানান্তর।'
            : 'Transfer balances to verified scheduled bank accounts via NPSB / BEFTN.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_wallet_transfer'),
        icon: Icons.swap_horizontal_circle_rounded,
        color: const Color(0xFF7C3AED),
        bgColor: const Color(0xFFEDE9FE),
        description: lang == 'bn'
            ? 'techyTally এক মার্চেন্ট থেকে অন্য মার্চেন্টে সরাসরি ওয়ালেট ব্যালেন্স স্থানান্তর।'
            : 'Peer-to-merchant zero-fee wallet balance transfers across techyTally businesses.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_mobile_recharge'),
        icon: Icons.phone_android_rounded,
        color: const Color(0xFFD97706),
        bgColor: const Color(0xFFFEF3C7),
        description: lang == 'bn'
            ? 'গ্রামীণফোন, রবি, এয়ারটেল, বাংলালিংক ও টেলিটক প্রিপেইড/পোস্টপেইড রিচার্জ।'
            : 'Instant airtime reload and data package top-up for all mobile operators.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_merchant_payment'),
        icon: Icons.storefront_rounded,
        color: const Color(0xFFEA580C),
        bgColor: const Color(0xFFFFEDD5),
        description: lang == 'bn'
            ? 'সাপ্লায়ার বা হোলসেল মার্চেন্টদের মার্চেন্ট কিউআর বা একাউন্টে ডিজিটাল পরিশোধ।'
            : 'Pay wholesale suppliers or distributor merchants directly from payment balance.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_qr_code'),
        icon: Icons.qr_code_2_rounded,
        color: const Color(0xFF0284C7),
        bgColor: const Color(0xFFE0F2FE),
        description: lang == 'bn'
            ? 'বাংলা কিউআর (Bangla QR) এর মাধ্যমে যেকোনো পেমেন্ট অ্যাপ থেকে সরাসরি কালেকশন।'
            : 'Bangla QR interoperable standard for receiving customer payments directly.',
      ),
      _WalletServiceItem(
        title: AppStrings.of(lang, 'wallet_service_bill_payment'),
        icon: Icons.receipt_long_rounded,
        color: const Color(0xFFDC2626),
        bgColor: const Color(0xFFFEE2E2),
        description: lang == 'bn'
            ? 'বিদ্যুৎ (ডেসকো, নেসকো, আরইবি), পানি, গ্যাস ও ইন্টারনেট বিল পরিশোধের সেবা।'
            : 'Pay utility bills including electricity, water, gas, and broadband services.',
      ),
    ];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 1. Wallet Balance Hero Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 10, offset: const Offset(0, 4)),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      AppStrings.of(lang, 'wallet_balance'),
                      style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w500),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF3C7).withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: const Color(0xFFF59E0B).withValues(alpha: 0.4)),
                      ),
                      child: Text(
                        lang == 'bn' ? 'ইন্টিগ্রেশন প্রয়োজন' : 'Integration Required',
                        style: const TextStyle(color: Color(0xFFFBBF24), fontSize: 10, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  lang == 'bn' ? '৳ ০.০০' : '৳ 0.00',
                  style: const TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                    letterSpacing: -0.5,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  activeBusiness != null
                      ? '${activeBusiness.name} • ${activeBusiness.businessType}'
                      : (lang == 'bn' ? 'ব্যবসায়িক অ্যাকাউন্ট' : 'Business Account'),
                  style: const TextStyle(color: Colors.white60, fontSize: 12),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // 2. Regulatory Boundary & Architecture Notice Card
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFBFDBFE)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.info_outline, color: Color(0xFF1D4ED8), size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        lang == 'bn' ? 'আর্কিটেকচার ও নিয়ন্ত্রক সতর্কতা' : 'Architecture & Regulatory Notice',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFF1E3A8A)),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        AppStrings.of(lang, 'wallet_regulatory_notice'),
                        style: const TextStyle(fontSize: 11, color: Color(0xFF1E40AF), height: 1.4),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // 3. 8 Wallet & Payment Services Grid
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                lang == 'bn' ? 'পেমেন্ট ও ওয়ালেট সার্ভিস' : 'Payment & Wallet Services',
                style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
              ),
              Text(
                '8 টি সেবা',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.grey.shade500),
              ),
            ],
          ),
          const SizedBox(height: 10),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: services.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 4,
              mainAxisSpacing: 10,
              crossAxisSpacing: 8,
              childAspectRatio: 0.85,
            ),
            itemBuilder: (context, index) {
              final s = services[index];
              return InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => _showServiceModal(
                  context,
                  title: s.title,
                  icon: s.icon,
                  description: s.description,
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: s.bgColor,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: s.color.withValues(alpha: 0.2)),
                      ),
                      child: Icon(s.icon, color: s.color, size: 22),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      s.title,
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
          const SizedBox(height: 20),

          // 4. Recent Transactions Section
          Text(
            lang == 'bn' ? 'সাম্প্রতিক ওয়ালেট লেনদেন' : 'Recent Wallet Transactions',
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Color(0xFF0F172A)),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 32, horizontal: 16),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            alignment: Alignment.center,
            child: Column(
              children: [
                const Icon(Icons.receipt_long_outlined, size: 40, color: Color(0xFFCBD5E1)),
                const SizedBox(height: 8),
                Text(
                  lang == 'bn'
                      ? 'কোনো লেনদেন রেকর্ড পাওয়া যায়নি'
                      : 'No wallet transactions found',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 4),
                Text(
                  lang == 'bn'
                      ? 'অনুমোদিত বহিঃস্থ পেমেন্ট গেটওয়ে সংযুক্তির পর এখানে স্বয়ংক্রিয় হিস্ট্রি দেখতে পাবেন।'
                      : 'Real-time ledger entries will appear here once external payment gateway integration is active.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _WalletServiceItem {
  final String title;
  final IconData icon;
  final Color color;
  final Color bgColor;
  final String description;

  _WalletServiceItem({
    required this.title,
    required this.icon,
    required this.color,
    required this.bgColor,
    required this.description,
  });
}
