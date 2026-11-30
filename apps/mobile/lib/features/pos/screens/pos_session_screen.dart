import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/pos_controller.dart';

class PosSessionScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosSessionScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosSessionScreen> createState() => _PosSessionScreenState();
}

class _PosSessionScreenState extends State<PosSessionScreen> {
  final PosController _controller = PosController();
  final TextEditingController _openingCashController = TextEditingController(text: '0');
  final TextEditingController _openingNoteController = TextEditingController();
  final TextEditingController _closingCashController = TextEditingController();
  final TextEditingController _closingNoteController = TextEditingController();

  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onUpdate);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.loadSessionAndTerminals(widget.businessId);
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onUpdate);
    _openingCashController.dispose();
    _openingNoteController.dispose();
    _closingCashController.dispose();
    _closingNoteController.dispose();
    super.dispose();
  }

  void _onUpdate() {
    if (mounted) setState(() {});
  }

  void _openShift() async {
    setState(() => _isSubmitting = true);
    try {
      final openingCash = ((double.tryParse(_openingCashController.text) ?? 0) * 100).toInt();
      final terminalId = _controller.terminals.isNotEmpty ? _controller.terminals.first.id : null;

      await _controller.openSession(
        widget.businessId,
        openingCashMinor: openingCash,
        terminalId: terminalId,
        note: _openingNoteController.text.trim().isNotEmpty ? _openingNoteController.text.trim() : null,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              LocaleController().currentLanguageCode == 'bn'
                  ? 'নতুন শিফট সেশন শুরু হয়েছে'
                  : 'Shift session opened successfully',
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _closeShift() async {
    setState(() => _isSubmitting = true);
    try {
      final closingCash = _closingCashController.text.trim().isNotEmpty
          ? ((double.tryParse(_closingCashController.text) ?? 0) * 100).toInt()
          : null;

      await _controller.closeSession(
        widget.businessId,
        closingCashMinor: closingCash,
        note: _closingNoteController.text.trim().isNotEmpty ? _closingNoteController.text.trim() : null,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              LocaleController().currentLanguageCode == 'bn'
                  ? 'শিফট সেশন সমাপ্ত হয়েছে'
                  : 'Shift session closed successfully',
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final activeSession = _controller.activeSession;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(isBn ? 'ক্যাশিয়ার শিফট সেশন' : 'Cashier Shift Session'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (activeSession != null) ...[
              // Active Session Info Card
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFECFDF5),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.circle, color: Color(0xFF059669), size: 12),
                            const SizedBox(width: 6),
                            Text(
                              isBn ? 'শিফট সক্রিয় আছে' : 'Shift Currently OPEN',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF065F46)),
                            ),
                          ],
                        ),
                        Text(
                          activeSession.terminalName ?? 'Counter 1',
                          style: const TextStyle(fontSize: 11, color: Color(0xFF047857), fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                    const Divider(height: 16),
                    _buildStatRow(isBn ? 'বিক্রয় সংখ্যা:' : 'Sales Count:', '${activeSession.salesCount}'),
                    const SizedBox(height: 6),
                    _buildStatRow(
                      isBn ? 'মোট বিক্রয়:' : 'Total Volume:',
                      MoneyFormatter.formatPoisha(activeSession.totalSalesMinor, isBengali: isBn),
                    ),
                    const SizedBox(height: 6),
                    _buildStatRow(
                      isBn ? 'নগদ আদায়:' : 'Cash Collected:',
                      MoneyFormatter.formatPoisha(activeSession.cashSalesMinor, isBengali: isBn),
                      color: Colors.green,
                    ),
                    const SizedBox(height: 6),
                    _buildStatRow(
                      isBn ? 'বাকি বিক্রি:' : 'Credit Sales:',
                      MoneyFormatter.formatPoisha(activeSession.creditSalesMinor, isBengali: isBn),
                      color: const Color(0xFFD97706),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Close Shift Form
              Text(
                isBn ? 'শিফট সমাপ্তকরণ' : 'Close Shift',
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _closingCashController,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: isBn ? 'গণনাকৃত ক্যাশ ড্রয়ার ব্যালেন্স (৳)' : 'Counted Drawer Cash (৳)',
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _closingNoteController,
                decoration: InputDecoration(
                  labelText: isBn ? 'মন্তব্য (ঐচ্ছিক)' : 'Closing Note (Optional)',
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                ),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: _isSubmitting ? null : _closeShift,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.redAccent,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: Text(
                  isBn ? 'শিফট সমাপ্ত করুন' : 'Close Shift Session',
                  style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 15),
                ),
              ),
            ] else ...[
              // Open Shift Form
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppConstants.borderGray),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      isBn ? 'নতুন শিফট শুরু করুন' : 'Start New Cashier Shift',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isBn
                          ? 'কাউন্টারে কাজ শুরুর পূর্বে ড্রয়ারের প্রাথমিক ক্যাশ উল্লেখ করুন।'
                          : 'Enter initial drawer cash before registering sales.',
                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _openingCashController,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: isBn ? 'ড্রয়ারের শুরুর ক্যাশ (৳)' : 'Opening Drawer Cash (৳)',
                        filled: true,
                        fillColor: AppConstants.surfaceLightGray,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _openingNoteController,
                      decoration: InputDecoration(
                        labelText: isBn ? 'মন্তব্য (ঐচ্ছিক)' : 'Opening Note (Optional)',
                        filled: true,
                        fillColor: AppConstants.surfaceLightGray,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                    ),
                    const SizedBox(height: 20),
                    ElevatedButton(
                      onPressed: _isSubmitting ? null : _openShift,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppConstants.primaryColor,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: Text(
                        isBn ? 'শিফট শুরু করুন' : 'Start Shift',
                        style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white, fontSize: 15),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildStatRow(String label, String value, {Color? color}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
        Text(
          value,
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: color ?? AppConstants.textPrimary),
        ),
      ],
    );
  }
}
