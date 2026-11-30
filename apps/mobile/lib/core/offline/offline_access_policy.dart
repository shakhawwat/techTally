import 'offline_types.dart';
import 'cache_metadata.dart';

class OfflineAccessPolicy {
  // Domain data types
  static const String typeProductCatalog = 'PRODUCT_CATALOG';
  static const String typeProductCategories = 'PRODUCT_CATEGORIES';
  static const String typeBusinessSettings = 'BUSINESS_SETTINGS';
  static const String typeFinancialSummary = 'FINANCIAL_SUMMARY';
  static const String typeKhataContacts = 'KHATA_CONTACTS';
  static const String typeBusinessNotes = 'BUSINESS_NOTES';
  static const String typeReportsOverview = 'REPORTS_OVERVIEW';

  // Prohibited financial write actions
  static const Set<String> financialMutationActions = {
    'CREDIT_SALE',
    'CUSTOMER_COLLECTION',
    'SUPPLIER_PAYMENT',
    'CREDIT_PURCHASE',
    'CASH_IN',
    'CASH_OUT',
    'CASH_TRANSFER',
    'INVENTORY_ADJUSTMENT',
    'STOCK_RECEIPT',
    'SALES_INVOICE_ISSUE',
    'PURCHASE_INVOICE_ISSUE',
    'POS_CHECKOUT',
    'INVOICE_PAYMENT',
    'JOURNAL_REVERSAL',
    'CASHBOX_RECONCILIATION_POST',
  };

  static DataClassification getClassification(String dataType) {
    switch (dataType) {
      case 'APP_LANGUAGE':
      case 'UI_PREFERENCES':
        return DataClassification.public;
      case typeProductCatalog:
      case typeProductCategories:
      case typeBusinessSettings:
        return DataClassification.operational;
      case typeFinancialSummary:
      case typeKhataContacts:
      case typeBusinessNotes:
      case typeReportsOverview:
        return DataClassification.sensitive;
      case 'CREDENTIALS':
      case 'PASSWORDS':
      case 'AUTH_TOKENS':
        return DataClassification.credentials;
      default:
        return DataClassification.operational;
    }
  }

  static Duration getDefaultTtl(String dataType) {
    switch (dataType) {
      case 'APP_LANGUAGE':
      case 'UI_PREFERENCES':
        return const Duration(days: 30);
      case typeProductCatalog:
      case typeProductCategories:
      case typeBusinessSettings:
        return const Duration(hours: 24);
      case typeFinancialSummary:
      case typeKhataContacts:
      case typeBusinessNotes:
      case typeReportsOverview:
        return const Duration(hours: 12);
      default:
        return const Duration(hours: 24);
    }
  }

  static bool isFinancialMutation(String action) {
    return financialMutationActions.contains(action);
  }

  static bool isCachePermitted(String dataType) {
    if (getClassification(dataType) == DataClassification.credentials) {
      return false;
    }
    return true;
  }

  static OfflineFeatureStatus evaluateStatus({
    required CacheMetadata? metadata,
    required bool isAuthenticated,
  }) {
    if (metadata == null) {
      return OfflineFeatureStatus.notCached;
    }

    if (metadata.classification == DataClassification.sensitive && !isAuthenticated) {
      return OfflineFeatureStatus.cacheLocked;
    }

    if (metadata.isExpired) {
      return OfflineFeatureStatus.cacheExpired;
    }

    if (metadata.validityStatus == CacheValidityStatus.locked) {
      return OfflineFeatureStatus.cacheLocked;
    }

    return OfflineFeatureStatus.availableOffline;
  }
}
