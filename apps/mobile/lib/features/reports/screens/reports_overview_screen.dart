import 'package:flutter/material.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/reports_controller.dart';
import '../widgets/reconciliation_banner.dart';
import '../widgets/report_kpi_card.dart';

class ReportsOverviewScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const ReportsOverviewScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<ReportsOverviewScreen> createState() => _ReportsOverviewScreenState();
}

class _ReportsOverviewScreenState extends State<ReportsOverviewScreen>
    with SingleTickerProviderStateMixin {
  late final ReportsController _controller;
  late final TabController _tabController;

  static const List<Map<String, String>> _presets = [
    {'id': 'THIS_MONTH', 'label': 'এই মাস'},
    {'id': 'TODAY', 'label': 'আজ'},
    {'id': 'THIS_WEEK', 'label': 'এই সপ্তাহ'},
    {'id': 'THIS_YEAR', 'label': 'এই বছর'},
    {'id': 'ALL_TIME', 'label': 'সর্বকাল'},
  ];

  static const List<String> _tabLabels = [
    'সারসংক্ষেপ',
    'লাভ-ক্ষতি',
    'ব্যালেন্স শিট',
    'নগদ প্রবাহ',
    'বকেয়া ও দেনা',
    'রেওয়ামিল',
    'নিরীক্ষা',
  ];

  @override
  void initState() {
    super.initState();
    _controller = ReportsController();
    _tabController = TabController(length: _tabLabels.length, vsync: this);
    _tabController.addListener(_handleTabChange);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.loadDashboard(widget.businessId);
    });
  }

  void _handleTabChange() {
    if (_tabController.indexIsChanging) return;
    _controller.setTabIndex(widget.businessId, _tabController.index);
  }

  @override
  void dispose() {
    _tabController.removeListener(_handleTabChange);
    _tabController.dispose();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return Scaffold(
          backgroundColor: const Color(0xFFF8FAFC),
          appBar: AppBar(
            backgroundColor: Colors.white,
            elevation: 0,
            titleSpacing: 0,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back, color: Color(0xFF0F172A)),
              onPressed: () => Navigator.of(context).pop(),
            ),
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'ব্যবসার রিপোর্ট ও বিশ্লেষণ',
                  style: TextStyle(
                    color: Color(0xFF0F172A),
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  widget.businessName,
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                icon: _controller.isRefreshing
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Color(0xFF16C2FF)),
                      )
                    : const Icon(Icons.refresh, color: Color(0xFF475569)),
                onPressed: _controller.isRefreshing
                    ? null
                    : () => _controller.loadDashboard(widget.businessId, isRefresh: true),
              ),
            ],
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(98),
              child: Column(
                children: [
                  // Period Preset Selector Chips
                  SizedBox(
                    height: 42,
                    child: ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                      scrollDirection: Axis.horizontal,
                      itemCount: _presets.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final p = _presets[index];
                        final isSelected = _controller.selectedPreset == p['id'];
                        return ChoiceChip(
                          label: Text(
                            p['label']!,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                              color: isSelected ? Colors.white : const Color(0xFF475569),
                            ),
                          ),
                          selected: isSelected,
                          selectedColor: const Color(0xFF16C2FF),
                          backgroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(20),
                            side: BorderSide(
                              color: isSelected ? const Color(0xFF16C2FF) : const Color(0xFFCBD5E1),
                            ),
                          ),
                          onSelected: (_) => _controller.setPreset(widget.businessId, p['id']!),
                        );
                      },
                    ),
                  ),

                  // Sub-Tabs Scrollable TabBar
                  Container(
                    decoration: const BoxDecoration(
                      border: Border(bottom: BorderSide(color: Color(0xFFE2E8F0))),
                    ),
                    child: TabBar(
                      controller: _tabController,
                      isScrollable: true,
                      labelColor: const Color(0xFF16C2FF),
                      unselectedLabelColor: const Color(0xFF64748B),
                      indicatorColor: const Color(0xFF16C2FF),
                      indicatorWeight: 3,
                      labelStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                      unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13),
                      tabAlignment: TabAlignment.start,
                      tabs: _tabLabels.map((l) => Tab(text: l)).toList(),
                    ),
                  ),
                ],
              ),
            ),
          ),
          body: _controller.isLoading && _controller.dashboard == null
              ? const Center(
                  child: CircularProgressIndicator(color: Color(0xFF16C2FF)),
                )
              : _controller.errorMessage != null && _controller.dashboard == null
                  ? _buildErrorView()
                  : RefreshIndicator(
                      color: const Color(0xFF16C2FF),
                      onRefresh: () => _controller.loadDashboard(widget.businessId, isRefresh: true),
                      child: TabBarView(
                        controller: _tabController,
                        children: [
                          _buildOverviewTab(),
                          _buildProfitLossTab(),
                          _buildBalanceSheetTab(),
                          _buildCashFlowTab(),
                          _buildAgingTab(),
                          _buildTrialBalanceTab(),
                          _buildReconciliationTab(),
                        ],
                      ),
                    ),
        );
      },
    );
  }

  Widget _buildErrorView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 48, color: Color(0xFFDC2626)),
            const SizedBox(height: 16),
            const Text(
              'রিপোর্ট লোড করতে ব্যর্থ হয়েছে',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
            ),
            const SizedBox(height: 8),
            Text(
              _controller.errorMessage ?? '',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: Color(0xFF64748B)),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => _controller.loadDashboard(widget.businessId),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF16C2FF),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
              ),
              child: const Text('পুনরায় চেষ্টা করুন'),
            ),
          ],
        ),
      ),
    );
  }

  // 1. OVERVIEW TAB (12 KPI CARDS & STATUS)
  Widget _buildOverviewTab() {
    final metrics = _controller.dashboard?.metrics;
    if (metrics == null) {
      return const Center(child: Text('কোনো সারসংক্ষেপ তথ্য নেই'));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Reconciliation Banner
        ReconciliationBanner(
          reconciliation: _controller.reconciliation,
          onViewDetails: () => _tabController.animateTo(6),
        ),
        const SizedBox(height: 16),

        // Net Profit Highlight Card
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: const Color(0xFFF0F9FF),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFF16C2FF), width: 1.5),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'নিট মুনাফা (Net Profit)',
                    style: TextStyle(color: Color(0xFF0369A1), fontWeight: FontWeight.w700, fontSize: 13),
                  ),
                  Icon(Icons.trending_up, color: Color(0xFF0284C7), size: 20),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                MoneyFormatter.formatPoisha(metrics.netProfitMinor, isBengali: true),
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                  color: metrics.netProfitMinor >= 0 ? const Color(0xFF0284C7) : const Color(0xFFDC2626),
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'সকল ব্যয় বাদে অর্জিত প্রকৃত লাভ',
                style: TextStyle(color: Color(0xFF0284C7), fontSize: 11),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 2-Column KPI Cards Grid
        Row(
          children: [
            Expanded(
              child: ReportKpiCard(
                title: 'মোট রাজস্ব / বিক্রি',
                amountMinor: metrics.totalRevenueMinor,
                subtitle: 'বিক্রি ও সেবা আয়',
                valueColor: const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ReportKpiCard(
                title: 'মোট লাভ (Gross)',
                amountMinor: metrics.grossProfitMinor,
                subtitle: 'রাজস্ব - পণ্যের ক্রয়মূল্য',
                valueColor: metrics.grossProfitMinor >= 0 ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: ReportKpiCard(
                title: 'পরিচালন ব্যয় (Expenses)',
                amountMinor: metrics.totalExpensesMinor,
                subtitle: 'দোকান ভাড়া, বেতন ইত্যাদি',
                valueColor: const Color(0xFFDC2626),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ReportKpiCard(
                title: 'হাতে নগদ টাকা (Cash)',
                amountMinor: metrics.cashBalanceMinor,
                subtitle: 'ড্রয়ার ও ক্যাশবাক্স উদ্বৃত্ত',
                valueColor: const Color(0xFF0F172A),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: ReportKpiCard(
                title: 'গ্রাহক বাকি (Due)',
                amountMinor: metrics.receivablesDueMinor,
                subtitle: 'ডিজিটাল খাতা পাওনা',
                valueColor: const Color(0xFFD97706),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ReportKpiCard(
                title: 'মহাজন দেনা (Payable)',
                amountMinor: metrics.payablesDueMinor,
                subtitle: 'সাপ্লায়ার দেনা বাকি',
                valueColor: const Color(0xFFDC2626),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: ReportKpiCard(
                title: 'স্টক মূল্যায়ন (Inventory)',
                amountMinor: metrics.inventoryValuationMinor,
                subtitle: 'ক্রয়মূল্যে মোট স্টক সম্পদ',
                valueColor: const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: ReportKpiCard(
                title: 'নিট সম্পদ (Equity)',
                amountMinor: metrics.netWorthMinor,
                subtitle: 'মোট সম্পদ - মোট দায়',
                valueColor: const Color(0xFF16A34A),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),

        Row(
          children: [
            Expanded(
              child: ReportKpiCard(
                title: 'আজকের বিক্রি',
                amountMinor: metrics.todaySalesMinor,
                subtitle: 'ইনভয়েস: ${metrics.todaySalesCount} টি',
                valueColor: const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'কম মজুত পণ্য',
                      style: TextStyle(color: Color(0xFF64748B), fontWeight: FontWeight.w600, fontSize: 12),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${_controller.dashboard?.lowStockAlerts.length ?? 0} টি',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: (_controller.dashboard?.lowStockAlerts.length ?? 0) > 0
                            ? const Color(0xFFEA580C)
                            : const Color(0xFF16A34A),
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text('রিঅর্ডার প্রয়োজন', style: TextStyle(fontSize: 11, color: Color(0xFF94A3B8))),
                  ],
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  // 2. PROFIT & LOSS TAB
  Widget _buildProfitLossTab() {
    final pl = _controller.profitLoss;
    if (pl == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildSectionHeader('১. রাজস্ব ও বিক্রয় আয় (Revenue)'),
        ...pl.revenueAccounts.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildTotalRow('মোট রাজস্ব', pl.totalRevenueMinor, isPositive: true),
        const SizedBox(height: 16),

        _buildSectionHeader('২. বিক্রিত পণ্যের প্রত্যক্ষ ব্যয় (COGS)'),
        ...pl.cogsAccounts.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildTotalRow('মোট বিক্রিত পণ্যের ব্যয়', pl.totalCogsMinor, isPositive: false),
        const SizedBox(height: 16),

        // Gross Profit Row
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFFF0FDF4),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFF86EFAC)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('মোট লাভ (Gross Profit)', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF166534))),
              Text(
                MoneyFormatter.formatPoisha(pl.grossProfitMinor, isBengali: true),
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: Color(0xFF166534)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        _buildSectionHeader('৩. পরিচালন ব্যয় (Operating Expenses)'),
        ...pl.expenseAccounts.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildTotalRow('মোট পরিচালন খরচ', pl.totalExpensesMinor, isPositive: false),
        const SizedBox(height: 16),

        // Net Profit Final Box
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: pl.netProfitMinor >= 0 ? const Color(0xFFF0F9FF) : const Color(0xFFFEF2F2),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: pl.netProfitMinor >= 0 ? const Color(0xFF38BDF8) : const Color(0xFFF87171),
              width: 1.5,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'চূড়ান্ত নিট মুনাফা (Net Profit)',
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 14,
                      color: pl.netProfitMinor >= 0 ? const Color(0xFF0369A1) : const Color(0xFF991B1B),
                    ),
                  ),
                  const Text('সকল খরচ বাদে প্রকৃত লাভ', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                ],
              ),
              Text(
                MoneyFormatter.formatPoisha(pl.netProfitMinor, isBengali: true),
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 18,
                  color: pl.netProfitMinor >= 0 ? const Color(0xFF0284C7) : const Color(0xFFDC2626),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // 3. BALANCE SHEET TAB
  Widget _buildBalanceSheetTab() {
    final bs = _controller.balanceSheet;
    if (bs == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildSectionHeader('১. মোট সম্পদ (Assets)'),
        ...bs.currentAssets.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        ...bs.nonCurrentAssets.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildTotalRow('মোট সম্পদ (Total Assets)', bs.totalAssetsMinor, isPositive: true),
        const SizedBox(height: 16),

        _buildSectionHeader('২. মোট দায় (Liabilities)'),
        ...bs.currentLiabilities.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        ...bs.nonCurrentLiabilities.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildTotalRow('মোট দায় (Total Liabilities)', bs.totalLiabilitiesMinor, isPositive: false),
        const SizedBox(height: 16),

        _buildSectionHeader('৩. মালিকানা স্বত্ব (Equity)'),
        ...bs.equityAccounts.map((a) => _buildAccountRow(a.accountName, a.amountMinor)),
        _buildAccountRow('চলতি সময়ের নিট লাভ (P&L)', bs.currentPeriodEarningsMinor),
        _buildTotalRow('মোট মালিকানা স্বত্ব', bs.totalEquityMinor, isPositive: true),
        const SizedBox(height: 16),

        // Accounting Equation Banner
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: bs.isBalanced ? const Color(0xFFF0FDF4) : const Color(0xFFFEF2F2),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: bs.isBalanced ? const Color(0xFF86EFAC) : const Color(0xFFF87171),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                bs.isBalanced
                    ? 'আর্থিক সমীকরণ সঠিক: সম্পদ = দায় + মূলধন'
                    : 'অসমতা সনাক্ত হয়েছে',
                style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                  color: bs.isBalanced ? const Color(0xFF166534) : const Color(0xFF991B1B),
                ),
              ),
              Text(
                bs.isBalanced ? '✓ ১০০% সমতা' : 'Discrepancy',
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 12,
                  color: bs.isBalanced ? const Color(0xFF166534) : const Color(0xFFDC2626),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // 4. CASH FLOW TAB
  Widget _buildCashFlowTab() {
    final cf = _controller.cashFlow;
    if (cf == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Opening cash
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFFCBD5E1)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('প্রারম্ভিক নগদ (Opening Cash)', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF0F172A))),
                  Text('পিরিয়ডের শুরুর নগদ উদ্বৃত্ত', style: TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                ],
              ),
              Text(
                MoneyFormatter.formatPoisha(cf.openingCashMinor, isBengali: true),
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: Color(0xFF0F172A)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        _buildSectionHeader('নগদ অন্তর্প্রবাহ (Cash Inflows)'),
        ...cf.inflowCategories.map((c) => _buildAccountRow(c.category, c.amountMinor)),
        _buildTotalRow('মোট অন্তর্প্রবাহ', cf.totalInflowMinor, isPositive: true),
        const SizedBox(height: 16),

        _buildSectionHeader('নগদ বহিঃপ্রবাহ (Cash Outflows)'),
        ...cf.outflowCategories.map((c) => _buildAccountRow(c.category, c.amountMinor)),
        _buildTotalRow('মোট বহিঃপ্রবাহ', cf.totalOutflowMinor, isPositive: false),
        const SizedBox(height: 16),

        // Net movement & closing cash
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFF0F9FF),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFF16C2FF)),
          ),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('নিট নগদ পরিবর্তন', style: TextStyle(fontWeight: FontWeight.w600, color: Color(0xFF0369A1))),
                  Text(
                    MoneyFormatter.formatPoisha(cf.netCashMovementMinor, isBengali: true),
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      color: cf.netCashMovementMinor >= 0 ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                    ),
                  ),
                ],
              ),
              const Divider(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('সমাপনী নগদ ব্যালেন্স (Ending Cash)', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: Color(0xFF0F172A))),
                  Text(
                    MoneyFormatter.formatPoisha(cf.closingCashMinor, isBengali: true),
                    style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18, color: Color(0xFF0284C7)),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  // 5. AGING TAB
  Widget _buildAgingTab() {
    final rec = _controller.receivables;
    final pay = _controller.payables;

    if (rec == null && pay == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (rec != null) ...[
          _buildSectionHeader('গ্রাহকদের বকেয়া (Receivables Aging)'),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildAgingSummaryRow('চলতি (Current)', rec.aging.currentMinor),
                _buildAgingSummaryRow('১ - ৩০ দিন', rec.aging.days1To30Minor),
                _buildAgingSummaryRow('৩১ - ৬০ দিন', rec.aging.days31To60Minor),
                _buildAgingSummaryRow('৬১ - ৯০ দিন', rec.aging.days61To90Minor),
                _buildAgingSummaryRow('৯০+ দিন (ওভারডিউ)', rec.aging.days90PlusMinor, isCritical: true),
                const Divider(),
                _buildTotalRow('মোট গ্রাহক বকেয়া', rec.totalReceivableMinor, isPositive: true),
              ],
            ),
          ),
          const SizedBox(height: 12),
          ...rec.customers.map((c) => _buildContactDueTile(c.displayName, c.phone, c.receivableDueMinor, isReceivable: true)),
        ],
        const SizedBox(height: 20),

        if (pay != null) ...[
          _buildSectionHeader('মহাজন দেনা (Supplier Payables)'),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Column(
              children: [
                _buildAgingSummaryRow('চলতি (Current)', pay.aging.currentMinor),
                _buildAgingSummaryRow('১ - ৩০ দিন', pay.aging.days1To30Minor),
                _buildAgingSummaryRow('৩১ - ৬০ দিন', pay.aging.days31To60Minor),
                _buildAgingSummaryRow('৬১ - ৯০ দিন', pay.aging.days61To90Minor),
                _buildAgingSummaryRow('৯০+ দিন (ওভারডিউ)', pay.aging.days90PlusMinor, isCritical: true),
                const Divider(),
                _buildTotalRow('মোট মহাজন দেনা', pay.totalPayableMinor, isPositive: false),
              ],
            ),
          ),
          const SizedBox(height: 12),
          ...pay.suppliers.map((s) => _buildContactDueTile(s.displayName, s.phone, s.payableDueMinor, isReceivable: false)),
        ],
      ],
    );
  }

  // 6. TRIAL BALANCE TAB
  Widget _buildTrialBalanceTab() {
    final tb = _controller.trialBalance;
    if (tb == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: const BoxDecoration(
                  color: Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.vertical(top: Radius.circular(11)),
                ),
                child: const Row(
                  children: [
                    Expanded(flex: 3, child: Text('হিসাবের নাম', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: Color(0xFF475569)))),
                    Expanded(flex: 2, child: Text('ডেবিট', textAlign: TextAlign.right, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: Color(0xFF475569)))),
                    Expanded(flex: 2, child: Text('ক্রেডিট', textAlign: TextAlign.right, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: Color(0xFF475569)))),
                  ],
                ),
              ),
              ...tb.entries.map((e) => Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    child: Row(
                      children: [
                        Expanded(
                          flex: 3,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(e.accountName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
                              Text(e.accountCode, style: const TextStyle(fontSize: 10, color: Color(0xFF94A3B8))),
                            ],
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: Text(
                            e.debitBalance > 0 ? MoneyFormatter.formatPoisha(e.debitBalance, isBengali: true) : '-',
                            textAlign: TextAlign.right,
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12),
                          ),
                        ),
                        Expanded(
                          flex: 2,
                          child: Text(
                            e.creditBalance > 0 ? MoneyFormatter.formatPoisha(e.creditBalance, isBengali: true) : '-',
                            textAlign: TextAlign.right,
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                  )),
              const Divider(height: 1),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: [
                    const Expanded(flex: 3, child: Text('সর্বমোট', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0F172A)))),
                    Expanded(
                      flex: 2,
                      child: Text(
                        MoneyFormatter.formatPoisha(tb.totalDebit, isBengali: true),
                        textAlign: TextAlign.right,
                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0F172A)),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        MoneyFormatter.formatPoisha(tb.totalCredit, isBengali: true),
                        textAlign: TextAlign.right,
                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF0F172A)),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: tb.isBalanced ? const Color(0xFFF0FDF4) : const Color(0xFFFEF2F2),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: tb.isBalanced ? const Color(0xFF86EFAC) : const Color(0xFFF87171)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                tb.isBalanced ? '✓ ট্রায়াল ব্যালেন্স ১০০% নিখুঁত ও সমতাপূর্ণ' : 'অসমতা রয়েছে',
                style: TextStyle(fontWeight: FontWeight.w700, color: tb.isBalanced ? const Color(0xFF166534) : const Color(0xFF991B1B)),
              ),
              Text(
                tb.isBalanced ? 'PASSED' : 'DISCREPANCY',
                style: TextStyle(fontWeight: FontWeight.w800, color: tb.isBalanced ? const Color(0xFF166534) : const Color(0xFFDC2626)),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // 7. RECONCILIATION TAB (7 INTEGRITY CHECKS)
  Widget _buildReconciliationTab() {
    final recon = _controller.reconciliation;
    if (recon == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF16C2FF)));
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildSectionHeader('৭টি স্বয়ংক্রিয় হিসাব নিরীক্ষা ও সমতা'),
        const SizedBox(height: 8),
        ...recon.checks.asMap().entries.map((entry) {
          final idx = entry.key + 1;
          final chk = entry.value;
          final passed = chk.isMatched;

          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: passed ? Colors.white : const Color(0xFFFEF2F2),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: passed ? const Color(0xFFE2E8F0) : const Color(0xFFFCA5A5)),
            ),
            child: Row(
              children: [
                Icon(
                  passed ? Icons.check_circle : Icons.cancel,
                  color: passed ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                  size: 22,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '$idx. ${chk.checkName}',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: Color(0xFF0F172A)),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        chk.description.isNotEmpty ? chk.description : 'সম্পূর্ণ সংগতিপূর্ণ',
                        style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: passed ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    passed ? 'PASSED' : 'DISCREPANCY',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      color: passed ? const Color(0xFF15803D) : const Color(0xFFDC2626),
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }

  // Helper UI Builders
  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Text(
        title,
        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Color(0xFF0F172A)),
      ),
    );
  }

  Widget _buildAccountRow(String name, int amountMinor) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: Color(0xFFF1F5F9))),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(child: Text(name, style: const TextStyle(fontSize: 13, color: Color(0xFF334155)))),
          Text(
            MoneyFormatter.formatPoisha(amountMinor, isBengali: true),
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF0F172A)),
          ),
        ],
      ),
    );
  }

  Widget _buildTotalRow(String label, int amountMinor, {required bool isPositive}) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
      decoration: const BoxDecoration(
        color: Color(0xFFF8FAFC),
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(8)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: Color(0xFF0F172A))),
          Text(
            MoneyFormatter.formatPoisha(amountMinor, isBengali: true),
            style: TextStyle(
              fontWeight: FontWeight.w800,
              fontSize: 14,
              color: isPositive ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAgingSummaryRow(String label, int amountMinor, {bool isCritical = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: isCritical ? const Color(0xFFDC2626) : const Color(0xFF475569))),
          Text(
            MoneyFormatter.formatPoisha(amountMinor, isBengali: true),
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: isCritical ? const Color(0xFFDC2626) : const Color(0xFF0F172A)),
          ),
        ],
      ),
    );
  }

  Widget _buildContactDueTile(String name, String? phone, int amountMinor, {required bool isReceivable}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: Color(0xFF0F172A))),
              if (phone != null && phone.isNotEmpty)
                Text(phone, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
            ],
          ),
          Text(
            MoneyFormatter.formatPoisha(amountMinor, isBengali: true),
            style: TextStyle(
              fontWeight: FontWeight.w800,
              fontSize: 13,
              color: isReceivable ? const Color(0xFFD97706) : const Color(0xFFDC2626),
            ),
          ),
        ],
      ),
    );
  }
}
