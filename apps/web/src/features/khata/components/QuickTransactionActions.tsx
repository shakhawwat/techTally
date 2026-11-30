import React from 'react';
import { translations, Language } from '../../../core/i18n';

export interface QuickTransactionActionsProps {
  lang: Language;
  onCreditSale: () => void;
  onCustomerPayment: () => void;
  onCreditPurchase: () => void;
  onSupplierPayment: () => void;
}

export const QuickTransactionActions: React.FC<QuickTransactionActionsProps> = ({
  lang,
  onCreditSale,
  onCustomerPayment,
  onCreditPurchase,
  onSupplierPayment,
}) => {
  const t = translations[lang];

  return (
    <div className="khata-actions-grid" role="region" aria-label="Khata Quick Actions">
      <button
        type="button"
        onClick={onCreditSale}
        className="khata-action-btn khata-btn-sale"
        data-testid="khata-action-credit-sale"
      >
        <span className="khata-action-icon" aria-hidden="true">🛒</span>
        <span>{t.khataCreditSaleBtn}</span>
      </button>

      <button
        type="button"
        onClick={onCustomerPayment}
        className="khata-action-btn khata-btn-collection"
        data-testid="khata-action-customer-payment"
      >
        <span className="khata-action-icon" aria-hidden="true">💰</span>
        <span>{t.khataCustomerPaymentBtn}</span>
      </button>

      <button
        type="button"
        onClick={onCreditPurchase}
        className="khata-action-btn khata-btn-purchase"
        data-testid="khata-action-credit-purchase"
      >
        <span className="khata-action-icon" aria-hidden="true">📦</span>
        <span>{t.khataCreditPurchaseBtn}</span>
      </button>

      <button
        type="button"
        onClick={onSupplierPayment}
        className="khata-action-btn khata-btn-payment"
        data-testid="khata-action-supplier-payment"
      >
        <span className="khata-action-icon" aria-hidden="true">💸</span>
        <span>{t.khataSupplierPaymentBtn}</span>
      </button>
    </div>
  );
};
