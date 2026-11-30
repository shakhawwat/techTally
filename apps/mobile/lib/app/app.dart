import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import '../core/constants/app_constants.dart';
import '../core/localization/locale_controller.dart';
import '../core/theme/app_theme.dart';
import '../features/auth/screens/auth_loading_screen.dart';

class TechyTallyApp extends StatelessWidget {
  const TechyTallyApp({super.key});

  @override
  Widget build(BuildContext context) {
    final localeController = LocaleController();

    return ValueListenableBuilder<Locale>(
      valueListenable: localeController.localeNotifier,
      builder: (context, locale, _) {
        return MaterialApp(
          title: AppConstants.appName,
          debugShowCheckedModeBanner: false,
          theme: AppTheme.lightTheme,
          locale: locale,
          supportedLocales: AppConstants.supportedLocales,
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          home: const AuthLoadingScreen(),
        );
      },
    );
  }
}
