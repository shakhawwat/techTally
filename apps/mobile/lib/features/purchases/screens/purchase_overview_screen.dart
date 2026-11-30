import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../../invoices/widgets/invoice_status_badge.dart';
import '../../invoices/widgets/payment_status_badge.dart';
import '../controllers/purchases_controller.dart';
import '../models/purchases_models.dart';
import 'create_purchase_invoice_screen.dart';
import 'purchase_invoice_details_screen.dart';
import 'record_supplier_payment_screen.dart';

class PurchaseOverviewScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PurchaseOverviewScreen({
    super.key,
    required this.businessId,
    this.businessName = '',
  });

  @override
  State<PurchaseOverviewScreen> createState() => _PurchaseOverviewScreenState();
}

class _PurchaseOverviewScreenState extends State<PurchaseOverviewScreen> {
  final PurchasesController _controller = PurchasesController();
  final LocaleController _localeController = LocaleController();
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool refresh = false}) async {
    await _controller.loadPurchases(widget.businessId, refresh: refresh);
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
          isBn ? 'ক্রয় ও সরবরাহকারী বিল' : 'Purchases & Bills',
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
        backgroundColor: const Color(0xFF059669),
        foregroundColor: Colors.white,
        onPressed: () async {
          final created = await Navigator.of(context).push<PurchaseInvoiceModel>(
            MaterialPageRoute(
              builder: (_) => CreatePurchaseInvoiceScreen(businessId: widget.businessId),
            ),
          );
          if (created != null && mounted) {
            _load(refresh: true);
          }
        },
        icon: const Icon(Icons.add),
        label: Text(
          isBn ? 'নতুন ক্রয় বিল' : 'New Bill',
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
                      title: isBn ? 'মোট ক্রয়' : 'Total Purchases',
                      amountMinor: summary?.totalPurchasesMinor ?? 0,
                      subtitle: '${isBn ? 'মোট বিল: ' : 'Count: '}${summary?.totalInvoicesCount ?? 0}',
                      color: AppConstants.textPrimary,
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'নগদ ক্রয়' : 'Cash Purchases',
                      amountMinor: summary?.cashPurchasesMinor ?? 0,
                      subtitle: isBn ? 'ক্যাশ ড্রয়ার পরিশোধ' : 'Paid from Cash',
                      color: const Color(0xFF059669),
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'বাকি ক্রয়' : 'Credit Purchases',
                      amountMinor: summary?.creditPurchasesMinor ?? 0,
                      subtitle: isBn ? 'সরবরাহকারী খাতা' : 'Supplier Due',
                      color: const Color(0xFF2563EB),
                      isBn: isBn,
                    ),
                    _buildKpiCard(
                      title: isBn ? 'বকেয়া দেনা' : 'Payables Due',
                      amountMinor: summary?.outstandingPayablesMinor ?? 0,
                      subtitle: '${isBn ? 'বকেয়া বিল: ' : 'Unpaid: '}${summary?.unpaidInvoicesCount ?? 0}',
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
                    hintText: isBn ? 'বিল নম্বর বা সরবরাহকারী খুঁজুন...' : 'Search bills...',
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
                      _buildFilterChip('ALL', isBn ? 'সব বিল' : 'All', _controller.filter),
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
                          const Icon(Icons.inventory_2_outlined, size: 48, color: Color(0xFF94A3B8)),
                          const SizedBox(height: 12),
                          Text(
                            isBn ? 'কোনো ক্রয় বিল পাওয়া যায়নি' : 'No purchase bills found',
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
        selectedColor: const Color(0xFF059669).withValues(alpha: 0.15),
        labelStyle: TextStyle(
          color: isSelected ? const Color(0xFF059669) : const Color(0xFF475569),
          fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
          fontSize: 12,
        ),
      ),
    );
  }

  Widget _buildInvoiceTile(PurchaseInvoiceModel inv, bool isBn) {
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
              builder: (_) => PurchaseInvoiceDetailsScreen(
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
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF059669)),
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
                    inv.supplierName ?? (isBn ? 'সাধারণ সরবরাহকারী' : 'Standard Supplier'),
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
                    '${inv.paymentType} • ${inv.purchaseDate.split('T')[0]}',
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
                      final updated = await Navigator.of(context).push<PurchaseInvoiceModel>(
                        MaterialPageRoute(
                          builder: (_) => RecordSupplierPaymentScreen(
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
                      isBn ? '+ বিল পরিশোধ' : '+ Settle',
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
