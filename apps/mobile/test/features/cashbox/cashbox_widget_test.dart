import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/cashbox/models/cashbox_models.dart';
import 'package:techytally/features/cashbox/widgets/cash_summary_card.dart';
import 'package:techytally/features/cashbox/widgets/cash_transaction_tile.dart';

void main() {
  group('Cashbox Mobile Widgets Tests', () {
    testWidgets('CashSummaryCard renders formatted balance and labels', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: CashSummaryCard(
              title: 'বর্তমান নগদ',
              amountFormatted: '৳১,৪০০.০০',
              subtitle: 'জেনারেল লেজার ক্যাশ',
              type: 'balance',
            ),
          ),
        ),
      );

      expect(find.text('বর্তমান নগদ'), findsOneWidget);
      expect(find.text('৳১,৪০০.০০'), findsOneWidget);
      expect(find.text('জেনারেল লেজার ক্যাশ'), findsOneWidget);
    });

    testWidgets('CashTransactionTile renders inflow and outflow items correctly', (tester) async {
      final txIn = CashTransactionItemModel(
        id: 'csh_1',
        businessId: 'biz_1',
        journalEntryId: 'jrn_1',
        sourceType: 'CASH_VOUCHER',
        sourceReference: 'REC-001',
        transactionType: 'INCOME',
        direction: 'INFLOW',
        amountPoisha: 50000,
        description: 'Counter Cash Sale',
        transactionDate: '2026-11-08T02:00:00Z',
        isReversed: false,
        runningBalancePoisha: 140000,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CashTransactionTile(
              transaction: txIn,
              isBengali: true,
            ),
          ),
        ),
      );

      expect(find.text('Counter Cash Sale'), findsOneWidget);
      expect(find.text('+৳500.00'), findsOneWidget);
      expect(find.text('ব্যালেন্স: ৳1400.00'), findsOneWidget);
    });

    testWidgets('CashTransactionTile shows reversal strike-through when reversed', (tester) async {
      final txRev = CashTransactionItemModel(
        id: 'csh_2',
        businessId: 'biz_1',
        journalEntryId: 'jrn_2',
        sourceType: 'CASH_VOUCHER',
        sourceReference: 'EXP-001',
        transactionType: 'EXPENSE',
        direction: 'OUTFLOW',
        amountPoisha: 20000,
        description: 'Office tea',
        transactionDate: '2026-11-08T02:00:00Z',
        isReversed: true,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CashTransactionTile(
              transaction: txRev,
              isBengali: false,
            ),
          ),
        ),
      );

      expect(find.text('Office tea'), findsOneWidget);
      expect(find.text('-৳200.00'), findsOneWidget);
      expect(find.byIcon(Icons.block), findsOneWidget);
    });
  });
}
