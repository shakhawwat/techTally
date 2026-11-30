import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/reports/models/report_models.dart';
import 'package:techytally/features/reports/widgets/report_kpi_card.dart';
import 'package:techytally/features/reports/widgets/reconciliation_banner.dart';
import 'package:techytally/features/reports/screens/reports_overview_screen.dart';

void main() {
  group('Reports Mobile Widgets & State Tests', () {
    testWidgets('ReportKpiCard renders title, Bengali currency and subtitle', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: ReportKpiCard(
              title: 'মোট রাজস্ব / বিক্রি',
              amountMinor: 5000000, // ৳50,000.00 -> ৳৫০,০০০.০০
              subtitle: 'বিক্রি ও সেবা আয়',
              valueColor: Color(0xFF0F172A),
            ),
          ),
        ),
      );

      expect(find.text('মোট রাজস্ব / বিক্রি'), findsOneWidget);
      expect(find.text('৳৫০,০০০.০০'), findsOneWidget);
      expect(find.text('বিক্রি ও সেবা আয়'), findsOneWidget);
    });

    testWidgets('ReconciliationBanner renders balanced green state', (tester) async {
      bool detailsTapped = false;
      final recon = ReportReconciliationResult(
        businessId: 'biz-1',
        overallStatus: 'BALANCED',
        checks: [
          ReconciliationCheckItem(
            checkName: 'TRIAL_BALANCE_EQUALITY',
            description: 'Debits match credits',
            differenceMinor: 0,
            isMatched: true,
          ),
        ],
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ReconciliationBanner(
              reconciliation: recon,
              onViewDetails: () => detailsTapped = true,
            ),
          ),
        ),
      );

      expect(find.text('৭টি আর্থিক হিসাব নিরীক্ষা সফল'), findsOneWidget);
      expect(find.text('ট্রায়াল ব্যালেন্স, ব্যালেন্স শিট ও ক্যাশ সমতা ১০০% নিখুঁত'), findsOneWidget);
      expect(find.text('নিরীক্ষা'), findsOneWidget);

      await tester.tap(find.text('নিরীক্ষা'));
      expect(detailsTapped, isTrue);
    });

    testWidgets('ReconciliationBanner renders warning on discrepancy', (tester) async {
      final recon = ReportReconciliationResult(
        businessId: 'biz-1',
        overallStatus: 'DISCREPANCY_DETECTED',
        checks: [
          ReconciliationCheckItem(
            checkName: 'TRIAL_BALANCE_EQUALITY',
            description: 'Debits do not match credits',
            differenceMinor: 50000,
            isMatched: false,
          ),
        ],
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ReconciliationBanner(
              reconciliation: recon,
            ),
          ),
        ),
      );

      expect(find.text('আর্থিক অসঙ্গতি সনাক্ত হয়েছে'), findsOneWidget);
      expect(find.text('পুনরায় নিরীক্ষা এবং সামঞ্জস্য প্রয়োজন'), findsOneWidget);
    });

    testWidgets('ReportsOverviewScreen renders top bar, chips and tabs', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: ReportsOverviewScreen(
            businessId: 'biz-test-01',
            businessName: 'টেকি স্টোর',
          ),
        ),
      );

      // Verify AppBar title and business name
      expect(find.text('ব্যবসার রিপোর্ট ও বিশ্লেষণ'), findsOneWidget);
      expect(find.text('টেকি স্টোর'), findsOneWidget);

      // Verify preset chips
      expect(find.text('এই মাস'), findsOneWidget);
      expect(find.text('আজ'), findsOneWidget);
      expect(find.text('এই সপ্তাহ'), findsOneWidget);
      expect(find.text('এই বছর'), findsOneWidget);
      expect(find.text('সর্বকাল'), findsOneWidget);

      // Verify sub-tabs
      expect(find.text('সারসংক্ষেপ'), findsOneWidget);
      expect(find.text('লাভ-ক্ষতি'), findsOneWidget);
      expect(find.text('ব্যালেন্স শিট'), findsOneWidget);
      expect(find.text('নগদ প্রবাহ'), findsOneWidget);
      expect(find.text('বকেয়া ও দেনা'), findsOneWidget);
      expect(find.text('রেওয়ামিল'), findsOneWidget);
      expect(find.text('নিরীক্ষা'), findsOneWidget);
    });

    test('ReportModels JSON deserialization parses integer minor units correctly', () {
      final json = {
        'businessId': 'biz-101',
        'businessName': 'Techy Shop',
        'currency': 'BDT',
        'generatedAt': '2026-11-08T12:00:00.000Z',
        'metrics': {
          'totalRevenueMinor': 10000000,
          'totalExpensesMinor': 2000000,
          'grossProfitMinor': 4000000,
          'netProfitMinor': 2000000,
          'cashBalanceMinor': 1500000,
          'receivablesDueMinor': 800000,
          'payablesDueMinor': 500000,
          'inventoryValuationMinor': 3000000,
          'todaySalesMinor': 2500000,
          'todaySalesCount': 20,
        },
        'salesTrend': [],
        'topProducts': [],
        'lowStockAlerts': [],
      };

      final summary = OwnerDashboardSummary.fromJson(json);

      expect(summary.businessId, 'biz-101');
      expect(summary.metrics.totalRevenueMinor, 10000000);
      expect(summary.metrics.grossProfitMinor, 4000000);
      expect(summary.metrics.netProfitMinor, 2000000);
      // Net worth = inventory (3M) + cash (1.5M) + rec (0.8M) - pay (0.5M) = 4.8M (4800000)
      expect(summary.metrics.netWorthMinor, 4800000);
    });

    test('ProfitLossStatement parses revenue, COGS and expenses accurately', () {
      final json = {
        'businessId': 'biz-101',
        'currency': 'BDT',
        'generatedAt': '2026-11-08T12:00:00.000Z',
        'revenue': {
          'accounts': [
            {
              'accountId': 'acc-1',
              'accountCode': '4000',
              'accountName': 'বিক্রয় আয়',
              'accountType': 'INCOME',
              'amountMinor': 5000000,
              'formattedAmount': '৳50,000.00',
            }
          ],
          'totalRevenueMinor': 5000000,
        },
        'costOfGoodsSold': {
          'accounts': [],
          'totalCogsMinor': 3000000,
        },
        'grossProfitMinor': 2000000,
        'operatingExpenses': {
          'accounts': [],
          'totalExpensesMinor': 500000,
        },
        'netOperatingIncomeMinor': 1500000,
        'netProfitMinor': 1500000,
      };

      final pl = ProfitLossStatement.fromJson(json);
      expect(pl.totalRevenueMinor, 5000000);
      expect(pl.totalCogsMinor, 3000000);
      expect(pl.grossProfitMinor, 2000000);
      expect(pl.netProfitMinor, 1500000);
      expect(pl.revenueAccounts.length, 1);
      expect(pl.revenueAccounts.first.accountCode, '4000');
    });
  });
}
