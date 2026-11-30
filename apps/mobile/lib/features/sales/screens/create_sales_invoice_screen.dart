import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../../inventory/controllers/inventory_controller.dart';
import '../../khata/controllers/khata_controller.dart';
import '../../khata/models/contact_model.dart';
import '../controllers/sales_controller.dart';

class LineItemFormEntry {
  String? productPublicId;
  String productName = '';
  String? sku;
  int quantity = 1;
  String unit = 'PIECE';
  String unitPriceStr = '';
  String lineDiscountStr = '';
  int availableStock = 0;
}

class CreateSalesInvoiceScreen extends StatefulWidget {
  final String businessId;

  const CreateSalesInvoiceScreen({
    super.key,
    required this.businessId,
  });

  @override
  State<CreateSalesInvoiceScreen> createState() => _CreateSalesInvoiceScreenState();
}

class _CreateSalesInvoiceScreenState extends State<CreateSalesInvoiceScreen> {
  final SalesController _salesController = SalesController();
  final KhataController _khataController = KhataController();
  final InventoryController _inventoryController = InventoryController();
  final LocaleController _localeController = LocaleController();

  final _formKey = GlobalKey<FormState>();
  final TextEditingController _discountController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();

  ContactModel? _selectedCustomer;
  String _paymentType = 'CASH'; // 'CASH' | 'CREDIT'
  final DateTime _invoiceDate = DateTime.now();
  final DateTime _dueDate = DateTime.now().add(const Duration(days: 30));

  final List<LineItemFormEntry> _lineItems = [
    LineItemFormEntry(),
  ];

