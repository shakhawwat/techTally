import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/core/utils/money_formatter.dart';
import 'package:techytally/features/khata/models/contact_model.dart';
import 'package:techytally/features/khata/models/khata_transaction_model.dart';
import 'package:techytally/features/khata/screens/add_edit_contact_screen.dart';
import 'package:techytally/features/khata/screens/customer_payment_screen.dart';
import 'package:techytally/features/khata/screens/contact_details_screen.dart';

void main() {
  group('MoneyFormatter & Minor Currency Tests', () {
    test('converts Bengali numerals to English and back cleanly', () {
      expect(MoneyFormatter.toEnglishDigits('১২৩৪৫৬৭৮৯০'), '1234567890');
      expect(MoneyFormatter.toBengaliDigits('1234567890'), '১২৩৪৫৬৭৮৯০');
    });

    test('parses Bengali and English decimal strings to exact integer poisha', () {
      expect(MoneyFormatter.parseToPoisha('1000.50'), 100050);
      expect(MoneyFormatter.parseToPoisha('১০০০.৫০'), 100050);
      expect(MoneyFormatter.parseToPoisha('৳ 500'), 50000);
      expect(MoneyFormatter.parseToPoisha('৳ ৫০০.২৫'), 50025);
    });

    test('formats minor integer poisha with Indian comma grouping without floating point math', () {
      expect(MoneyFormatter.formatPoisha(100050, isBengali: false), '৳1,000.50');
      expect(MoneyFormatter.formatPoisha(100050, isBengali: true), '৳১,০০০.৫০');
      expect(MoneyFormatter.formatPoisha(123456789, isBengali: false), '৳12,34,567.89');
    });

    test('rejects negative or malformed string inputs in parseToPoisha', () {
      expect(() => MoneyFormatter.parseToPoisha('-500'), throwsA(isA<FormatException>()));
      expect(() => MoneyFormatter.parseToPoisha('abc'), throwsA(isA<FormatException>()));
      expect(() => MoneyFormatter.parseToPoisha('10.123'), throwsA(isA<FormatException>()));
    });
  });

  group('Khata Models Serialization Tests', () {
    test('ContactModel parses correctly and flags contact roles', () {
      final json = {
        'id': 'cnt_001',
        'businessId': 'biz_001',
        'name': 'Haji Enterprise',
        'contactType': 'BOTH',
        'receivableDueMinor': 500000,
        'payableDueMinor': 200000,
        'isArchived': false,
        'createdAt': '2026-11-07T12:00:00Z',
        'updatedAt': '2026-11-07T12:00:00Z',
      };
      final contact = ContactModel.fromJson(json);
      expect(contact.isCustomer, isTrue);
      expect(contact.isSupplier, isTrue);
      expect(contact.isBoth, isTrue);
      expect(contact.receivableDueMinor, 500000);
      expect(contact.payableDueMinor, 200000);
    });

    test('KhataStatementEntryModel parses debit and credit entries with running balances', () {
      final json = {
        'id': 'tx_001',
        'transactionType': 'CREDIT_SALE',
        'date': '2026-11-07T12:00:00Z',
        'reference': 'INV-101',
        'description': 'Credit Sale',
        'debitMinor': 100000,
        'creditMinor': 0,
        'runningBalanceMinor': 100000,
        'isReversed': false,
      };
      final entry = KhataStatementEntryModel.fromJson(json);
      expect(entry.debitMinor, 100000);
      expect(entry.creditMinor, 0);
      expect(entry.runningBalanceMinor, 100000);
      expect(entry.isReversed, isFalse);
    });
  });

  group('Khata Screens Widget Validation Tests', () {
    testWidgets('AddEditContactScreen validates required name field', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      await tester.pumpWidget(
        const MaterialApp(
          home: AddEditContactScreen(),
        ),
      );
      await tester.pump();

      // Tap save without filling required name
      final saveBtn = find.widgetWithText(ElevatedButton, 'সংরক্ষণ করুন');
      expect(saveBtn, findsOneWidget);
      await tester.ensureVisible(saveBtn);
      await tester.tap(saveBtn);
      await tester.pumpAndSettle();

      // Validation error message appears
      expect(find.text('পূর্ণ নাম প্রদান করুন'), findsOneWidget);
    });

    testWidgets('ContactDetailsScreen renders isolated receivable and payable dues for BOTH type contact', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final contact = ContactModel(
        id: 'cnt_both',
        businessId: 'biz_01',
        name: 'Combined Trader',
        phone: '01711223344',
        contactType: 'BOTH',
        receivableDueMinor: 150000,
        payableDueMinor: 80000,
        isArchived: false,
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: ContactDetailsScreen(initialContact: contact),
        ),
      );
      await tester.pump();

      // Both dues must be present without netting
      expect(find.text('Combined Trader'), findsNWidgets(2)); // in AppBar and Header
      expect(find.text('কাস্টমার আপনাকে দেবে'), findsOneWidget);
      expect(find.text('আপনি সাপ্লায়ারকে দেবেন'), findsOneWidget);
    });

    testWidgets('CustomerPaymentScreen blocks client-side overpayment exceeding balance', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final customer = ContactModel(
        id: 'cnt_cust',
        businessId: 'biz_01',
        name: 'Rahim Store',
        contactType: 'CUSTOMER',
        receivableDueMinor: 40000, // 400.00 BDT
        payableDueMinor: 0,
        isArchived: false,
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: CustomerPaymentScreen(initialContact: customer),
        ),
      );
      await tester.pump();

      // Enter 500 BDT which exceeds 400 BDT
      final amountField = find.byType(TextFormField).first;
      await tester.enterText(amountField, '500');

      final submitBtn = find.widgetWithText(ElevatedButton, 'টাকা পেলাম');
      expect(submitBtn, findsOneWidget);
      await tester.ensureVisible(submitBtn);
      await tester.tap(submitBtn);
      await tester.pumpAndSettle();

      // Overpayment guard error displayed
      expect(find.text('আদায়ের পরিমাণ বর্তমান বাকি থেকে বেশি হতে পারে না'), findsOneWidget);
    });
  });
}
