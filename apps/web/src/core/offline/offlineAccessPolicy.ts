import type { DataClassification, CacheMetadata, OfflineFeatureStatus } from './offlineTypes';

export class OfflineAccessPolicy {
  public static readonly typeProductCatalog = 'PRODUCT_CATALOG';
  public static readonly typeProductCategories = 'PRODUCT_CATEGORIES';
  public static readonly typeBusinessSettings = 'BUSINESS_SETTINGS';
  public static readonly typeFinancialSummary = 'FINANCIAL_SUMMARY';
  public static readonly typeKhataContacts = 'KHATA_CONTACTS';
  public static readonly typeReportsOverview = 'REPORTS_OVERVIEW';

  public static readonly financialMutationActions = new Set([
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
  ]);

  public static getClassification(dataType: string): DataClassification {
    switch (dataType) {
      case 'APP_LANGUAGE':
      case 'UI_PREFERENCES':
        return 'public';
      case OfflineAccessPolicy.typeProductCatalog:
      case OfflineAccessPolicy.typeProductCategories:
      case OfflineAccessPolicy.typeBusinessSettings:
        return 'operational';
      case OfflineAccessPolicy.typeFinancialSummary:
      case OfflineAccessPolicy.typeKhataContacts:
      case OfflineAccessPolicy.typeReportsOverview:
        return 'sensitive';
      case 'CREDENTIALS':
      case 'PASSWORDS':
      case 'AUTH_TOKENS':
        return 'credentials';
      default:
        return 'operational';
    }
  }

  public static getDefaultTtl(dataType: string): number {
    switch (dataType) {
      case 'APP_LANGUAGE':
      case 'UI_PREFERENCES':
        return 30 * 24 * 60 * 60 * 1000; // 30 days
      case OfflineAccessPolicy.typeProductCatalog:
      case OfflineAccessPolicy.typeProductCategories:
      case OfflineAccessPolicy.typeBusinessSettings:
        return 24 * 60 * 60 * 1000; // 24 hours
      default:
        return 24 * 60 * 60 * 1000;
    }
  }

  public static isFinancialMutation(action: string): boolean {
    return this.financialMutationActions.has(action);
  }

  /**
   * Browser security check:
   * Sensitive financial/customer records and credentials are NEVER persisted in browser IndexedDB
   * without hardware-backed at-rest key protection. Only operational non-sensitive data is permitted.
   */
  public static isCachePermitted(dataType: string): boolean {
    const classification = this.getClassification(dataType);
    if (classification === 'credentials' || classification === 'sensitive') {
      return false;
    }
    return true;
  }

  public static evaluateStatus(metadata: CacheMetadata | null, isAuthenticated: boolean): OfflineFeatureStatus {
    if (!metadata) {
      return 'notCached';
    }

    if (metadata.classification === 'sensitive') {
      return 'onlineOnly';
    }

    if (!isAuthenticated) {
      return 'cacheLocked';
    }

    if (metadata.expiresAt && Date.now() > metadata.expiresAt) {
      return 'cacheExpired';
    }

    if (metadata.validityStatus === 'locked') {
      return 'cacheLocked';
    }

    return 'availableOffline';
  }
}
