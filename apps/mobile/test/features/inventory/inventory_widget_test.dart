import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/inventory/models/inventory_models.dart';
import 'package:techytally/features/inventory/widgets/inventory_summary_card.dart';
import 'package:techytally/features/inventory/widgets/product_list_tile.dart';
import 'package:techytally/features/inventory/widgets/stock_movement_tile.dart';

void main() {
  group('Inventory Mobile Widgets Tests', () {
    testWidgets('InventorySummaryCard renders all 4 metrics and reconciliation banner', (tester) async {
      final summary = InventorySummaryModel(
        totalProducts: 48,
        activeProducts: 46,
        lowStockCount: 4,
        outOfStockCount: 2,
        totalStockValueMinor: 7500000, // ৳75,000.00
        ledgerInventoryAssetMinor: 7500000,
        isReconciled: true,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: InventorySummaryCard(summary: summary),
            ),
          ),
        ),
      );

      expect(find.text('মোট পণ্য'), findsOneWidget);
      expect(find.text('48'), findsOneWidget);
      expect(find.text('মোট স্টক মূল্য'), findsOneWidget);
      expect(find.text('৳75000.00'), findsOneWidget);
      expect(find.text('কম স্টক'), findsOneWidget);
      expect(find.text('4'), findsOneWidget);
      expect(find.text('স্টক শেষ'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
      expect(find.textContaining('লেজার (1200) ও স্টক সম্পূর্ণ সমন্বিত'), findsOneWidget);
    });

    testWidgets('ProductListTile renders product details, status pill and action triggers', (tester) async {
      final product = ProductModel(
        id: 'prod_test_01',
        businessId: 'biz_01',
        name: 'Miniket Rice 25kg',
        nameBn: 'মিনিকেট চাল ২৫ কেজি',
        sku: 'RICE-MINI-25',
        productType: 'PHYSICAL',
        unit: 'BAG',
        purchasePriceMinor: 165000,
        sellingPriceMinor: 180000,
        lowStockThreshold: 5,
        trackInventory: true,
        status: 'ACTIVE',
        currentStockQuantity: 12,
        stockValuationMinor: 1980000,
        averageUnitCostMinor: 165000,
        createdAt: '2026-03-01T00:00:00.000Z',
        updatedAt: '2026-03-01T00:00:00.000Z',
      );

      bool adjustTapped = false;
      bool movementsTapped = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ProductListTile(
              product: product,
              onAdjustStock: () => adjustTapped = true,
              onViewMovements: () => movementsTapped = true,
            ),
          ),
        ),
      );

      expect(find.text('মিনিকেট চাল ২৫ কেজি'), findsOneWidget);
      expect(find.text('SKU: RICE-MINI-25'), findsOneWidget);
      expect(find.text('স্টক: 12 BAG'), findsOneWidget);
      expect(find.text('বিক্রয়: ৳1800.00 / BAG'), findsOneWidget);

      await tester.tap(find.text('সমন্বয়'));
      await tester.pumpAndSettle();
      expect(adjustTapped, isTrue);

      await tester.tap(find.byIcon(Icons.history_rounded));
      await tester.pumpAndSettle();
      expect(movementsTapped, isTrue);
    });

    testWidgets('StockMovementTile renders movement type, quantity and reversal trigger', (tester) async {
      final movement = StockMovementModel(
        id: 'mov_01',
        businessId: 'biz_01',
        productId: 'prod_test_01',
        productNameBn: 'মিনিকেট চাল ২৫ কেজি',
        movementType: 'STOCK_ADJUSTMENT_OUT',
        quantity: 2.0,
        unit: 'BAG',
        totalCostMinor: 330000,
        status: 'POSTED',
        reason: 'DAMAGED',
        createdAt: '2026-03-01T00:00:00.000Z',
      );

      bool reverseTapped = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StockMovementTile(
              movement: movement,
              onReverse: (_) => reverseTapped = true,
            ),
          ),
        ),
      );

      expect(find.text('স্টক হ্রাস সমন্বয়'), findsOneWidget);
      expect(find.text('-2.0 BAG'), findsOneWidget);
      expect(find.text('কারণ: DAMAGED'), findsOneWidget);

      await tester.tap(find.text('রিভার্স'));
      await tester.pumpAndSettle();
      expect(reverseTapped, isTrue);
    });
  });
}
