import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/pos/models/pos_models.dart';
import 'package:techytally/features/pos/widgets/pos_product_card.dart';
import 'package:techytally/features/pos/widgets/pos_cart_item_tile.dart';
import 'package:techytally/features/pos/screens/pos_receipt_screen.dart';
import 'package:techytally/features/pos/controllers/pos_controller.dart';

void main() {
  group('POS Mobile Widgets & State Tests', () {
    testWidgets('PosProductCard renders details and handles add tap', (tester) async {
      bool tapped = false;
      final product = PosProductModel(
        id: 'prod-001',
        sku: 'SKU-RICE-01',
        name: 'Miniket Rice 25kg',
        nameBn: 'মিনিকেট চাল ২৫ কেজি',
        productType: 'PHYSICAL',
        sellingPriceMinor: 175000,
        availableStock: 20,
        unit: 'ব্যাগ',
        status: 'ACTIVE',
        isLowStock: false,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PosProductCard(
              product: product,
              isBengali: true,
              onAdd: () => tapped = true,
            ),
          ),
        ),
      );

      expect(find.text('মিনিকেট চাল ২৫ কেজি'), findsOneWidget);
      expect(find.text('SKU: SKU-RICE-01'), findsOneWidget);
      expect(find.text('৳১,৭৫০.০০'), findsOneWidget);
      expect(find.text('20 ব্যাগ'), findsOneWidget);

      await tester.tap(find.byType(InkWell));
      expect(tapped, isTrue);
    });

    testWidgets('PosProductCard disables tap when out of stock', (tester) async {
      bool tapped = false;
      final product = PosProductModel(
        id: 'prod-002',
        sku: 'SKU-OIL-01',
        name: 'Soybean Oil 5L',
        nameBn: 'সয়াবিন তেল ৫ লিটার',
        productType: 'PHYSICAL',
        sellingPriceMinor: 85000,
        availableStock: 0,
        unit: 'বোতল',
        status: 'ACTIVE',
        isLowStock: true,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PosProductCard(
              product: product,
              isBengali: true,
              onAdd: () => tapped = true,
            ),
          ),
        ),
      );

      expect(find.text('স্টক শেষ'), findsOneWidget);
      await tester.tap(find.byType(InkWell));
      expect(tapped, isFalse);
    });

    testWidgets('PosCartItemTile renders and triggers quantity and remove', (tester) async {
      int updatedQty = 0;
      bool removed = false;

      final item = PosCartLineItem(
        productPublicId: 'prod-001',
        sku: 'SKU-RICE-01',
        productName: 'মিনিকেট চাল ২৫ কেজি',
        unitPriceMinor: 175000,
        quantity: 2,
        lineDiscountMinor: 0,
        availableStock: 20,
        unit: 'ব্যাগ',
        productType: 'PHYSICAL',
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PosCartItemTile(
              item: item,
              isBengali: true,
              onQuantityChanged: (q) => updatedQty = q,
              onDiscountChanged: (_) {},
              onRemove: () => removed = true,
            ),
          ),
        ),
      );

      expect(find.text('মিনিকেট চাল ২৫ কেজি'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
      expect(find.text('৳৩,৫০০.০০'), findsOneWidget);

      // Tap + button
      await tester.tap(find.byIcon(Icons.add));
      expect(updatedQty, equals(3));

      // Tap - button
      await tester.tap(find.byIcon(Icons.remove));
      expect(updatedQty, equals(1));

      // Tap close button
      await tester.tap(find.byIcon(Icons.close));
      expect(removed, isTrue);
    });

    testWidgets('PosReceiptScreen renders digital receipt details correctly', (tester) async {
      final checkout = PosCheckoutResult(
        id: 'sale-123',
        receiptNumber: 'RCP-20261108-001',
        invoiceNumber: 'INV-20261108-001',
        customerName: 'করিম সাহেব',
        cashierName: 'ক্যাশিয়ার ১',
        checkoutType: 'CASH',
        subtotalMinor: 350000,
        discountMinor: 10000,
        totalMinor: 340000,
        paidMinor: 350000,
        changeDueMinor: 10000,
        outstandingMinor: 0,
        transactionDate: '2026-11-08T10:00:00.000Z',
        lineItems: [
          {
            'productName': 'মিনিকেট চাল ২৫ কেজি',
            'quantity': 2,
            'unitPriceMinor': 175000,
            'lineTotalMinor': 350000,
          }
        ],
      );

      await tester.pumpWidget(
        MaterialApp(
          home: PosReceiptScreen(
            businessName: 'মেসার্স ভাই ভাই এন্টারপ্রাইজ',
            checkout: checkout,
          ),
        ),
      );

      expect(find.text('মেসার্স ভাই ভাই এন্টারপ্রাইজ'), findsOneWidget);
      expect(find.text('RCP-20261108-001'), findsOneWidget);
      expect(find.text('INV-20261108-001'), findsOneWidget);
      expect(find.text('করিম সাহেব'), findsOneWidget);
      expect(find.text('মিনিকেট চাল ২৫ কেজি'), findsOneWidget);
      expect(find.text('৳৩,৪০০.০০'), findsOneWidget); // Total
    });

    test('PosController in-memory cart operations work correctly', () {
      final controller = PosController();
      controller.clearCart();

      final p1 = PosProductModel(
        id: 'p1',
        sku: 'SKU1',
        name: 'Item 1',
        productType: 'PHYSICAL',
        sellingPriceMinor: 10000,
        availableStock: 10,
        unit: 'pcs',
        status: 'ACTIVE',
        isLowStock: false,
      );

      final p2 = PosProductModel(
        id: 'p2',
        sku: 'SKU2',
        name: 'Item 2',
        productType: 'PHYSICAL',
        sellingPriceMinor: 25000,
        availableStock: 5,
        unit: 'pcs',
        status: 'ACTIVE',
        isLowStock: false,
      );

      controller.addToCart(p1);
      controller.addToCart(p1);
      expect(controller.cartItemsCount, equals(2));
      expect(controller.cartSubtotalMinor, equals(20000));

      controller.addToCart(p2);
      expect(controller.cartItemsCount, equals(3));
      expect(controller.cartSubtotalMinor, equals(45000));

      // Increase quantity of p1
      controller.updateCartQuantity('p1', 3);
      expect(controller.cartItemsCount, equals(4));
      expect(controller.cartSubtotalMinor, equals(55000));

      // Set order discount
      controller.setOrderDiscount(5000);
      expect(controller.orderDiscountMinor, equals(5000));

      // Remove p2
      controller.removeFromCart('p2');
      expect(controller.cartItemsCount, equals(3));
      expect(controller.cartSubtotalMinor, equals(30000));

      controller.clearCart();
      expect(controller.cartItemsCount, equals(0));
      expect(controller.cartSubtotalMinor, equals(0));
    });
  });
}
