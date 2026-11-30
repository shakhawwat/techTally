import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/offline/offline_status_indicator.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/pos_controller.dart';
import '../widgets/pos_product_card.dart';
import 'pos_cart_screen.dart';
import 'pos_sales_history_screen.dart';
import 'pos_reports_screen.dart';
import 'pos_session_screen.dart';

class PosOverviewScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosOverviewScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosOverviewScreen> createState() => _PosOverviewScreenState();
}

class _PosOverviewScreenState extends State<PosOverviewScreen> {
  final PosController _controller = PosController();
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onControllerUpdate);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.loadProducts(widget.businessId);
      _controller.loadSummary(widget.businessId);
      _controller.loadSessionAndTerminals(widget.businessId);
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onControllerUpdate);
    _searchController.dispose();
    super.dispose();
  }

  void _onControllerUpdate() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final summary = _controller.summary;
    final products = _controller.filteredProducts;
    final cartCount = _controller.cartItemsCount;
    final cartTotal = _controller.cartGrandTotalMinor;
    final activeSession = _controller.activeSession;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              isBn ? 'পয়েন্ট অব সেল (POS)' : 'Point of Sale (POS)',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            Text(
              widget.businessName,
              style: const TextStyle(fontSize: 11, color: Colors.white70),
            ),
          ],
        ),
        actions: [
          // Shift Session Status Pill
          TextButton.icon(
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => PosSessionScreen(
                    businessId: widget.businessId,
                    businessName: widget.businessName,
                  ),
                ),
              );
            },
            icon: Icon(
              activeSession != null ? Icons.circle : Icons.circle_outlined,
              size: 10,
              color: activeSession != null ? Colors.greenAccent : Colors.amberAccent,
            ),
            label: Text(
              activeSession != null
                  ? (isBn ? 'শিফট সক্রিয়' : 'Shift Active')
                  : (isBn ? 'শিফট শুরু' : 'Shift Closed'),
              style: const TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.history),
            tooltip: isBn ? 'বিক্রয় ইতিহাস' : 'Sales History',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => PosSalesHistoryScreen(
                    businessId: widget.businessId,
                    businessName: widget.businessName,
                  ),
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.bar_chart),
            tooltip: isBn ? 'দৈনিক রিপোর্ট' : 'Daily Reports',
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => PosReportsScreen(
                    businessId: widget.businessId,
                    businessName: widget.businessName,
                  ),
                ),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await _controller.loadProducts(widget.businessId);
          await _controller.loadSummary(widget.businessId);
          await _controller.loadSessionAndTerminals(widget.businessId);
        },
        child: Column(
          children: [
            // Offline Status Banner
            OfflineStatusIndicator(
              onRefresh: () async {
                await _controller.loadProducts(widget.businessId);
                await _controller.loadSummary(widget.businessId);
                await _controller.loadSessionAndTerminals(widget.businessId);
              },
            ),
            // KPI Summary Row
            Container(
              color: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(
                children: [
                  Expanded(
                    child: _buildMetricTile(
                      isBn ? 'আজকের বিক্রি' : "Today's Sales",
                      MoneyFormatter.formatPoisha(summary?.todayTotalSalesMinor ?? 0, isBengali: isBn),
                      const Color(0xFF0284C7),
                    ),
                  ),
                  Container(width: 1, height: 32, color: Colors.grey.shade200),
                  Expanded(
                    child: _buildMetricTile(
                      isBn ? 'লেনদেন' : 'Count',
                      '${summary?.todaySalesCount ?? 0}',
                      const Color(0xFF7C3AED),
                    ),
                  ),
                  Container(width: 1, height: 32, color: Colors.grey.shade200),
                  Expanded(
                    child: _buildMetricTile(
                      isBn ? 'নগদ বিক্রি' : 'Cash Sales',
                      MoneyFormatter.formatPoisha(summary?.todayCashSalesMinor ?? 0, isBengali: isBn),
                      const Color(0xFF059669),
                    ),
                  ),
                  Container(width: 1, height: 32, color: Colors.grey.shade200),
                  Expanded(
                    child: _buildMetricTile(
                      isBn ? 'বাকি বিক্রি' : 'Credit Sales',
                      MoneyFormatter.formatPoisha(summary?.todayCreditSalesMinor ?? 0, isBengali: isBn),
                      const Color(0xFFD97706),
                    ),
                  ),
                ],
              ),
            ),

            // Product Search Bar
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
              child: TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: isBn
                      ? 'পণ্য খুঁজুন (নাম, SKU, বারকোড)...'
                      : 'Search by name, SKU or barcode...',
                  prefixIcon: const Icon(Icons.search, size: 20),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear, size: 18),
                          onPressed: () {
                            _searchController.clear();
                            _controller.setProductSearchQuery('');
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: Colors.white,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: BorderSide(color: Colors.grey.shade300),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: BorderSide(color: Colors.grey.shade300),
                  ),
                ),
                onChanged: (val) {
                  _controller.setProductSearchQuery(val);
                },
              ),
            ),

            // Product Grid
            Expanded(
              child: _controller.isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : products.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.inventory_2_outlined, size: 48, color: Colors.grey.shade400),
                              const SizedBox(height: 8),
                              Text(
                                isBn ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found',
                                style: TextStyle(color: Colors.grey.shade600, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                        )
                      : GridView.builder(
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 80),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            childAspectRatio: 0.85,
                            crossAxisSpacing: 10,
                            mainAxisSpacing: 10,
                          ),
                          itemCount: products.length,
                          itemBuilder: (context, index) {
                            final prod = products[index];
                            return PosProductCard(
                              product: prod,
                              isBengali: isBn,
                              onAdd: () {
                                final added = _controller.addToCart(prod);
                                if (!added) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        isBn ? 'স্টকের বেশি বিক্রি সম্ভব নয়' : 'Cannot exceed stock',
                                      ),
                                      duration: const Duration(seconds: 1),
                                    ),
                                  );
                                }
                              },
                            );
                          },
                        ),
            ),
          ],
        ),
      ),

      // Bottom Sticky Cart Bar
      bottomNavigationBar: cartCount > 0
          ? Container(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
              decoration: BoxDecoration(
                color: Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 10,
                    offset: const Offset(0, -3),
                  ),
                ],
              ),
              child: SafeArea(
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: AppConstants.primaryColor,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  '$cartCount',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                isBn ? 'আইটেম কার্টে আছে' : 'Items in cart',
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            MoneyFormatter.formatPoisha(cartTotal, isBengali: isBn),
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 16,
                              color: AppConstants.textPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    ElevatedButton.icon(
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => PosCartScreen(
                              businessId: widget.businessId,
                              businessName: widget.businessName,
                            ),
                          ),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppConstants.primaryColor,
                        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      icon: const Icon(Icons.shopping_cart_checkout, color: Colors.white),
                      label: Text(
                        isBn ? 'কার্ট দেখুন' : 'View Cart',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            )
          : null,
    );
  }

  Widget _buildMetricTile(String label, String value, Color color) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label,
          style: TextStyle(fontSize: 10, color: Colors.grey.shade600, fontWeight: FontWeight.w600),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: color),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
      ],
    );
  }
}
