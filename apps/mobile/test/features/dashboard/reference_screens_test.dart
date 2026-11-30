import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/features/khata/widgets/business_tools_grid.dart';
import 'package:techytally/features/payments/screens/wallet_screen.dart';
import 'package:techytally/features/dashboard/presentation/menu_screen.dart';

void main() {
  group('Screen A: Business Tools Grid Tests', () {
    testWidgets('renders all 8 business shortcut tools with Bengali labels', (tester) async {
      bool switched = false;
      bool cashboxOpened = false;
      bool inventoryOpened = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: BusinessToolsGrid(
              onSwitchBusiness: () => switched = true,
              onOpenCashbox: () => cashboxOpened = true,
              onOpenInventory: () => inventoryOpened = true,
            ),
          ),
        ),
      );

      // Verify the 8 tools exist
      expect(find.text('মাল্টি ব্যবসা'), findsOneWidget);
      expect(find.text('স্টক হিসাব'), findsOneWidget);
      expect(find.text('ব্যবসার নোট'), findsOneWidget);
      expect(find.text('গ্রুপ তাগাদা'), findsOneWidget);
      expect(find.text('QR কোড'), findsOneWidget);
      expect(find.text('ডাটা ব্যাকআপ'), findsOneWidget);
      expect(find.text('খাতা মেসেজ'), findsOneWidget);
      expect(find.text('ক্যাশবক্স'), findsOneWidget);

      // Tap Multi-Business
      await tester.tap(find.text('মাল্টি ব্যবসা'));
      await tester.pumpAndSettle();
      expect(switched, isTrue);

      // Tap Cashbox
      await tester.tap(find.text('ক্যাশবক্স'));
      await tester.pumpAndSettle();
      expect(cashboxOpened, isTrue);

      // Tap Stock Accounting (calls onOpenInventory callback)
      await tester.tap(find.text('স্টক হিসাব'));
      await tester.pumpAndSettle();
      expect(inventoryOpened, isTrue);
    });
  });

  group('Screen B: Wallet Screen Tests', () {
    testWidgets('renders hero wallet balance, regulatory notice, and 8 services', (tester) async {
      tester.view.physicalSize = const Size(800, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: WalletScreen(),
          ),
        ),
      );

      expect(find.text('ওয়ালেট ব্যালেন্স'), findsOneWidget);
      expect(find.text('৳ ০.০০'), findsOneWidget);
      expect(find.text('আর্কিটেকচার ও নিয়ন্ত্রক সতর্কতা'), findsOneWidget);
      expect(find.textContaining('অভ্যন্তরীণ ক্যাশবক্স কোনো নিয়ন্ত্রিত ই-ওয়ালেট নয়'), findsOneWidget);

      // Verify all 8 payment services
      expect(find.text('টাকা যোগ'), findsOneWidget);
      expect(find.text('সেন্ড মানি'), findsOneWidget);
      expect(find.text('ব্যাংক ট্রান্সফার'), findsOneWidget);
      expect(find.text('ওয়ালেট ট্রান্সফার'), findsOneWidget);
      expect(find.text('মোবাইল রিচার্জ'), findsOneWidget);
      expect(find.text('মার্চেন্ট পেমেন্ট'), findsOneWidget);
      expect(find.text('কিউআর কোড'), findsOneWidget);
      expect(find.text('বিল পেমেন্ট'), findsOneWidget);

      // Tap a service (e.g. টাকা যোগ) to test "Integration Required" sheet
      await tester.tap(find.text('টাকা যোগ'));
      await tester.pumpAndSettle();

      expect(find.text('ইন্টিগ্রেশন প্রয়োজন (Integration Required)'), findsOneWidget);
      expect(find.textContaining('বাংলাদেশ ব্যাংক অনুমোদিত'), findsOneWidget);
      expect(find.text('বুঝেছি'), findsOneWidget);

      await tester.tap(find.text('বুঝেছি'));
      await tester.pumpAndSettle();
    });
  });

  group('Screen C: Menu Screen Tests', () {
    testWidgets('renders all 6 menu sections and handles interaction', (tester) async {
      tester.view.physicalSize = const Size(800, 1600);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      bool switched = false;
      bool added = false;
      bool navigatedToKhata = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MenuScreen(
              onSwitchBusiness: () => switched = true,
              onAddBusiness: () => added = true,
              onNavigateToKhata: () => navigatedToKhata = true,
            ),
          ),
        ),
      );

      // Verify section titles
      expect(find.text('প্রিমিয়াম ও প্যাকেজ'), findsOneWidget);
      expect(find.text('হিসাব (Accounts)'), findsOneWidget);
      expect(find.text('ব্যবসার হিসাব'), findsOneWidget);
      expect(find.text('টুলস ও সেটিংস'), findsOneWidget);
      expect(find.text('সেশন ব্যবস্থাপনা'), findsOneWidget);

      // Verify items
      expect(find.text('চার্ট অব অ্যাকাউন্টস'), findsOneWidget);
      expect(find.text('ট্রানজেকশন হিস্ট্রি'), findsOneWidget);
      expect(find.text('বাকি হিসাব'), findsOneWidget);
      expect(find.text('লগআউট'), findsOneWidget);

      // Tap Switch Business button
      await tester.tap(find.text('ব্যবসা পরিবর্তন করুন'));
      await tester.pumpAndSettle();
      expect(switched, isTrue);

      // Tap Add Business button
      await tester.tap(find.text('+ নতুন ব্যবসা যোগ করুন'));
      await tester.pumpAndSettle();
      expect(added, isTrue);

      // Tap Due Accounts
      await tester.tap(find.text('বাকি হিসাব'));
      await tester.pumpAndSettle();
      expect(navigatedToKhata, isTrue);
    });
  });
}
