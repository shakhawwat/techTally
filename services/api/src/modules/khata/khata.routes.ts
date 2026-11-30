import { Router } from 'express';
import { KhataController } from './khata.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const khataRouter = Router();

// Dashboard summary of receivables & payables
khataRouter.get(
  '/businesses/:businessId/khata/summary',
  requireAuth,
  requireTenant(BusinessPermission.KHATA_READ),
  KhataController.getSummary
);

// Customer credit sale — বাকিতে বিক্রি
khataRouter.post(
  ['/businesses/:businessId/khata/credit-sales', '/businesses/:businessId/khata/credit-sale'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_POST),
  KhataController.recordCreditSale
);

// Customer collection — টাকা পেলাম
khataRouter.post(
  ['/businesses/:businessId/khata/collections', '/businesses/:businessId/khata/customer-collection'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_POST),
  KhataController.recordCustomerCollection
);

// Supplier credit purchase — বাকিতে কিনলাম
khataRouter.post(
  ['/businesses/:businessId/khata/credit-purchases', '/businesses/:businessId/khata/credit-purchase'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_POST),
  KhataController.recordCreditPurchase
);

// Supplier payment — টাকা দিলাম
khataRouter.post(
  ['/businesses/:businessId/khata/supplier-payments', '/businesses/:businessId/khata/supplier-payment'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_POST),
  KhataController.recordSupplierPayment
);

// Opening balances (receivable or payable)
khataRouter.post(
  ['/businesses/:businessId/khata/opening-balances', '/businesses/:businessId/khata/opening-balance'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_POST),
  KhataController.recordOpeningBalance
);

// Transaction reversal
khataRouter.post(
  ['/businesses/:businessId/khata/reversals', '/businesses/:businessId/khata/reverse'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_REVERSE),
  KhataController.reverseTransaction
);

// Contact balance (dues)
khataRouter.get(
  ['/businesses/:businessId/contacts/:contactId/balance', '/businesses/:businessId/khata/contacts/:contactId/balance'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_READ),
  KhataController.getContactBalance
);

// Contact statement
khataRouter.get(
  ['/businesses/:businessId/contacts/:contactId/statement', '/businesses/:businessId/khata/contacts/:contactId/statement'],
  requireAuth,
  requireTenant(BusinessPermission.KHATA_READ),
  KhataController.getContactStatement
);

// List Khata transactions
khataRouter.get(
  '/businesses/:businessId/khata/transactions',
  requireAuth,
  requireTenant(BusinessPermission.KHATA_READ),
  KhataController.listTransactions
);
