import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/invoices/models/invoice_models.dart';
import 'package:techytally/features/invoices/widgets/printable_invoice_widget.dart';
import 'package:techytally/features/purchases/models/purchases_models.dart';
import 'package:techytally/features/purchases/screens/record_supplier_payment_screen.dart';

void main() {
  group('Purchases Mobile Widgets & Models Tests', () {
    test('PurchasesSummaryModel deserializes JSON correctly', () {
      final json = {
        'totalPurchasesMinor': 8500000,
        'cashPurchasesMinor': 3500000,
        'creditPurchasesMinor': 5000000,
        'outstandingPayablesMinor': 2000000,
        'totalInvoicesCount': 15,
        'unpaidInvoicesCount': 3,
        'partiallyPaidInvoicesCount': 2,
        'paidInvoicesCount': 10,
        'currency': 'BDT',
      };

      final summary = PurchasesSummaryModel.fromJson(json);
      expect(summary.totalPurchasesMinor, 8500000);
      expect(summary.cashPurchasesMinor, 3500000);
      expect(summary.creditPurchasesMinor, 5000000);
      expect(summary.outstandingPayablesMinor, 2000000);
      expect(summary.totalInvoicesCount, 15);
      expect(summary.unpaidInvoicesCount, 3);
      expect(summary.paidInvoicesCount, 10);
    });

    test('PurchaseInvoiceModel deserializes with line items', () {
      final json = {
        'publicId': 'pinv_99',
        'businessPublicId': 'biz_1',
        'invoiceNumber': 'PUR-2026-000099',
        'supplierPublicId': 'sup_1',
        'supplierName': 'City Flour Mills',
        'supplierInvoiceReference': 'CFM-441',
        'purchaseDate': '2026-11-08T00:00:00Z',
        'dueDate': '2026-12-08T00:00:00Z',
        'currency': 'BDT',
        'paymentType': 'CREDIT',
        'lineItems': [
          {
            'productPublicId': 'prd_flour',
            'productName': 'Atta 2kg',
            'quantity': 20,
            'unit': 'BAG',
            'unitPriceMinor': 12000,
            'lineDiscountMinor': 0,
            'lineTaxMinor': 0,
            'lineTotalMinor': 240000,
          }
        ],
        'subtotalMinor': 240000,
        'discountMinor': 0,
        'taxMinor': 0,
        'totalMinor': 240000,
        'paidMinor': 40000,
        'outstandingMinor': 200000,
        'invoiceStatus': 'ISSUED',
        'paymentStatus': 'PARTIALLY_PAID',
        'createdAt': '2026-11-08T00:00:00Z',
        'updatedAt': '2026-11-08T00:00:00Z',
      };

      final invoice = PurchaseInvoiceModel.fromJson(json);
      expect(invoice.publicId, 'pinv_99');
      expect(invoice.invoiceNumber, 'PUR-2026-000099');
      expect(invoice.supplierName, 'City Flour Mills');
      expect(invoice.lineItems.length, 1);
      expect(invoice.lineItems.first.productName, 'Atta 2kg');
      expect(invoice.totalMinor, 240000);
      expect(invoice.outstandingMinor, 200000);
    });

    testWidgets('PrintableInvoiceWidget renders purchase bill with supplier and ref', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PrintableInvoiceWidget(
              invoiceNumber: 'PUR-2026-000077',
              partnerName: 'Fresh Sugar Co',
              isCustomer: false,
              date: '2026-11-08',
              dueDate: '2026-12-08',
              paymentType: 'CREDIT',
              invoiceStatus: 'ISSUED',
              paymentStatus: 'UNPAID',
              lineItems: [
                InvoiceLineItemModel(
                  productName: 'Sugar 50kg Bag',
                  quantity: 5,
                  unit: 'BAG',
                  unitPriceMinor: 600000,
                  lineTotalMinor: 3000000,
                ),
              ],
              subtotalMinor: 3000000,
              discountMinor: 0,
              taxMinor: 0,
              totalMinor: 3000000,
              paidMinor: 0,
              outstandingMinor: 3000000,
              businessName: 'Apex Supermarket',
              isBengali: true,
            ),
          ),
        ),
      );

      expect(find.text('Apex Supermarket'), findsOneWidget);
      expect(find.text('ক্রয় বিল'), findsOneWidget);
      expect(find.text('#PUR-2026-000077'), findsOneWidget);
      expect(find.text('Fresh Sugar Co'), findsOneWidget);
      expect(find.text('1. Sugar 50kg Bag (5 BAG)'), findsOneWidget);
    });

    testWidgets('RecordSupplierPaymentScreen blocks overpayment exceeding bill balance', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final dummyBill = PurchaseInvoiceModel(
        publicId: 'pinv_test_1',
        businessPublicId: 'biz_123',
        invoiceNumber: 'PUR-2026-000001',
        supplierPublicId: 'sup_1',
        supplierName: 'Meghna Oil',
        purchaseDate: '2026-11-08T00:00:00Z',
        dueDate: '2026-12-08T00:00:00Z',
        paymentType: 'CREDIT',
        lineItems: [],
        subtotalMinor: 150000,
        totalMinor: 150000,
        paidMinor: 0,
        outstandingMinor: 150000, // 1,500.00 BDT
        invoiceStatus: 'ISSUED',
        paymentStatus: 'UNPAID',
        createdAt: '2026-11-08T00:00:00Z',
        updatedAt: '2026-11-08T00:00:00Z',
      );

      await tester.pumpWidget(
        MaterialApp(
          home: RecordSupplierPaymentScreen(
            businessId: 'biz_123',
            invoice: dummyBill,
          ),
        ),
      );

      // Try entering 3000.00 (which exceeds 1500.00)
      final textFinder = find.byType(TextFormField).first;
      await tester.enterText(textFinder, '3000.00');

      final submitBtn = find.text('পরিশোধ নিশ্চিত করুন');
      await tester.ensureVisible(submitBtn);
      await tester.tap(submitBtn);
      await tester.pumpAndSettle();

      expect(find.textContaining('পরিশোধের পরিমাণ বকেয়া দেনা'), findsOneWidget);
    });
  });
}
