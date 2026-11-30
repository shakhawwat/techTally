import 'package:flutter/material.dart';
import '../../../core/offline/offline_status_indicator.dart';
import '../../../core/offline/financial_guard.dart';
import '../controllers/inventory_controller.dart';
import '../widgets/inventory_summary_card.dart';
import '../widgets/product_list_tile.dart';
import '../widgets/stock_movement_tile.dart';
import '../widgets/inventory_action_forms.dart';

class InventoryOverviewScreen extends StatefulWidget {
  final String businessId;

  const InventoryOverviewScreen({
    super.key,
    required this.businessId,
  });

  @override
  State<InventoryOverviewScreen> createState() => _InventoryOverviewScreenState();
}

class _InventoryOverviewScreenState extends State<InventoryOverviewScreen>
    with SingleTickerProviderStateMixin {
  late final InventoryController _controller;
  late final TabController _tabController;
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller = InventoryController();
    _tabController = TabController(length: 2, vsync: this);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.loadInventoryData(widget.businessId);
    });
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _showMovementsBottomSheet([String? productId]) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        height: MediaQuery.of(ctx).size.height * 0.75,
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        ),
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'স্টক মুভমেন্ট হিস্ট্রি',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.pop(ctx),
                ),
              ],
            ),
            const Divider(color: Color(0xFFE2E8F0)),
            Expanded(
              child: AnimatedBuilder(
                animation: _controller,
                builder: (ctx, _) {
                  final list = productId != null
                      ? _controller.movements.where((m) => m.productId == productId).toList()
                      : _controller.movements;

                  if (list.isEmpty) {
                    return const Center(
                      child: Text(
                        'কোনো স্টক মুভমেন্ট রেকর্ড পাওয়া যায়নি',
                        style: TextStyle(color: Color(0xFF64748B), fontSize: 13),
                      ),
                    );
                  }

                  return ListView.builder(
                    itemCount: list.length,
                    itemBuilder: (ctx, idx) => StockMovementTile(
                      movement: list[idx],
                      onReverse: (id) async {
                        final ok = await _controller.reverseMovement(id, 'User initiated correction');
                        if (ok && mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('মুভমেন্ট সফলভাবে রিভার্স করা হয়েছে')),
                          );
                        }
                      },
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text(
          'স্টক হিসাব',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w800,
            color: Color(0xFF0F172A),
          ),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
        actions: [
          IconButton(
            icon: const Icon(Icons.history_rounded, color: Color(0xFF0F172A)),
            tooltip: 'মুভমেন্ট হিস্ট্রি',
            onPressed: () => _showMovementsBottomSheet(),
          ),
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: Color(0xFF0F172A)),
            tooltip: 'রিফ্রেশ',
            onPressed: () => _controller.loadInventoryData(widget.businessId, force: true),
          ),
        ],
      ),
      body: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) {
          return RefreshIndicator(
            color: const Color(0xFF16C2FF),
            onRefresh: () => _controller.loadInventoryData(widget.businessId, force: true),
            child: SingleChildScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 0. Offline Status Banner
                  OfflineStatusIndicator(
                    lastSyncAt: _controller.lastSyncAt,
                    onRefresh: () => _controller.loadInventoryData(widget.businessId, force: true),
                  ),
                  const SizedBox(height: 8),

                  // 1. KPI Summary Cards
                  InventorySummaryCard(
                    summary: _controller.summary,
                    isLoading: _controller.isLoadingSummary,
                    onRefresh: () => _controller.loadInventoryData(widget.businessId, force: true),
                  ),
                  const SizedBox(height: 16),

                  // 2. Action Buttons
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () {
                            if (!FinancialGuard.canMutate(context: context)) return;
                            InventoryActionForms.showAddProductSheet(
                              context,
                              controller: _controller,
                            );
                          },
                          icon: const Icon(Icons.add, size: 18, color: Colors.white),
                          label: const Text('নতুন পণ্য', style: TextStyle(fontWeight: FontWeight.w700, color: Colors.white)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF16C2FF),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () {
                            if (!FinancialGuard.canMutate(context: context)) return;
                            InventoryActionForms.showOpeningStockSheet(
                              context,
                              controller: _controller,
                            );
                          },
                          icon: const Icon(Icons.input_rounded, size: 16, color: Color(0xFF10B981)),
                          label: const Text('প্রারম্ভিক স্টক', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF10B981))),
                          style: OutlinedButton.styleFrom(
                            side: const BorderSide(color: Color(0xFF10B981)),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => InventoryActionForms.showAdjustmentSheet(
                            context,
                            controller: _controller,
                          ),
                          icon: const Icon(Icons.tune_rounded, size: 16, color: Color(0xFF7C3AED)),
                          label: const Text('সমন্বয়', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF7C3AED))),
                          style: OutlinedButton.styleFrom(
                            side: const BorderSide(color: Color(0xFF7C3AED)),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // 3. Search and Filter Bar
                  Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(
                      children: [
                        const Icon(Icons.search, size: 20, color: Color(0xFF94A3B8)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: _searchCtrl,
                            decoration: const InputDecoration(
                              hintText: 'পণ্য, SKU বা বারকোড খুঁজুন...',
                              border: InputBorder.none,
                              hintStyle: TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
                            ),
                            onChanged: _controller.setSearchQuery,
                          ),
                        ),
                        if (_searchCtrl.text.isNotEmpty)
                          IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              _controller.setSearchQuery('');
                            },
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Filter Chips (All, Low Stock, Out of Stock)
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        ChoiceChip(
                          label: const Text('সব পণ্য'),
                          selected: _controller.statusFilter == 'ALL',
                          onSelected: (_) => _controller.setStatusFilter('ALL'),
                          selectedColor: const Color(0xFF16C2FF).withValues(alpha: 0.15),
                          labelStyle: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _controller.statusFilter == 'ALL' ? const Color(0xFF0284C7) : const Color(0xFF64748B),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ChoiceChip(
                          label: const Text('কম স্টক'),
                          selected: _controller.statusFilter == 'LOW_STOCK',
                          onSelected: (_) => _controller.setStatusFilter('LOW_STOCK'),
                          selectedColor: const Color(0xFFF59E0B).withValues(alpha: 0.15),
                          labelStyle: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _controller.statusFilter == 'LOW_STOCK' ? const Color(0xFFD97706) : const Color(0xFF64748B),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ChoiceChip(
                          label: const Text('স্টক শেষ'),
                          selected: _controller.statusFilter == 'OUT_OF_STOCK',
                          onSelected: (_) => _controller.setStatusFilter('OUT_OF_STOCK'),
                          selectedColor: const Color(0xFFEF4444).withValues(alpha: 0.15),
                          labelStyle: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _controller.statusFilter == 'OUT_OF_STOCK' ? const Color(0xFFDC2626) : const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),

                  // 4. Products List
                  if (_controller.isLoadingProducts && _controller.products.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 40),
                      child: Center(
                        child: CircularProgressIndicator(color: Color(0xFF16C2FF)),
                      ),
                    )
                  else if (_controller.filteredProducts.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Column(
                        children: [
                          const Text('📦', style: TextStyle(fontSize: 40)),
                          const SizedBox(height: 12),
                          const Text(
                            'কোনো পণ্য পাওয়া যায়নি',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF0F172A),
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'নতুন পণ্য যোগ করে স্টক ট্র্যাকিং শুরু করুন',
                            style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton(
                            onPressed: () => InventoryActionForms.showAddProductSheet(
                              context,
                              controller: _controller,
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF16C2FF),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            ),
                            child: const Text('প্রথম পণ্য যোগ করুন', style: TextStyle(color: Colors.white)),
                          ),
                        ],
                      ),
                    )
                  else
                    ListView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: _controller.filteredProducts.length,
                      itemBuilder: (context, idx) {
                        final product = _controller.filteredProducts[idx];
                        return ProductListTile(
                          product: product,
                          onAdjustStock: () => InventoryActionForms.showAdjustmentSheet(
                            context,
                            controller: _controller,
                            preselectedProductId: product.id,
                          ),
                          onViewMovements: () => _showMovementsBottomSheet(product.id),
                        );
                      },
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
