import 'package:flutter/material.dart';
import '../storage/secure_storage_service.dart';

class LocaleController extends ValueNotifier<Locale> {
  static final LocaleController _instance = LocaleController._internal();
  factory LocaleController() => _instance;

  static const String _storageKey = 'preferred_language';
  final SecureStorageService _storage = SecureStorageService();

  LocaleController._internal() : super(const Locale('bn', 'BD'));

  ValueNotifier<Locale> get localeNotifier => this;
  String get currentLanguageCode => value.languageCode;
  bool get isBengali => value.languageCode == 'bn';

  Future<void> initialize() async {
    final saved = await _storage.read(_storageKey);
    if (saved != null && (saved == 'en' || saved == 'bn')) {
      value = Locale(saved, saved == 'bn' ? 'BD' : 'US');
    }
  }

  Future<void> setLocale(String languageCode) async {
    if (languageCode != 'bn' && languageCode != 'en') return;
    value = Locale(languageCode, languageCode == 'bn' ? 'BD' : 'US');
    await _storage.write(_storageKey, languageCode);
  }

  Future<void> toggleLocale() async {
    final next = value.languageCode == 'bn' ? 'en' : 'bn';
    await setLocale(next);
  }

  Future<void> toggleLanguage() async {
    await toggleLocale();
  }
}
