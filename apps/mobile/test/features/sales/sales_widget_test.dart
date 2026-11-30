import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/invoices/models/invoice_models.dart';
import 'package:techytally/features/invoices/widgets/invoice_status_badge.dart';
import 'package:techytally/features/invoices/widgets/payment_status_badge.dart';
import 'package:techytally/features/invoices/widgets/invoice_totals_panel.dart';
import 'package:techytally/features/invoices/widgets/printable_invoice_widget.dart';
import 'package:techytally/features/sales/models/sales_models.dart';
import 'package:techytally/features/sales/screens/record_customer_payment_screen.dart';

void main() {
  group('Sales & Invoice Mobile Widgets Tests', () {
    testWidgets('InvoiceStatusBadge renders ISSUED, DRAFT and VOID labels', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                InvoiceStatusBadge(status: 'ISSUED', isBengali: true),
                InvoiceStatusBadge(status: 'DRAFT', isBengali: true),
                InvoiceStatusBadge(status: 'VOID', isBengali: true),
              ],
            ),
          ),
        ),
      );

      expect(find.text('ইস্যু করা'), findsOneWidget);
      expect(find.text('খসড়া'), findsOneWidget);
      expect(find.text('বাতিল'), findsOneWidget);
    });

    testWidgets('PaymentStatusBadge renders PAID, PARTIALLY_PAID and UNPAID labels', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                PaymentStatusBadge(status: 'PAID', isBengali: true),
                PaymentStatusBadge(status: 'PARTIALLY_PAID', isBengali: true),
                PaymentStatusBadge(status: 'UNPAID', isBengali: true),
              ],
            ),
          ),
        ),
      );

      expect(find.text('পরিশোধিত'), findsOneWidget);
      expect(find.text('আংশিক পরিশোধ'), findsOneWidget);
      expect(find.text('বকেয়া'), findsOneWidget);
    });

    testWidgets('InvoiceTotalsPanel renders subtotal, discount, total and balance due', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: InvoiceTotalsPanel(
              subtotalMinor: 500000,
              discountMinor: 50000,
              taxMinor: 0,
              totalMinor: 450000,
              paidMinor: 200000,
              outstandingMinor: 250000,
              isBengali: true,
            ),
          ),
        ),
      );

      expect(find.text('সাবটোটাল'), findsOneWidget);
      expect(find.text('ছাড়'), findsOneWidget);
      expect(find.text('সর্বমোট'), findsOneWidget);
      expect(find.text('পরিশোধিত'), findsOneWidget);
      expect(find.text('বকেয়া'), findsOneWidget);
    });

    testWidgets('PrintableInvoiceWidget renders invoice header, items, totals and signatures', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: PrintableInvoiceWidget(
              invoiceNumber: 'SALE-2026-000099',
              partnerName: 'Shampa Store',
              isCustomer: true,
              date: '2026-11-08',
              dueDate: '2026-12-08',
              paymentType: 'CREDIT',
              invoiceStatus: 'ISSUED',
              paymentStatus: 'UNPAID',
              lineItems: [
                InvoiceLineItemModel(
                  productName: 'Aromatic Rice 5kg',
                  quantity: 4,
                  unit: 'BAG',
                  unitPriceMinor: 65000,
                  lineTotalMinor: 260000,
                ),
              ],
              subtotalMinor: 260000,
              discountMinor: 0,
              taxMinor: 0,
              totalMinor: 260000,
              paidMinor: 0,
              outstandingMinor: 260000,
              businessName: 'Khan Enterprises',
              isBengali: true,
            ),
          ),
        ),
      );

      expect(find.text('Khan Enterprises'), findsOneWidget);
      expect(find.text('বিক্রয় চালান'), findsOneWidget);
      expect(find.text('#SALE-2026-000099'), findsOneWidget);
      expect(find.text('Shampa Store'), findsOneWidget);
      expect(find.text('1. Aromatic Rice 5kg (4 BAG)'), findsOneWidget);
      expect(find.text('গ্রাহকের স্বাক্ষর'), findsOneWidget);
      expect(find.text('অনুমোদিত স্বাক্ষর'), findsOneWidget);
    });

    testWidgets('RecordCustomerPaymentScreen blocks overpayment exceeding outstanding balance', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final dummyInvoice = SalesInvoiceModel(
        publicId: 'sinv_test_1',
        businessPublicId: 'biz_123',
        invoiceNumber: 'SALE-2026-000001',
        customerPublicId: 'cust_1',
        customerName: 'Karim Traders',
        invoiceDate: '2026-11-08T00:00:00Z',
        dueDate: '2026-12-08T00:00:00Z',
        paymentType: 'CREDIT',
        lineItems: [],
        subtotalMinor: 100000,
        totalMinor: 100000,
        paidMinor: 0,
        outstandingMinor: 100000, // 1,000.00 BDT
        invoiceStatus: 'ISSUED',
        paymentStatus: 'UNPAID',
        createdAt: '2026-11-08T00:00:00Z',
        updatedAt: '2026-11-08T00:00:00Z',
      );

      await tester.pumpWidget(
        MaterialApp(
          home: RecordCustomerPaymentScreen(
            businessId: 'biz_123',
            invoice: dummyInvoice,
          ),
        ),
      );

      // Try entering 2000.00 (which exceeds 1000.00)
      final textFinder = find.byType(TextFormField).first;
      await tester.enterText(textFinder, '2000.00');

      final submitBtn = find.text('পেমেন্ট জমা করুন');
      await tester.ensureVisible(submitBtn);
      await tester.tap(submitBtn);
      await tester.pumpAndSettle();

      expect(find.textContaining('পেমেন্টের পরিমাণ বকেয়া'), findsOneWidget);
    });
  });
}
