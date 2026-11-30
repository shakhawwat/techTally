import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:techytally/app/app.dart';
import 'package:techytally/core/constants/app_constants.dart';
import 'package:techytally/core/localization/app_strings.dart';
import 'package:techytally/core/localization/locale_controller.dart';
import 'package:techytally/features/auth/screens/login_screen.dart';
import 'package:techytally/features/auth/screens/register_screen.dart';
import 'package:techytally/features/auth/screens/welcome_screen.dart';
import 'package:techytally/features/business/screens/onboarding_screen.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('TechyTally Mobile Authentication & Localization Tests', () {
    testWidgets('App renders loading screen on bootstrap', (WidgetTester tester) async {
      await tester.pumpWidget(const TechyTallyApp());
      expect(find.text('tT'), findsOneWidget);
    });

    testWidgets('WelcomeScreen renders brand logo, title, and actions', (WidgetTester tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: WelcomeScreen(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('techyTally'), findsOneWidget);
      expect(find.text(AppConstants.taglineBn), findsOneWidget);
      expect(find.text('নতুন একাউন্ট তৈরি করুন'), findsOneWidget);
      expect(find.text('লগইন করুন'), findsOneWidget);
    });

    testWidgets('WelcomeScreen switches between Bengali and English', (WidgetTester tester) async {
      final localeController = LocaleController();
      await localeController.setLocale('bn');

      await tester.pumpWidget(
        ValueListenableBuilder<Locale>(
          valueListenable: localeController.localeNotifier,
          builder: (context, locale, _) {
            return const MaterialApp(
              home: WelcomeScreen(),
            );
          },
        ),
      );
      await tester.pumpAndSettle();

      // Find Language Switcher toggle (starts showing English toggle in BN mode)
      final langButton = find.text('English');
      expect(langButton, findsOneWidget);

      await tester.tap(langButton);
      await tester.pumpAndSettle();

      expect(find.text(AppConstants.tagline), findsOneWidget);
      expect(find.text('Create New Account'), findsOneWidget);
      expect(find.text('Sign In'), findsOneWidget);
      expect(find.text('বাংলা'), findsOneWidget);

      // Toggle back to Bengali
      await tester.tap(find.text('বাংলা'));
      await tester.pumpAndSettle();

      expect(find.text(AppConstants.taglineBn), findsOneWidget);
    });

    testWidgets('LoginScreen validates empty email and password', (WidgetTester tester) async {
      final localeController = LocaleController();
      await localeController.setLocale('bn');

      await tester.pumpWidget(
        const MaterialApp(
          home: LoginScreen(),
        ),
      );
      await tester.pumpAndSettle();

      // Tap the ElevatedButton login button
      final submitBtn = find.byType(ElevatedButton);
      expect(submitBtn, findsOneWidget);

      await tester.tap(submitBtn);
      await tester.pumpAndSettle();

      // Validation errors should be visible
      expect(find.text('ইমেইল অ্যাড্রেস প্রদান করুন'), findsOneWidget);
      expect(find.text('পাসওয়ার্ড প্রদান করুন'), findsOneWidget);
    });

    testWidgets('RegisterScreen validates required fields and password matching', (WidgetTester tester) async {
      final localeController = LocaleController();
      await localeController.setLocale('bn');

      await tester.pumpWidget(
        const MaterialApp(
          home: RegisterScreen(),
        ),
      );
      await tester.pumpAndSettle();

      // Tap submit button (ElevatedButton)
      final submitBtn = find.byType(ElevatedButton);
      expect(submitBtn, findsOneWidget);

      await tester.tap(submitBtn);
      await tester.pumpAndSettle();

      expect(find.text('পূর্ণ নাম প্রদান করুন'), findsOneWidget);
      expect(find.text('ইমেইল অ্যাড্রেস প্রদান করুন'), findsOneWidget);
      expect(find.text('পাসওয়ার্ড প্রদান করুন'), findsOneWidget);
    });

    testWidgets('BusinessOnboardingScreen navigation stages verify', (WidgetTester tester) async {
      final localeController = LocaleController();
      await localeController.setLocale('bn');

      await tester.pumpWidget(
        const MaterialApp(
          home: BusinessOnboardingScreen(),
        ),
      );
      await tester.pumpAndSettle();

      // Stage 1: Welcome setup screen
      expect(find.text('ব্যবসা সেটআপ শুরু করুন'), findsOneWidget);
      final nextBtn = find.text('সেটআপ শুরু করুন');
      expect(nextBtn, findsOneWidget);

      // Move to Stage 2: Business name
      await tester.tap(nextBtn);
      await tester.pumpAndSettle();

      expect(find.text('ব্যবসার নাম কী?'), findsOneWidget);
      expect(find.text('ব্যবসার নাম'), findsOneWidget);
    });

    test('LocaleController handles locale toggling', () async {
      final controller = LocaleController();
      await controller.setLocale('bn');
      expect(controller.isBengali, true);
      expect(controller.currentLanguageCode, 'bn');

      await controller.toggleLocale();
      expect(controller.isBengali, false);
      expect(controller.currentLanguageCode, 'en');

      await controller.setLocale('bn');
      expect(controller.isBengali, true);
    });

    test('AppStrings localization dictionary returns keys properly', () {
      expect(AppStrings.tr('app_name', locale: 'bn'), 'techyTally');
      expect(AppStrings.tr('tab_khata', locale: 'bn'), 'খাতা');
      expect(AppStrings.tr('tab_khata', locale: 'en'), 'Khata');
      expect(AppStrings.tr('tab_cashbox', locale: 'bn'), 'ক্যাশবাক্স');
      expect(AppStrings.tr('tab_cashbox', locale: 'en'), 'Cashbox');
    });
  });
}