  bool _isLoading = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadPrerequisites();
  }

  Future<void> _loadPrerequisites() async {
    await Future.wait([
      _khataController.fetchContacts(),
      _inventoryController.loadInventoryData(widget.businessId),
    ]);
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _discountController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  void _onProductSelected(int index, String? productId) {
    if (productId == null || productId.isEmpty) {
      setState(() {
        _lineItems[index].productPublicId = null;
      });
      return;
    }

    final matches = _inventoryController.products.where((p) => p.id == productId);
    if (matches.isEmpty) return;
    final product = matches.first;

    setState(() {
      _lineItems[index].productPublicId = product.id;
      _lineItems[index].productName = product.displayName;
      _lineItems[index].sku = product.sku;
      _lineItems[index].unit = product.unit;
      _lineItems[index].unitPriceStr = (product.sellingPriceMinor / 100).toStringAsFixed(2);
      _lineItems[index].availableStock = product.currentStockQuantity;
    });
  }

  int _calculateSubtotalMinor() {
    int sum = 0;
    for (final item in _lineItems) {
      int priceMinor = 0;
      try {
        if (item.unitPriceStr.isNotEmpty) {
          priceMinor = MoneyFormatter.parseToPoisha(item.unitPriceStr);
        }
      } catch (_) {}
      sum += priceMinor * item.quantity;
    }
    return sum;
  }

  Future<void> _submit(bool issueImmediately) async {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    if (_paymentType == 'CREDIT' && _selectedCustomer == null) {
      setState(() => _errorMessage = isBn
          ? 'বাকিতে বিক্রির ক্ষেত্রে কাস্টমার নির্বাচন করা আবশ্যক'
          : 'Customer is required for credit sale');
      return;
    }

    if (_lineItems.isEmpty) {
      setState(() => _errorMessage = isBn ? 'অন্তত একটি আইটেম যোগ করুন' : 'Add at least one item');
      return;
    }

    final formattedItems = <Map<String, dynamic>>[];
    for (int i = 0; i < _lineItems.length; i++) {
      final item = _lineItems[i];
      if (item.productName.trim().isEmpty) {
        setState(() => _errorMessage = isBn
            ? 'আইটেম ${i + 1} এর পণ্যের নাম দিন'
            : 'Product name required for item ${i + 1}');
        return;
      }

      int unitPriceMinor = 0;
      try {
        unitPriceMinor = MoneyFormatter.parseToPoisha(item.unitPriceStr);
      } catch (_) {
        setState(() => _errorMessage = isBn
            ? 'আইটেম ${i + 1} এর একক মূল্য সঠিক নয়'
            : 'Invalid price for item ${i + 1}');
        return;
      }

      int lineDiscountMinor = 0;
      if (item.lineDiscountStr.isNotEmpty) {
        try {
          lineDiscountMinor = MoneyFormatter.parseToPoisha(item.lineDiscountStr);
        } catch (_) {}
      }

      formattedItems.add({
        if (item.productPublicId != null) 'productPublicId': item.productPublicId,
        'productName': item.productName.trim(),
        if (item.sku != null) 'sku': item.sku,
        'quantity': item.quantity,
        'unit': item.unit,
        'unitPriceMinor': unitPriceMinor,
        'lineDiscountMinor': lineDiscountMinor,
      });
    }

    int overallDiscountMinor = 0;
    if (_discountController.text.trim().isNotEmpty) {
      try {
        overallDiscountMinor = MoneyFormatter.parseToPoisha(_discountController.text.trim());
      } catch (_) {}
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final created = await _salesController.createInvoice(
        widget.businessId,
        customerPublicId: _selectedCustomer?.id,
        invoiceDate: _invoiceDate.toIso8601String(),
        dueDate: _dueDate.toIso8601String(),
        paymentType: _paymentType,
        lineItems: formattedItems,
        discountMinor: overallDiscountMinor > 0 ? overallDiscountMinor : null,
        description: _notesController.text.trim().isNotEmpty ? _notesController.text.trim() : null,
        issueImmediately: issueImmediately,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              issueImmediately
                  ? (isBn ? 'চালান ইস্যু করা হয়েছে' : 'Invoice issued successfully')
                  : (isBn ? 'খসড়া সংরক্ষিত হয়েছে' : 'Draft saved successfully'),
            ),
            backgroundColor: AppConstants.successColor,
          ),
        );
        Navigator.of(context).pop(created);
      }
    } catch (e) {
      setState(() => _errorMessage = e.toString());
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = _localeController.currentLanguageCode;
    final isBn = lang == 'bn';

    final customers = _khataController.contacts.where((c) => c.isCustomer).toList();
    final products = _inventoryController.products;
    final subtotalMinor = _calculateSubtotalMinor();

    int discountMinor = 0;
    try {
      if (_discountController.text.trim().isNotEmpty) {
        discountMinor = MoneyFormatter.parseToPoisha(_discountController.text.trim());
      }
    } catch (_) {}
    final grandTotalMinor = (subtotalMinor - discountMinor).clamp(0, 9999999999);

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(
          isBn ? 'নতুন বিক্রয় চালান' : 'Create Sales Invoice',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        backgroundColor: Colors.white,
        foregroundColor: AppConstants.textPrimary,
        elevation: 0.5,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_errorMessage != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Text(
                      _errorMessage!,
                      style: const TextStyle(color: Color(0xFFDC2626), fontSize: 13),
                    ),
                  ),

                // Customer Selection
                Text(
                  isBn ? 'গ্রাহক / কাস্টমার' : 'Customer',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                DropdownButtonFormField<String>(
                  initialValue: _selectedCustomer?.id,
                  isExpanded: true,
                  decoration: InputDecoration(
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  ),
                  hint: Text(isBn ? '-- সাধারণ কাস্টমার (ক্যাশ) --' : '-- Walk-in Customer --'),
                  items: [
                    DropdownMenuItem<String>(
                      value: '',
                      child: Text(isBn ? 'সাধারণ কাস্টমার (ক্যাশ)' : 'Walk-in Cash Customer'),
                    ),
                    ...customers.map(
                      (c) => DropdownMenuItem<String>(
                        value: c.id,
                        child: Text('${c.name} (${c.phone})'),
                      ),
                    ),
                  ],
                  onChanged: (val) {
                    setState(() {
                      if (val == null || val.isEmpty) {
                        _selectedCustomer = null;
                      } else {
                        _selectedCustomer = customers.firstWhere((c) => c.id == val);
                      }
                    });
                  },
                ),

                const SizedBox(height: 16),

                // Payment Type Selection
                Text(
                  isBn ? 'পেমেন্ট ধরন*' : 'Payment Type*',
                  style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: Color(0xFF334155)),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() => _paymentType = 'CASH'),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _paymentType == 'CASH' ? AppConstants.primaryColor.withValues(alpha: 0.1) : Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: _paymentType == 'CASH' ? AppConstants.primaryColor : Colors.grey.shade300),
                          ),
                          child: Center(
                            child: Text(
                              isBn ? '💵 নগদ ক্যাশ' : '💵 Cash Sale',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: _paymentType == 'CASH' ? AppConstants.primaryColor : Colors.grey.shade700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: InkWell(
                        onTap: () => setState(() => _paymentType = 'CREDIT'),
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: _paymentType == 'CREDIT' ? AppConstants.primaryColor.withValues(alpha: 0.1) : Colors.grey.shade50,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: _paymentType == 'CREDIT' ? AppConstants.primaryColor : Colors.grey.shade300),
                          ),
                          child: Center(
                            child: Text(
                              isBn ? '📒 বাকি (ক্রেডিট)' : '📒 Credit Sale',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: _paymentType == 'CREDIT' ? AppConstants.primaryColor : Colors.grey.shade700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Line Items Section Header
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      isBn ? 'আইটেম তালিকা*' : 'Invoice Line Items*',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Color(0xFF0F172A)),
                    ),
                    TextButton.icon(
                      onPressed: () {
                        setState(() => _lineItems.add(LineItemFormEntry()));
                      },
                      icon: const Icon(Icons.add, size: 16),
                      label: Text(isBn ? 'আইটেম যোগ' : 'Add Item'),
                    ),
                  ],
                ),

                const SizedBox(height: 6),

                // Line items list
                ..._lineItems.asMap().entries.map((entry) {
                  final idx = entry.key;
                  final item = entry.value;
                  final isStockInsufficient =
                      item.productPublicId != null && item.availableStock < item.quantity;

                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: isStockInsufficient ? const Color(0xFFFECACA) : const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              '${isBn ? 'আইটেম' : 'Item'} #${idx + 1}',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFF64748B)),
                            ),
                            if (_lineItems.length > 1)
                              IconButton(
                                icon: const Icon(Icons.delete_outline, size: 18, color: Color(0xFFDC2626)),
                                padding: EdgeInsets.zero,
                                constraints: const BoxConstraints(),
                                onPressed: () {
                                  setState(() => _lineItems.removeAt(idx));
                                },
                              ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        // Choose from Inventory
                        DropdownButtonFormField<String>(
                          initialValue: item.productPublicId,
                          isExpanded: true,
                          decoration: InputDecoration(
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          ),
                          hint: Text(isBn ? '-- ইনভেন্টরি থেকে বাছুন --' : '-- Choose Product --'),
                          items: [
                            DropdownMenuItem<String>(
                              value: '',
                              child: Text(isBn ? '-- কাস্টম আইটেম --' : '-- Custom Item --'),
                            ),
                            ...products.map(
                              (p) => DropdownMenuItem<String>(
                                value: p.id,
                                child: Text('${p.name} (মজুদ: ${p.currentStockQuantity} ${p.unit})'),
                              ),
                            ),
                          ],
                          onChanged: (val) => _onProductSelected(idx, val),
                        ),
                        const SizedBox(height: 8),
                        // Or custom name
                        TextFormField(
                          initialValue: item.productName,
                          decoration: InputDecoration(
                            hintText: isBn ? 'পণ্যের নাম লিখুন' : 'Product name',
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          ),
                          onChanged: (val) => item.productName = val,
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            // Quantity
                            Expanded(
                              child: TextFormField(
                                initialValue: item.quantity.toString(),
                                keyboardType: TextInputType.number,
                                decoration: InputDecoration(
                                  labelText: isBn ? 'পরিমাণ' : 'Qty',
                                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                                  contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                ),
                                onChanged: (val) {
                                  setState(() {
                                    item.quantity = int.tryParse(val) ?? 1;
                                  });
                                },
                              ),
                            ),
                            const SizedBox(width: 8),
                            // Price
                            Expanded(
                              child: TextFormField(
                                initialValue: item.unitPriceStr,
                                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                                decoration: InputDecoration(
                                  labelText: isBn ? 'মূল্য (৳)' : 'Price',
                                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                                  contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                ),
                                onChanged: (val) {
                                  setState(() {
                                    item.unitPriceStr = val;
                                  });
                                },
                              ),
                            ),
                          ],
                        ),
                        if (isStockInsufficient) ...[
                          const SizedBox(height: 6),
                          Text(
                            isBn
                                ? '⚠️ সতর্কবার্তা: স্টকে আছে মাত্র ${item.availableStock} ${item.unit}'
                                : '⚠️ Warning: Insufficient stock (${item.availableStock} on hand)',
                            style: const TextStyle(color: Color(0xFFDC2626), fontSize: 11, fontWeight: FontWeight.bold),
                          ),
                        ],
                      ],
                    ),
                  );
                }),

                const SizedBox(height: 8),

                // Overall Discount
                TextFormField(
                  controller: _discountController,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: InputDecoration(
                    labelText: isBn ? 'সার্বিক বিশেষ ছাড় (টাকা)' : 'Discount (BDT)',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  onChanged: (_) => setState(() {}),
                ),

                const SizedBox(height: 12),

                // Notes
                TextFormField(
                  controller: _notesController,
                  decoration: InputDecoration(
                    labelText: isBn ? 'মন্তব্য / নোট (ঐচ্ছিক)' : 'Notes (Optional)',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),

                const SizedBox(height: 16),

                // Grand Total Display Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        isBn ? 'মোট চালান মূল্য' : 'Grand Total',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Color(0xFF0F172A)),
                      ),
                      Text(
                        MoneyFormatter.formatPoisha(grandTotalMinor, isBengali: isBn),
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18, color: AppConstants.primaryColor),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 24),

                // Buttons
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: _isLoading ? null : () => _submit(false),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        child: Text(
                          isBn ? 'খসড়া সংরক্ষণ' : 'Save Draft',
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton(
                        onPressed: _isLoading ? null : () => _submit(true),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppConstants.primaryColor,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        child: _isLoading
                            ? const SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                              )
                            : Text(
                                isBn ? 'চালান ইস্যু' : 'Issue Invoice',
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
