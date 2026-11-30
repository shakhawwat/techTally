import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../business/controllers/business_controller.dart';
import '../controllers/cashbox_controller.dart';
import '../widgets/cash_summary_card.dart';
import '../widgets/cash_transaction_tile.dart';
import '../widgets/cash_action_forms.dart';

class CashboxOverviewScreen extends StatefulWidget {
  final VoidCallback? onSwitchBusiness;

  const CashboxOverviewScreen({
    super.key,
    this.onSwitchBusiness,
  });

  @override
  State<CashboxOverviewScreen> createState() => _CashboxOverviewScreenState();
}

class _CashboxOverviewScreenState extends State<CashboxOverviewScreen> {
  final CashboxController _controller = CashboxController();
  final BusinessController _businessController = BusinessController();
  final LocaleController _localeController = LocaleController();

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final activeBiz = _businessController.activeBusiness;
    if (activeBiz != null) {
      await _controller.loadCashboxData(activeBiz.id);
      if (mounted) setState(() {});
    }
  }

  String _formatTk(int poisha) {
    return '৳${(poisha / 100).toStringAsFixed(2)}';
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';
    final summary = _controller.summary;
    final activeSession = summary?.activeSession;
    final isSessionOpen = activeSession != null;

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        if (_controller.isLoading && summary == null) {
          return const Center(child: CircularProgressIndicator());
        }

        return RefreshIndicator(
          onRefresh: () async {
            final activeBiz = _businessController.activeBusiness;
            if (activeBiz != null) {
              await _controller.loadCashboxData(activeBiz.id, force: true);
            }
          },
          child: CustomScrollView(
            slivers: [
              // Header title
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                isBn ? 'ক্যাশবক্স' : 'Cashbox',
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: AppConstants.textPrimary,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: isSessionOpen
                                      ? Colors.green.shade50
                                      : Colors.grey.shade100,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: isSessionOpen
                                        ? Colors.green.shade200
                                        : Colors.grey.shade300,
                                  ),
                                ),
                                child: Text(
                                  isSessionOpen
                                      ? (isBn ? 'সেশন চালু' : 'Session Open')
                                      : (isBn ? 'সেশন বন্ধ' : 'Session Closed'),
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                    color: isSessionOpen
                                        ? Colors.green.shade700
                                        : Colors.grey.shade600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            isBn ? 'আপনার ব্যবসার নগদ টাকার হিসাব' : 'Daily cash & drawer balance',
                            style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                          ),
                        ],
                      ),
                      IconButton(
                        icon: const Icon(Icons.refresh),
                        onPressed: () {
                          final activeBiz = _businessController.activeBusiness;
                          if (activeBiz != null) {
                            _controller.loadCashboxData(activeBiz.id, force: true);
                          }
                        },
                      ),
                    ],
                  ),
                ),
              ),

              // Shift Banner if open
              if (isSessionOpen)
                SliverToBoxAdapter(
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.blue.shade50,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.blue.shade200),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isBn
                                  ? 'সেশন #${activeSession.sessionNumber} চলমান'
                                  : 'Session #${activeSession.sessionNumber} Active',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                            Text(
                              '${isBn ? "সকালের ক্যাশ" : "Opening"}: ${_formatTk(activeSession.openingCountedPoisha)}',
                              style: TextStyle(fontSize: 11, color: Colors.grey.shade700),
                            ),
                          ],
                        ),
                        TextButton(
                          onPressed: () => CashActionForms.showSessionSheet(
                            context,
                            isBengali: isBn,
                            controller: _controller,
                          ),
                          child: Text(
                            isBn ? 'হিসাব বন্ধ করুন' : 'Close Day',
                            style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.orange),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

              // 4 Summary Cards Grid
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                sliver: SliverGrid.count(
                  crossAxisCount: 2,
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.45,
                  children: [
                    CashSummaryCard(
                      title: isBn ? 'বর্তমান নগদ' : 'Current Cash',
                      amountFormatted: _formatTk(summary?.currentCashBalancePoisha ?? 0),
                      subtitle: isBn ? 'লেজার অ্যাকাউন্ট ১০০০' : 'GL Cash Account 1000',
                      type: 'balance',
                    ),
                    CashSummaryCard(
                      title: isBn ? 'আজকের জমা' : "Today's Inflow",
                      amountFormatted: _formatTk(summary?.todayInflowPoisha ?? 0),
                      subtitle: isBn ? 'বিক্রি ও কালেকশন' : 'Sales & Collections',
                      type: 'inflow',
                    ),
                    CashSummaryCard(
                      title: isBn ? 'আজকের খরচ' : "Today's Outflow",
                      amountFormatted: _formatTk(summary?.todayOutflowPoisha ?? 0),
                      subtitle: isBn ? 'পেটি ক্যাশ ও পেমেন্ট' : 'Expenses & Payments',
                      type: 'outflow',
                    ),
                    CashSummaryCard(
                      title: isBn ? 'আজকের নিট' : "Today's Net",
                      amountFormatted: _formatTk(summary?.todayNetCashflowPoisha ?? 0),
                      subtitle: isBn ? 'জমা - খরচ' : 'Net Flow',
                      type: 'net',
                    ),
                  ],
                ),
              ),

              // Quick Actions Bar
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          key: const Key('btn-cash-in'),
                          icon: const Icon(Icons.arrow_downward, size: 16),
                          label: Text(isBn ? 'টাকা জমা' : 'Cash In'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.green.shade600,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () => CashActionForms.showCashInSheet(
                            context,
                            isBengali: isBn,
                            controller: _controller,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: ElevatedButton.icon(
                          key: const Key('btn-cash-out'),
                          icon: const Icon(Icons.arrow_upward, size: 16),
                          label: Text(isBn ? 'টাকা খরচ' : 'Cash Out'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.red.shade600,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () => CashActionForms.showCashOutSheet(
                            context,
                            isBengali: isBn,
                            controller: _controller,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        key: const Key('btn-cash-session'),
                        icon: Icon(isSessionOpen ? Icons.lock : Icons.lock_open, size: 20),
                        style: IconButton.styleFrom(
                          backgroundColor: isSessionOpen ? Colors.orange.shade700 : AppConstants.primaryColor,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () => CashActionForms.showSessionSheet(
                          context,
                          isBengali: isBn,
                          controller: _controller,
                        ),
                        tooltip: isSessionOpen
                            ? (isBn ? 'দিনের হিসাব বন্ধ' : 'Close Session')
                            : (isBn ? 'দিনের হিসাব শুরু' : 'Open Session'),
                      ),
                    ],
                  ),
                ),
              ),

              // Transaction filter chips
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                  child: Row(
                    children: [
                      Text(
                        isBn ? 'লেনদেন' : 'Transactions',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                      ),
                      const Spacer(),
                      ChoiceChip(
                        label: Text(isBn ? 'সব' : 'All'),
                        selected: _controller.selectedFilter == 'ALL',
                        onSelected: (_) => _controller.setFilter('ALL'),
                      ),
                      const SizedBox(width: 4),
                      ChoiceChip(
                        label: Text(isBn ? 'জমা' : 'In'),
                        selected: _controller.selectedFilter == 'INFLOW',
                        onSelected: (_) => _controller.setFilter('INFLOW'),
                      ),
                      const SizedBox(width: 4),
                      ChoiceChip(
                        label: Text(isBn ? 'খরচ' : 'Out'),
                        selected: _controller.selectedFilter == 'OUTFLOW',
                        onSelected: (_) => _controller.setFilter('OUTFLOW'),
                      ),
                    ],
                  ),
                ),
              ),

              // Transactions List
              if (_controller.filteredTransactions.isEmpty)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 20),
                    child: Center(
                      child: Column(
                        children: [
                          Icon(Icons.receipt_long, size: 48, color: Colors.grey.shade400),
                          const SizedBox(height: 8),
                          Text(
                            isBn ? 'কোনো লেনদেন রেকর্ড নেই' : 'No transactions recorded',
                            style: TextStyle(color: Colors.grey.shade600, fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                    ),
                  ),
                )
              else
                SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final tx = _controller.filteredTransactions[index];
                      return CashTransactionTile(
                        transaction: tx,
                        isBengali: isBn,
                        onReverse: () async {
                          final confirm = await showDialog<bool>(
                            context: context,
                            builder: (ctx) => AlertDialog(
                              title: Text(isBn ? 'লেনদেন বাতিল করবেন?' : 'Reverse transaction?'),
                              content: Text(isBn
                                  ? 'এটি একটি সমন্বয়মূলক বিপরীত জার্নাল এন্ট্রি তৈরি করবে।'
                                  : 'This will post a compensating reversal journal.'),
                              actions: [
                                TextButton(
                                  onPressed: () => Navigator.of(ctx).pop(false),
                                  child: Text(isBn ? 'না' : 'Cancel'),
                                ),
                                TextButton(
                                  onPressed: () => Navigator.of(ctx).pop(true),
                                  child: Text(isBn ? 'হ্যাঁ, বাতিল করুন' : 'Confirm'),
                                ),
                              ],
                            ),
                          );
                          if (confirm == true) {
                            await _controller.reverseTransaction(
                              voucherId: tx.id,
                              reason: 'Reversed via mobile app',
                            );
                          }
                        },
                      );
                    },
                    childCount: _controller.filteredTransactions.length,
                  ),
                ),
              const SliverToBoxAdapter(child: SizedBox(height: 24)),
            ],
          ),
        );
      },
    );
  }
}
