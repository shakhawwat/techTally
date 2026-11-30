import 'package:flutter/material.dart';
import '../../../core/constants/app_constants.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/utils/money_formatter.dart';
import '../../khata/controllers/khata_controller.dart';
import '../controllers/pos_controller.dart';
import '../widgets/pos_cart_item_tile.dart';
import 'pos_payment_screen.dart';

class PosCartScreen extends StatefulWidget {
  final String businessId;
  final String businessName;

  const PosCartScreen({
    super.key,
    required this.businessId,
    required this.businessName,
  });

  @override
  State<PosCartScreen> createState() => _PosCartScreenState();
}

class _PosCartScreenState extends State<PosCartScreen> {
  final PosController _controller = PosController();
  final KhataController _khataController = KhataController();
  final TextEditingController _discountController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onUpdate);
    _khataController.fetchContacts();
    if (_controller.orderDiscountMinor > 0) {
      _discountController.text = '${_controller.orderDiscountMinor ~/ 100}';
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _controller.calculateCartPreview(widget.businessId);
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onUpdate);
    _discountController.dispose();
    super.dispose();
  }

  void _onUpdate() {
    if (mounted) setState(() {});
  }

  void _showCustomerPicker(BuildContext context, bool isBn) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) {
        final customers = _khataController.contacts.where((c) => c.isCustomer).toList();
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      isBn ? 'গ্রাহক নির্বাচন করুন' : 'Select Customer',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.of(ctx).pop(),
                    ),
                  ],
                ),
                ListTile(
                  leading: const Icon(Icons.person_outline, color: AppConstants.primaryColor),
                  title: Text(isBn ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in Customer'),
                  subtitle: Text(isBn ? 'শুধুমাত্র নগদ বিক্রির জন্য প্রযোজ্য' : 'Cash checkout only'),
                  onTap: () {
                    _controller.selectCustomer(null);
                    Navigator.of(ctx).pop();
                  },
                ),
                const Divider(),
                Expanded(
                  child: customers.isEmpty
                      ? Center(
                          child: Text(
                            isBn ? 'কোনো রেজিস্টার্ড গ্রাহক নেই' : 'No registered customers',
                            style: TextStyle(color: Colors.grey.shade500),
                          ),
                        )
                      : ListView.separated(
                          itemCount: customers.length,
                          separatorBuilder: (_, __) => const Divider(height: 1),
                          itemBuilder: (context, idx) {
                            final c = customers[idx];
                            return ListTile(
                              leading: CircleAvatar(
                                backgroundColor: AppConstants.primaryColor.withValues(alpha: 0.12),
                                child: Text(
                                  c.name.isNotEmpty ? c.name[0].toUpperCase() : 'C',
                                  style: const TextStyle(
                                    color: AppConstants.primaryColor,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              title: Text(c.name, style: const TextStyle(fontWeight: FontWeight.bold)),
                              subtitle: Text(c.phone ?? 'No phone'),
                              onTap: () {
                                _controller.selectCustomer({
                                  'id': c.id,
                                  'publicId': c.id,
                                  'displayName': c.name,
                                  'phone': c.phone,
                                });
                                Navigator.of(ctx).pop();
                              },
                            );
                          },
                        ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final lang = LocaleController().currentLanguageCode;
    final isBn = lang == 'bn';
    final items = _controller.cartItems;
    final selectedCust = _controller.selectedCustomer;
    final subtotal = _controller.cartSubtotalMinor;
    final discount = _controller.cartTotalDiscountMinor;
    final grandTotal = _controller.cartGrandTotalMinor;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: Text(isBn ? 'চেকআউট কার্ট' : 'Checkout Cart'),
        actions: [
          if (items.isNotEmpty)
            TextButton(
              onPressed: () {
                _controller.clearCart();
                Navigator.of(context).pop();
              },
              child: Text(
                isBn ? 'খালি করুন' : 'Clear',
                style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.bold),
              ),
            ),
        ],
      ),
      body: items.isEmpty
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.shopping_cart_outlined, size: 64, color: Colors.grey.shade400),
                  const SizedBox(height: 12),
                  Text(
                    isBn ? 'কার্ট খালি আছে' : 'Your cart is empty',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                ],
              ),
            )
          : Column(
              children: [
                // Customer Selector Banner
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  child: Row(
                    children: [
                      Icon(
                        selectedCust != null ? Icons.person : Icons.person_outline,
                        color: AppConstants.primaryColor,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isBn ? 'গ্রাহক (Customer)' : 'Customer',
                              style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                            ),
                            Text(
                              selectedCust != null
                                  ? (selectedCust['displayName'] ?? 'Customer')
                                  : (isBn ? 'সাধারণ খরিদ্দার (Walk-in)' : 'Walk-in Customer'),
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                            ),
                          ],
                        ),
                      ),
                      OutlinedButton(
                        onPressed: () => _showCustomerPicker(context, isBn),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          side: BorderSide(color: Colors.grey.shade300),
                        ),
                        child: Text(
                          isBn ? 'পরিবর্তন' : 'Change',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1),

                // Cart Item List
                Expanded(
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: items.length,
                    itemBuilder: (context, index) {
                      final it = items[index];
                      return PosCartItemTile(
                        item: it,
                        isBengali: isBn,
                        onQuantityChanged: (qty) {
                          _controller.updateCartQuantity(it.productPublicId, qty);
                          _controller.calculateCartPreview(widget.businessId);
                        },
                        onDiscountChanged: (d) {
                          _controller.updateCartLineDiscount(it.productPublicId, d);
                          _controller.calculateCartPreview(widget.businessId);
                        },
                        onRemove: () {
                          _controller.removeFromCart(it.productPublicId);
                          _controller.calculateCartPreview(widget.businessId);
                        },
                      );
                    },
                  ),
                ),

                // Totals & Order Discount Panel
                Container(
                  color: Colors.white,
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                  decoration: BoxDecoration(
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.05),
                        blurRadius: 10,
                        offset: const Offset(0, -3),
                      ),
                    ],
                  ),
                  child: SafeArea(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Order Discount Field
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              isBn ? 'অতিরিক্ত ছাড় (৳):' : 'Order Discount (৳):',
                              style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                            ),
                            SizedBox(
                              width: 90,
                              height: 32,
                              child: TextField(
                                controller: _discountController,
                                keyboardType: TextInputType.number,
                                textAlign: TextAlign.right,
                                decoration: InputDecoration(
                                  hintText: '0',
                                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(6)),
                                ),
                                onChanged: (val) {
                                  final numVal = int.tryParse(val) ?? 0;
                                  _controller.setOrderDiscount(numVal * 100);
                                  _controller.calculateCartPreview(widget.businessId);
                                },
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),

                        // Subtotal
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(isBn ? 'সাবটোটাল:' : 'Subtotal:', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                            Text(MoneyFormatter.formatPoisha(subtotal, isBengali: isBn), style: const TextStyle(fontWeight: FontWeight.w600)),
                          ],
                        ),
                        if (discount > 0) ...[
                          const SizedBox(height: 4),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(isBn ? 'মোট ছাড়:' : 'Total Discount:', style: const TextStyle(color: Colors.red, fontSize: 13)),
                              Text('-${MoneyFormatter.formatPoisha(discount, isBengali: isBn)}', style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ],
                        const Divider(height: 16),

                        // Grand Total
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              isBn ? 'সর্বমোট প্রদেয়:' : 'Grand Total:',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            Text(
                              MoneyFormatter.formatPoisha(grandTotal, isBengali: isBn),
                              style: const TextStyle(
                                fontWeight: FontWeight.w900,
                                fontSize: 18,
                                color: AppConstants.primaryColor,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),

                        // Proceed to Payment Button
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: () {
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => PosPaymentScreen(
                                    businessId: widget.businessId,
                                    businessName: widget.businessName,
                                  ),
                                ),
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppConstants.primaryColor,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                            icon: const Icon(Icons.payment, color: Colors.white),
                            label: Text(
                              isBn ? 'পেমেন্টে যান' : 'Proceed to Payment',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 15,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
