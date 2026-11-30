import 'package:flutter/material.dart';
import '../controllers/inventory_controller.dart';

class InventoryActionForms {
  static void showAddProductSheet(
    BuildContext context, {
    required InventoryController controller,
  }) {
    final nameCtrl = TextEditingController();
    final nameBnCtrl = TextEditingController();
    final skuCtrl = TextEditingController();
    final barcodeCtrl = TextEditingController();
    final purchasePriceCtrl = TextEditingController();
    final sellingPriceCtrl = TextEditingController();
    final thresholdCtrl = TextEditingController(text: '5');
    String selectedUnit = 'PIECE';
    String? selectedCategory;
    bool trackInventory = true;
    bool isSubmitting = false;
    String? error;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
          ),
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'নতুন পণ্য যোগ করুন',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(ctx),
                    ),
                  ],
                ),
                if (error != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(error!, style: const TextStyle(color: Color(0xFFDC2626), fontSize: 12)),
                  ),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'পণ্যের নাম (ইংরেজি)*', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: nameBnCtrl,
                  decoration: const InputDecoration(labelText: 'পণ্যের বাংলা নাম', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: skuCtrl,
                        decoration: const InputDecoration(labelText: 'SKU কোড*', border: OutlineInputBorder()),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: barcodeCtrl,
                        decoration: const InputDecoration(labelText: 'বারকোড', border: OutlineInputBorder()),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: purchasePriceCtrl,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'ক্রয়মূল্য (৳)*', border: OutlineInputBorder()),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: sellingPriceCtrl,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: const InputDecoration(labelText: 'বিক্রয়মূল্য (৳)*', border: OutlineInputBorder()),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: selectedUnit,
                        decoration: const InputDecoration(labelText: 'পরিমাপের একক', border: OutlineInputBorder()),
                        items: const [
                          DropdownMenuItem(value: 'PIECE', child: Text('পিস (Piece)')),
                          DropdownMenuItem(value: 'KG', child: Text('কেজি (Kg)')),
                          DropdownMenuItem(value: 'LITER', child: Text('লিটার (Liter)')),
                          DropdownMenuItem(value: 'BOX', child: Text('বক্স (Box)')),
                        ],
                        onChanged: (v) => setState(() => selectedUnit = v ?? 'PIECE'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: thresholdCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'কম স্টক সীমা', border: OutlineInputBorder()),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  title: const Text('স্টক হিসাব ট্র্যাক করুন', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  value: trackInventory,
                  onChanged: (v) => setState(() => trackInventory = v),
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: ElevatedButton(
                    onPressed: isSubmitting
                        ? null
                        : () async {
                            final name = nameCtrl.text.trim();
                            final sku = skuCtrl.text.trim();
                            final buyPrice = double.tryParse(purchasePriceCtrl.text.trim());
                            final sellPrice = double.tryParse(sellingPriceCtrl.text.trim());

                            if (name.isEmpty || sku.isEmpty || buyPrice == null || sellPrice == null) {
                              setState(() => error = 'দয়া করে বাধ্যতামূলক ফিল্ডগুলো পূরণ করুন।');
                              return;
                            }

                            setState(() {
                              isSubmitting = true;
                              error = null;
                            });

                            final ok = await controller.createProduct(
                              name: name,
                              nameBn: nameBnCtrl.text.trim().isEmpty ? null : nameBnCtrl.text.trim(),
                              sku: sku,
                              barcode: barcodeCtrl.text.trim().isEmpty ? null : barcodeCtrl.text.trim(),
                              categoryId: selectedCategory,
                              unit: selectedUnit,
                              purchasePriceMinor: (buyPrice * 100).round(),
                              sellingPriceMinor: (sellPrice * 100).round(),
                              lowStockThreshold: int.tryParse(thresholdCtrl.text) ?? 5,
                              trackInventory: trackInventory,
                            );

                            if (ok && ctx.mounted) {
                              Navigator.pop(ctx);
                            } else {
                              setState(() {
                                isSubmitting = false;
                                error = controller.errorMessage ?? 'ব্যর্থ হয়েছে';
                              });
                            }
                          },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF16C2FF),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    child: isSubmitting
                        ? const CircularProgressIndicator(color: Colors.white)
                        : const Text('পণ্য সংরক্ষণ করুন', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static void showOpeningStockSheet(
    BuildContext context, {
    required InventoryController controller,
  }) {
    String? selectedProductId = controller.products.isNotEmpty ? controller.products.first.id : null;
    final qtyCtrl = TextEditingController();
    final costCtrl = TextEditingController();
    final notesCtrl = TextEditingController();
    bool isSubmitting = false;
    String? error;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) => Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
          ),
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'প্রারম্ভিক স্টক এন্ট্রি',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(ctx),
                  ),
                ],
              ),
              if (error != null)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEE2E2),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(error!, style: const TextStyle(color: Color(0xFFDC2626), fontSize: 12)),
                ),
              DropdownButtonFormField<String>(
                initialValue: selectedProductId,
                decoration: const InputDecoration(labelText: 'পণ্য নির্বাচন করুন*', border: OutlineInputBorder()),
                items: controller.products.map((p) {
                  return DropdownMenuItem(value: p.id, child: Text(p.displayName));
                }).toList(),
                onChanged: (v) => setState(() => selectedProductId = v),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: qtyCtrl,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: const InputDecoration(labelText: 'পরিমাণ*', border: OutlineInputBorder()),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: costCtrl,
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      decoration: const InputDecoration(labelText: 'একক ব্যয়মূল্য (৳)*', border: OutlineInputBorder()),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: notesCtrl,
                decoration: const InputDecoration(labelText: 'নোট (ঐচ্ছিক)', border: OutlineInputBorder()),
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton(
                  onPressed: isSubmitting
                      ? null
                      : () async {
                          final qty = double.tryParse(qtyCtrl.text.trim());
                          final cost = double.tryParse(costCtrl.text.trim());
                          if (selectedProductId == null || qty == null || cost == null || qty <= 0) {
                            setState(() => error = 'সঠিক পণ্য, পরিমাণ ও ব্যয়মূল্য দিন।');
                            return;
                          }

                          setState(() {
                            isSubmitting = true;
                            error = null;
                          });

                          final ok = await controller.recordOpeningStock(
                            productId: selectedProductId!,
                            quantity: qty,
                            unitCostMinor: (cost * 100).round(),
                            notes: notesCtrl.text.trim().isEmpty ? null : notesCtrl.text.trim(),
                          );

                          if (ok && ctx.mounted) {
                            Navigator.pop(ctx);
                          } else {
                            setState(() {
                              isSubmitting = false;
                              error = controller.errorMessage ?? 'ব্যর্থ হয়েছে';
                            });
                          }
                        },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF10B981),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: isSubmitting
                      ? const CircularProgressIndicator(color: Colors.white)
                      : const Text('স্টক যুক্ত করুন', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static void showAdjustmentSheet(
    BuildContext context, {
    required InventoryController controller,
    String? preselectedProductId,
  }) {
    String? selectedProductId = preselectedProductId ??
        (controller.products.isNotEmpty ? controller.products.first.id : null);
    String movementType = 'STOCK_ADJUSTMENT_OUT';
    final qtyCtrl = TextEditingController();
    String reason = 'DAMAGED';
    final notesCtrl = TextEditingController();
    bool isSubmitting = false;
    String? error;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setState) {
          final prod = controller.products.firstWhere(
            (p) => p.id == selectedProductId,
            orElse: () => controller.products.first,
          );

          return Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            padding: EdgeInsets.only(
              left: 20,
              right: 20,
              top: 20,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text(
                      'স্টক সমন্বয় ও সংশোধন',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(ctx),
                    ),
                  ],
                ),
                if (error != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEE2E2),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(error!, style: const TextStyle(color: Color(0xFFDC2626), fontSize: 12)),
                  ),
                DropdownButtonFormField<String>(
                  initialValue: selectedProductId,
                  decoration: const InputDecoration(labelText: 'পণ্য*', border: OutlineInputBorder()),
                  items: controller.products.map((p) {
                    return DropdownMenuItem(value: p.id, child: Text(p.displayName));
                  }).toList(),
                  onChanged: (v) => setState(() => selectedProductId = v),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        initialValue: movementType,
                        decoration: const InputDecoration(labelText: 'ধরণ*', border: OutlineInputBorder()),
                        items: const [
                          DropdownMenuItem(value: 'STOCK_ADJUSTMENT_OUT', child: Text('স্টক হ্রাস (-)')),
                          DropdownMenuItem(value: 'STOCK_ADJUSTMENT_IN', child: Text('স্টক বৃদ্ধি (+)')),
                        ],
                        onChanged: (v) => setState(() => movementType = v ?? 'STOCK_ADJUSTMENT_OUT'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: qtyCtrl,
                        keyboardType: const TextInputType.numberWithOptions(decimal: true),
                        decoration: InputDecoration(
                          labelText: 'পরিমাণ (${prod.unit})*',
                          border: const OutlineInputBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: reason,
                  decoration: const InputDecoration(labelText: 'সমন্বয়ের কারণ*', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'DAMAGED', child: Text('নষ্ট / ক্ষতিগ্রস্ত')),
                    DropdownMenuItem(value: 'EXPIRED', child: Text('মেয়াদোত্তীর্ণ')),
                    DropdownMenuItem(value: 'COUNT_DISCREPANCY', child: Text('গণনার গরমিল')),
                    DropdownMenuItem(value: 'INTERNAL_USE', child: Text('অভ্যন্তরীণ ব্যবহার')),
                    DropdownMenuItem(value: 'OTHER', child: Text('অন্যান্য')),
                  ],
                  onChanged: (v) => setState(() => reason = v ?? 'DAMAGED'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: notesCtrl,
                  decoration: const InputDecoration(labelText: 'মন্তব্য (ঐচ্ছিক)', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: ElevatedButton(
                    onPressed: isSubmitting
                        ? null
                        : () async {
                            final qty = double.tryParse(qtyCtrl.text.trim());
                            if (selectedProductId == null || qty == null || qty <= 0) {
                              setState(() => error = 'সঠিক সমন্বয় পরিমাণ লিখুন।');
                              return;
                            }

                            if (movementType == 'STOCK_ADJUSTMENT_OUT' && qty > prod.currentStockQuantity) {
                              setState(() => error = 'স্টকে পর্যাপ্ত মাল নেই (মজুদ: ${prod.currentStockQuantity})।');
                              return;
                            }

                            setState(() {
                              isSubmitting = true;
                              error = null;
                            });

                            final ok = await controller.recordStockAdjustment(
                              productId: selectedProductId!,
                              movementType: movementType,
                              quantity: qty,
                              unit: prod.unit,
                              reason: reason,
                              notes: notesCtrl.text.trim().isEmpty ? null : notesCtrl.text.trim(),
                            );

                            if (ok && ctx.mounted) {
                              Navigator.pop(ctx);
                            } else {
                              setState(() {
                                isSubmitting = false;
                                error = controller.errorMessage ?? 'ব্যর্থ হয়েছে';
                              });
                            }
                          },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF7C3AED),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    child: isSubmitting
                        ? const CircularProgressIndicator(color: Colors.white)
                        : const Text('সমন্বয় নিশ্চিত করুন', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
