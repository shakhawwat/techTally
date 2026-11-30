import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../controllers/pos_controller.dart';
import 'pos_receipt_screen.dart';

class PosSalesHistoryScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosSalesHistoryScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosSalesHistoryScreen> createState() => _PosSalesHistoryScreenState();
}

class _PosSalesHistoryScreenState extends State<PosSalesHistoryScreen> {
  final PosController _controller = PosController();
  final TextEditingController _searchController = TextEditingController();
  String? _selectedType;

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onUpdate);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.loadTransactions(widget.businessId);
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onUpdate);
    _searchController.dispose();
    super.dispose();
  }

  void _onUpdate() {
    if (mounted) setState(() {});
  }

  void _filter() {
    _controller.loadTransactions(
      widget.businessId,
      search: _searchController.text.trim().isNotEmpty ? _searchController.text.trim() : null,
      checkoutType: _selectedType,
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final transactions = _controller.transactions;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(isBn ? 'বিক্রয় ইতিহাস' : 'Sales History'),
      ),
      body: Column(
        children: [
          // Search & Filter Bar
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: isBn ? 'রসিদ বা চালান নম্বর খুঁজুন...' : 'Search receipt or invoice #...',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: IconButton(
                      icon: const Icon(Icons.arrow_forward, size: 18),
                      onPressed: _filter,
                    ),
                    filled: true,
                    fillColor: AppConstants.surfaceLightGray,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  onSubmitted: (_) => _filter(),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _buildFilterChip(null, isBn ? 'সব' : 'All'),
                      const SizedBox(width: 6),
                      _buildFilterChip('CASH', isBn ? 'নগদ' : 'Cash'),
                      const SizedBox(width: 6),
                      _buildFilterChip('CREDIT', isBn ? 'বাকি' : 'Credit'),
                      const SizedBox(width: 6),
                      _buildFilterChip('PARTIAL', isBn ? 'আংশিক' : 'Partial'),
                      const SizedBox(width: 6),
                      _buildFilterChip('BANK', isBn ? 'ব্যাংক' : 'Bank'),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),

          // Transactions List
          Expanded(
            child: _controller.isLoading
                ? const Center(child: CircularProgressIndicator())
                : transactions.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.receipt_outlined, size: 48, color: Colors.grey.shade400),
                            const SizedBox(height: 8),
                            Text(
                              isBn ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No transactions found',
                              style: TextStyle(color: Colors.grey.shade600, fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: transactions.length,
                        itemBuilder: (context, index) {
                          final tx = transactions[index];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                              side: BorderSide(color: Colors.grey.shade200),
                            ),
                            elevation: 0,
                            child: ListTile(
                              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                              title: Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    tx.receiptNumber,
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Color(0xFF0284C7)),
                                  ),
                                  Text(
                                    MoneyFormatter.formatPoisha(tx.totalMinor, isBengali: isBn),
                                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                                  ),
                                ],
                              ),
                              subtitle: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const SizedBox(height: 2),
                                  Text(
                                    '${tx.customerName ?? (isBn ? 'সাধারণ খরিদ্দার' : 'Walk-in')} • ${tx.checkoutType}',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade700),
                                  ),
                                  const SizedBox(height: 2),
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(
                                        tx.invoiceNumber,
                                        style: TextStyle(fontSize: 10, color: Colors.grey.shade500),
                                      ),
                                      if (tx.outstandingMinor > 0)
                                        Text(
                                          '${isBn ? 'বাকি' : 'Due'}: ${MoneyFormatter.formatPoisha(tx.outstandingMinor, isBengali: isBn)}',
                                          style: const TextStyle(fontSize: 11, color: Color(0xFFD97706), fontWeight: FontWeight.bold),
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                              trailing: const Icon(Icons.chevron_right, size: 20),
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => PosReceiptScreen(
                                      businessName: widget.businessName,
                                      checkout: tx,
                                    ),
                                  ),
                                );
                              },
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChip(String? type, String label) {
    final isSelected = _selectedType == type;
    return ChoiceChip(
      label: Text(label, style: TextStyle(fontSize: 11, color: isSelected ? Colors.white : Colors.black87)),
      selected: isSelected,
      selectedColor: AppConstants.primaryColor,
      onSelected: (val) {
        setState(() {
          _selectedType = val ? type : null;
        });
        _filter();
      },
    );
  }
}
