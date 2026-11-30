import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';
import * as PurchasesController from './purchases.controller';

const router = Router({ mergeParams: true });

router.use(requireAuth);

// Summary reporting
router.get(
  '/summary',
  requireTenant(BusinessPermission.PURCHASES_READ),
  PurchasesController.getPurchasesSummary
);

// List invoices
router.get(
  '/invoices',
  requireTenant(BusinessPermission.PURCHASES_READ),
  PurchasesController.listPurchaseInvoices
);

// Get single invoice
router.get(
  '/invoices/:invoiceId',
  requireTenant(BusinessPermission.PURCHASES_READ),
  PurchasesController.getPurchaseInvoice
);

// Create invoice (Draft or Immediate Issue)
router.post(
  '/invoices',
  requireTenant(BusinessPermission.PURCHASES_CREATE),
  PurchasesController.createPurchaseInvoice
);

// Update draft invoice
router.patch(
  '/invoices/:invoiceId',
  requireTenant(BusinessPermission.PURCHASES_CREATE),
  PurchasesController.updatePurchaseInvoice
);

// Issue draft invoice
router.post(
  '/invoices/:invoiceId/issue',
  requireTenant(BusinessPermission.PURCHASES_ISSUE),
  PurchasesController.issuePurchaseInvoice
);

// Record supplier payment on invoice
router.post(
  ['/invoices/:invoiceId/payments', '/invoices/:invoiceId/payment'],
  requireTenant(BusinessPermission.PURCHASES_ISSUE),
  PurchasesController.recordPayment
);

export const purchasesRouter = router;
