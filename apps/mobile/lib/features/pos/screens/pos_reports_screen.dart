import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/pos_controller.dart';

class PosReportsScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosReportsScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosReportsScreen> createState() => _PosReportsScreenState();
}

class _PosReportsScreenState extends State<PosReportsScreen> {
  final PosController _controller = PosController();
  DateTime _selectedDate = DateTime.now();

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onUpdate);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _load();
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onUpdate);
    super.dispose();
  }

  void _onUpdate() {
    if (mounted) setState(() {});
  }

  void _load() {
    final dateStr = _selectedDate.toIso8601String().split('T')[0];
    _controller.loadDailyReport(widget.businessId, date: dateStr);
  }

  void _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2024),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked != null && picked != _selectedDate) {
      setState(() => _selectedDate = picked);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final report = _controller.dailyReport;
    final summary = report?.summary;
    final topProducts = report?.topSellingProducts ?? [];
    final cashierSales = report?.salesByCashier ?? [];

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(isBn ? 'দৈনিক POS রিপোর্ট' : 'Daily POS Report'),
        actions: [
          TextButton.icon(
            onPressed: _pickDate,
            icon: const Icon(Icons.calendar_today, size: 16, color: Colors.white),
            label: Text(
              _selectedDate.toIso8601String().split('T')[0],
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12),
            ),
          ),
        ],
      ),
      body: _controller.isLoading
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // KPI Grid
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    childAspectRatio: 1.8,
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                    children: [
                      _buildKpiCard(
                        isBn ? 'মোট বিক্রয়' : 'Total Sales',
                        MoneyFormatter.formatPoisha(summary?.todayTotalSalesMinor ?? 0, isBengali: isBn),
                        const Color(0xFF0284C7),
                        const Color(0xFFF0F9FF),
                      ),
                      _buildKpiCard(
                        isBn ? 'লেনদেন সংখ্যা' : 'Transactions',
                        '${summary?.todaySalesCount ?? 0}',
                        const Color(0xFF7C3AED),
                        const Color(0xFFF5F3FF),
                      ),
                      _buildKpiCard(
                        isBn ? 'নগদ বিক্রয়' : 'Cash Sales',
                        MoneyFormatter.formatPoisha(summary?.todayCashSalesMinor ?? 0, isBengali: isBn),
                        const Color(0xFF059669),
                        const Color(0xFFECFDF5),
                      ),
                      _buildKpiCard(
                        isBn ? 'বাকি বিক্রয়' : 'Credit Sales',
                        MoneyFormatter.formatPoisha(summary?.todayCreditSalesMinor ?? 0, isBengali: isBn),
                        const Color(0xFFD97706),
                        const Color(0xFFFEF3C7),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Top Selling Products Card
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppConstants.borderGray),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isBn ? '🏆 সর্বোচ্চ বিক্রিত পণ্য' : 'Top Selling Products',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                        ),
                        const SizedBox(height: 10),
                        if (topProducts.isEmpty)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                isBn ? 'কোনো পণ্য বিক্রি তথ্য নেই' : 'No product sales recorded',
                                style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                              ),
                            ),
                          )
                        else
                          ...topProducts.map((p) => Padding(
                                padding: const EdgeInsets.symmetric(vertical: 6),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        p.productName,
                                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    Text(
                                      '${p.quantitySold} টি',
                                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                    ),
                                    const SizedBox(width: 16),
                                    Text(
                                      MoneyFormatter.formatPoisha(p.totalRevenueMinor, isBengali: isBn),
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF0284C7)),
                                    ),
                                  ],
                                ),
                              )),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Cashier Sales Card
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppConstants.borderGray),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isBn ? '👨‍💼 ক্যাশিয়ার অনুযায়ী বিক্রি' : 'Sales by Cashier',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                        ),
                        const SizedBox(height: 10),
                        if (cashierSales.isEmpty)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Center(
                              child: Text(
                                isBn ? 'কোনো ক্যাশিয়ার তথ্য নেই' : 'No cashier records for this date',
                                style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                              ),
                            ),
                          )
                        else
                          ...cashierSales.map((c) => Padding(
                                padding: const EdgeInsets.symmetric(vertical: 6),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        c.cashierName,
                                        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    Text(
                                      '${c.salesCount} টি',
                                      style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                                    ),
                                    const SizedBox(width: 16),
                                    Text(
                                      MoneyFormatter.formatPoisha(c.totalSalesMinor, isBengali: isBn),
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF059669)),
                                    ),
                                  ],
                                ),
                              )),
                      ],
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _buildKpiCard(String title, String value, Color color, Color bg) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            title,
            style: TextStyle(fontSize: 11, color: Colors.grey.shade700, fontWeight: FontWeight.w600),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 15, color: color),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}
