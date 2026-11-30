import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../../invoices/widgets/invoice_status_badge.dart';
import '../../invoices/widgets/payment_status_badge.dart';
import '../controllers/sales_controller.dart';
import '../models/sales_models.dart';
import 'create_sales_invoice_screen.dart';
import 'sales_invoice_details_screen.dart';
import 'record_customer_payment_screen.dart';

class SalesOverviewScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const SalesOverviewScreen({
    super.key,
    required this.businessId,
    this.businessName = '',
  });

  @override
  State<SalesOverviewScreen> createState() => _SalesOverviewScreenState();
}

class _SalesOverviewScreenState extends State<SalesOverviewScreen> {
  final SalesController _controller = SalesController();
  final LocaleController _localeController = LocaleController();
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool refresh = false}) async {
    await _controller.loadSales(widget.businessId, refresh: refresh);
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(
          isBn ? 'বিক্রয় ও ইনভয়েস' : 'Sales & Invoices',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.textPrimary,
        elevation: 0.5,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: isBn ? 'রিফ্রেশ' : 'Refresh',
            onPressed: () => _load(refresh: true),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppConstants.primaryColor,
        foregroundColor: Colors.white,
        onPressed: () async {
          final created = await Navigator.of(context).push<SalesInvoiceModel>(
            MaterialPageRoute(
              builder: (_) => CreateSalesInvoiceScreen(businessId: widget.businessId),
            ),
          );
          if (created != null && mounted) {
            _load(refresh: true);
          }
        },
        icon: const Icon(Icons.add),
        label: Text(
          isBn ? 'নতুন চালান' : 'New Invoice',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
      ),
      body: ListenableBuilder(
        listenable: _controller,
        builder: (context, _) {
          if (_controller.isLoading && _controller.invoices.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }

          final summary = _controller.summary;
          final invoices = _controller.filteredInvoices;

          return RefreshIndicator(
            onRefresh: () => _load(refresh: true),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 80),
              children: [
                // 4 Summary KPI Cards
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.6,
                  children: [
                    _buildKpiCard(
                      title: isBn ? 'মোট বিক্রি' : 'Total Sales',
                      amountMinor: summary?.totalSalesMinor ?? 0,
                      subtitle: '${isBn ? 'চালান সংখ্যা: ' : 'Count: '}${summary?.totalInvoicesCount ?? 0}',
                      color: AppConstants.textPrimary,
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'নগদ বিক্রি' : 'Cash Sales',
                      amountMinor: summary?.cashSalesMinor ?? 0,
                      subtitle: isBn ? 'ক্যাশ ড্রয়ার জমা' : 'Settled to Cash',
                      color: const Color(0xFF059669),
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'বাকি বিক্রি' : 'Credit Sales',
                      amountMinor: summary?.creditSalesMinor ?? 0,
                      subtitle: isBn ? 'খাতায় বকেয়া' : 'Khata Receivable',
                      color: const Color(0xFF2563EB),
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'বকেয়া পাওনা' : 'Receivables Due',
                      amountMinor: summary?.outstandingReceivablesMinor ?? 0,
                      subtitle: '${isBn ? 'বাকি চালান: ' : 'Unpaid: '}${summary?.unpaidInvoicesCount ?? 0}',
                      color: const Color(0xFFDC2626),
                      isBn: isBn,
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Search Bar
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: isBn ? 'চালান নম্বর বা কাস্টমার খুঁজুন...' : 'Search invoices...',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              _searchController.clear();
                              _controller.setSearchQuery('');
                            },
                          )
                        : null,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  ),
                  onChanged: (val) => _controller.setSearchQuery(val),
                ),

                const SizedBox(height: 12),

                // Filter Chips
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _buildFilterChip('ALL', isBn ? 'সব চালান' : 'All', _controller.filter),
                      _buildFilterChip('ISSUED', isBn ? 'ইস্যু করা' : 'Issued', _controller.filter),
                      _buildFilterChip('DRAFT', isBn ? 'খসড়া' : 'Drafts', _controller.filter),
                      _buildFilterChip('UNPAID', isBn ? 'বকেয়া' : 'Unpaid', _controller.filter),
                      _buildFilterChip('PARTIALLY_PAID', isBn ? 'আংশিক' : 'Partially Paid', _controller.filter),
                      _buildFilterChip('PAID', isBn ? 'পরিশোধিত' : 'Paid', _controller.filter),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                if (invoices.isEmpty)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(40),
                      child: Column(
                        children: [
                          const Icon(Icons.receipt_long_outlined, size: 48, color: Color(0xFF94A3B8)),
                          const SizedBox(height: 12),
                          Text(
                            isBn ? 'কোনো বিক্রয় চালান পাওয়া যায়নি' : 'No sales invoices found',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF475569)),
                          ),
                        ],
                      ),
                    ),
                  )
                else
                  ...invoices.map((inv) => _buildInvoiceTile(inv, isBn)),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildKpiCard({
    required String title,
    required int amountMinor,
    required String subtitle,
    required Color color,
    required bool isBn,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(title, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF64748B))),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              MoneyFormatter.formatPoisha(amountMinor, isBengali: isBn),
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: color),
            ),
          ),
          const SizedBox(height: 2),
          Text(subtitle, style: const TextStyle(fontSize: 10, color: Color(0xFF64748B))),
        ],
      ),
    );
  }

  Widget _buildFilterChip(String filterKey, String label, String activeFilter) {
    final isSelected = activeFilter == filterKey;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: FilterChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) => _controller.setFilter(filterKey),
        backgroundColor: Colors.grey.shade100,
        selectedColor: AppConstants.primaryColor.withValues(alpha: 0.15),
        labelStyle: TextStyle(
          color: isSelected ? AppConstants.primaryColor : const Color(0xFF475569),
          fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
          fontSize: 12,
        ),
      ),
    );
  }

  Widget _buildInvoiceTile(SalesInvoiceModel inv, bool isBn) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: () async {
          await Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => SalesInvoiceDetailsScreen(
                businessId: widget.businessId,
                businessName: widget.businessName,
                invoice: inv,
              ),
            ),
          );
          _load(refresh: true);
        },
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '#${inv.invoiceNumber}',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AppConstants.primaryColor),
                  ),
                  Row(
                    children: [
                      InvoiceStatusBadge(status: inv.invoiceStatus, isBengali: isBn),
                      const SizedBox(width: 4),
                      PaymentStatusBadge(status: inv.paymentStatus, isBengali: isBn),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    inv.customerName ?? (isBn ? 'সাধারণ কাস্টমার (ক্যাশ)' : 'Walk-in Cash Customer'),
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF0F172A)),
                  ),
                  Text(
                    MoneyFormatter.formatPoisha(inv.totalMinor, isBengali: isBn),
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF0F172A)),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '${inv.paymentType} • ${inv.invoiceDate.split('T')[0]}',
                    style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                  ),
                  if (inv.outstandingMinor > 0)
                    Text(
                      '${isBn ? 'বকেয়া: ' : 'Due: '}${MoneyFormatter.formatPoisha(inv.outstandingMinor, isBengali: isBn)}',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFDC2626)),
                    )
                  else
                    Text(
                      isBn ? 'সম্পূর্ণ পরিশোধ' : 'Fully Paid',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF059669)),
                    ),
                ],
              ),
              if (inv.invoiceStatus == 'ISSUED' && inv.outstandingMinor > 0) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: OutlinedButton(
                    onPressed: () async {
                      final updated = await Navigator.of(context).push<SalesInvoiceModel>(
                        MaterialPageRoute(
                          builder: (_) => RecordCustomerPaymentScreen(
                            businessId: widget.businessId,
                            invoice: inv,
                          ),
                        ),
                      );
                      if (updated != null && mounted) {
                        _load(refresh: true);
                      }
                    },
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      side: const BorderSide(color: Color(0xFF059669)),
                    ),
                    child: Text(
                      isBn ? '+ পেমেন্ট জমা' : '+ Collect',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF059669)),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
