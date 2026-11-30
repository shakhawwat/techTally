import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/app_strings.dart';
import '../../../core/localization/locale_controller.dart';
import '../../auth/controllers/auth_controller.dart';
import '../controllers/business_controller.dart';
import '../../dashboard/presentation/dashboard_screen.dart';

class BusinessOnboardingScreen extends StatefulWidget {
  const BusinessOnboardingScreen({super.key});

  @override
  State<BusinessOnboardingScreen> createState() => _BusinessOnboardingScreenState();
}

class _BusinessOnboardingScreenState extends State<BusinessOnboardingScreen> {
  int _currentStage = 1;
  static const int _totalStages = 6;

  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _categoryController = TextEditingController();
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();

  String _selectedBusinessType = 'Retail';
  bool _isLoading = false;
  String? _errorMessage;

  @override
  void dispose() {
    _nameController.dispose();
    _categoryController.dispose();
    _phoneController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _nextStage() {
    if (_currentStage == 2) {
      if (_nameController.text.trim().isEmpty) {
        setState(() {
          _errorMessage = AppStrings.tr('val_biz_name_required', locale: LocaleController().currentLanguageCode);
        });
        return;
      }
    }

    setState(() {
      _errorMessage = null;
      if (_currentStage < _totalStages) {
        _currentStage++;
      }
    });
  }

  void _previousStage() {
    setState(() {
      _errorMessage = null;
      if (_currentStage > 1) {
        _currentStage--;
      }
    });
  }

  Future<void> _handleCreateBusiness() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    final locale = LocaleController().currentLanguageCode;

    final success = await BusinessController().createBusiness(
      name: _nameController.text.trim(),
      businessType: _selectedBusinessType,
      category: _categoryController.text.trim(),
      phone: _phoneController.text.trim(),
      address: _addressController.text.trim(),
      preferredLanguage: locale,
    );

    if (!mounted) return;

    if (success) {
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const DashboardScreen()),
        (route) => false,
      );
    } else {
      setState(() {
        _isLoading = false;
        _errorMessage = BusinessController().errorMessage ?? 'Could not create business. Please check details and retry.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = LocaleController().currentLanguageCode;
    final user = AuthController().currentUser;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: _currentStage > 1
            ? IconButton(
                icon: const Icon(Icons.arrow_back_ios_new, size: 20, color: AppConstants.darkNavy),
                onPressed: _previousStage,
              )
            : null,
        title: Text(
          '${AppStrings.tr('onboarding_title', locale: locale)} ($_currentStage/$_totalStages)',
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: AppConstants.darkNavy,
          ),
        ),
        actions: [
          TextButton(
            onPressed: () {
              LocaleController().toggleLocale();
              setState(() {});
            },
            child: Text(
              locale == 'bn' ? 'English' : 'বাংলা',
              style: const TextStyle(fontWeight: FontWeight.w600, color: AppConstants.darkNavy),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            // Linear Progress Indicator
            LinearProgressIndicator(
              value: _currentStage / _totalStages,
              backgroundColor: AppConstants.surfaceLightGray,
              valueColor: const AlwaysStoppedAnimation<Color>(AppConstants.primaryColor),
              minHeight: 4,
            ),

            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (_errorMessage != null) ...[
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFEF2F2),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: const Color(0xFFFECACA)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.error_outline, color: Color(0xFFDC2626), size: 20),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  _errorMessage!,
                                  style: const TextStyle(
                                    color: Color(0xFFDC2626),
                                    fontSize: 13,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),
                      ],

                      // Stage 1: Welcome & Overview
                      if (_currentStage == 1) ...[
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: AppConstants.surfaceLightGray,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: AppConstants.borderGray),
                          ),
                          child: Row(
                            children: [
                              CircleAvatar(
                                radius: 24,
                                backgroundColor: AppConstants.primaryColor.withValues(alpha: 0.15),
                                child: const Icon(Icons.person, color: AppConstants.primaryColor),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      user?.fullName ?? 'Business Owner',
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.w700,
                                        color: AppConstants.darkNavy,
                                      ),
                                    ),
                                    Text(
                                      user?.email ?? '',
                                      style: const TextStyle(
                                        fontSize: 13,
                                        color: AppConstants.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 28),
                        Text(
                          AppStrings.tr('stage_1_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          AppStrings.tr('stage_1_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 15,
                            color: AppConstants.textMuted,
                            height: 1.4,
                          ),
                        ),
                      ],

                      // Stage 2: Business Name
                      if (_currentStage == 2) ...[
                        Text(
                          AppStrings.tr('stage_2_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          AppStrings.tr('stage_2_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            color: AppConstants.textMuted,
                          ),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          AppStrings.tr('biz_name_label', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _nameController,
                          textCapitalization: TextCapitalization.words,
                          decoration: InputDecoration(
                            hintText: AppStrings.tr('biz_name_hint', locale: locale),
                            filled: true,
                            fillColor: AppConstants.surfaceLightGray,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.borderGray),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.borderGray),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.primaryColor, width: 2),
                            ),
                          ),
                        ),
                      ],

                      // Stage 3: Business Type & Category
                      if (_currentStage == 3) ...[
                        Text(
                          AppStrings.tr('stage_3_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          AppStrings.tr('stage_3_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            color: AppConstants.textMuted,
                          ),
                        ),
                        const SizedBox(height: 20),
                        Text(
                          AppStrings.tr('biz_type_label', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        _buildTypeRadioTile('Retail', AppStrings.tr('biz_type_retail', locale: locale), Icons.storefront),
                        _buildTypeRadioTile('Wholesale', AppStrings.tr('biz_type_wholesale', locale: locale), Icons.warehouse),
                        _buildTypeRadioTile('Grocery', AppStrings.tr('biz_type_grocery', locale: locale), Icons.local_grocery_store),
                        _buildTypeRadioTile('Pharmacy', AppStrings.tr('biz_type_pharmacy', locale: locale), Icons.local_pharmacy),
                        _buildTypeRadioTile('Service', AppStrings.tr('biz_type_service', locale: locale), Icons.handshake),
                        _buildTypeRadioTile('Other', AppStrings.tr('biz_type_other', locale: locale), Icons.business),
                        const SizedBox(height: 16),
                        Text(
                          AppStrings.tr('biz_category_label', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _categoryController,
                          decoration: InputDecoration(
                            hintText: AppStrings.tr('biz_category_hint', locale: locale),
                            filled: true,
                            fillColor: AppConstants.surfaceLightGray,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.borderGray),
                            ),
                          ),
                        ),
                      ],

                      // Stage 4: Contact Information
                      if (_currentStage == 4) ...[
                        Text(
                          AppStrings.tr('stage_4_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          AppStrings.tr('stage_4_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            color: AppConstants.textMuted,
                          ),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          AppStrings.tr('biz_phone_label', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _phoneController,
                          keyboardType: TextInputType.phone,
                          decoration: InputDecoration(
                            hintText: AppStrings.tr('biz_phone_hint', locale: locale),
                            filled: true,
                            fillColor: AppConstants.surfaceLightGray,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.borderGray),
                            ),
                          ),
                        ),
                      ],

                      // Stage 5: Address & Preferences
                      if (_currentStage == 5) ...[
                        Text(
                          AppStrings.tr('stage_5_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          AppStrings.tr('stage_5_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            color: AppConstants.textMuted,
                          ),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          AppStrings.tr('biz_address_label', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 6),
                        TextFormField(
                          controller: _addressController,
                          maxLines: 2,
                          decoration: InputDecoration(
                            hintText: AppStrings.tr('biz_address_hint', locale: locale),
                            filled: true,
                            fillColor: AppConstants.surfaceLightGray,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: const BorderSide(color: AppConstants.borderGray),
                            ),
                          ),
                        ),
                        const SizedBox(height: 20),
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: AppConstants.surfaceLightGray,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppConstants.borderGray),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                AppStrings.tr('biz_currency_label', locale: locale),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: AppConstants.darkNavy,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                AppStrings.tr('biz_timezone_label', locale: locale),
                                style: const TextStyle(
                                  color: AppConstants.textMuted,
                                  fontSize: 13,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],

                      // Stage 6: Review & Confirmation
                      if (_currentStage == 6) ...[
                        Text(
                          AppStrings.tr('stage_6_title', locale: locale),
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            color: AppConstants.darkNavy,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          AppStrings.tr('stage_6_desc', locale: locale),
                          style: const TextStyle(
                            fontSize: 14,
                            color: AppConstants.textMuted,
                          ),
                        ),
                        const SizedBox(height: 20),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: AppConstants.surfaceLightGray,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppConstants.borderGray),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _buildReviewRow(AppStrings.tr('biz_name_label', locale: locale), _nameController.text),
                              const Divider(height: 20),
                              _buildReviewRow(AppStrings.tr('biz_type_label', locale: locale), _selectedBusinessType),
                              if (_categoryController.text.isNotEmpty) ...[
                                const Divider(height: 20),
                                _buildReviewRow(AppStrings.tr('biz_category_label', locale: locale), _categoryController.text),
                              ],
                              if (_phoneController.text.isNotEmpty) ...[
                                const Divider(height: 20),
                                _buildReviewRow(AppStrings.tr('biz_phone_label', locale: locale), _phoneController.text),
                              ],
                              if (_addressController.text.isNotEmpty) ...[
                                const Divider(height: 20),
                                _buildReviewRow(AppStrings.tr('biz_address_label', locale: locale), _addressController.text),
                              ],
                              const Divider(height: 20),
                              _buildReviewRow('Currency / Timezone', 'BDT / Asia/Dhaka'),
                              const Divider(height: 20),
                              _buildReviewRow(AppStrings.tr('role', locale: locale), AppStrings.tr('role_owner', locale: locale)),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),

            // Bottom Navigation Actions
            Container(
              padding: const EdgeInsets.all(16),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(top: BorderSide(color: AppConstants.borderGray)),
              ),
              child: SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: _isLoading
                      ? null
                      : (_currentStage == _totalStages ? _handleCreateBusiness : _nextStage),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppConstants.primaryColor,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: _isLoading
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white),
                        )
                      : Text(
                          _currentStage == 1
                              ? AppStrings.tr('start_setup', locale: locale)
                              : (_currentStage == _totalStages
                                  ? AppStrings.tr('create_business_btn', locale: locale)
                                  : AppStrings.tr('next', locale: locale)),
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                        ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTypeRadioTile(String value, String label, IconData icon) {
    final isSelected = _selectedBusinessType == value;
    return InkWell(
      onTap: () {
        setState(() {
          _selectedBusinessType = value;
        });
      },
      borderRadius: BorderRadius.circular(12),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: isSelected ? AppConstants.primaryColor.withValues(alpha: 0.08) : AppConstants.surfaceLightGray,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? AppConstants.primaryColor : AppConstants.borderGray,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(icon, color: isSelected ? AppConstants.primaryColor : AppConstants.textMuted, size: 22),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                  color: isSelected ? AppConstants.darkNavy : AppConstants.darkNavy,
                  fontSize: 14,
                ),
              ),
            ),
            if (isSelected)
              const Icon(Icons.check_circle, color: AppConstants.primaryColor, size: 20),
          ],
        ),
      ),
    );
  }

  Widget _buildReviewRow(String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 130,
          child: Text(
            label,
            style: const TextStyle(color: AppConstants.textMuted, fontSize: 13),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w600, color: AppConstants.darkNavy, fontSize: 13),
          ),
        ),
      ],
    );
  }
}
