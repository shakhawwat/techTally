import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';
import * as SalesController from './sales.controller';

const router = Router({ mergeParams: true });

router.use(requireAuth);

// Summary reporting
router.get(
  '/summary',
  requireTenant(BusinessPermission.SALES_READ),
  SalesController.getSalesSummary
);

// List invoices
router.get(
  '/invoices',
  requireTenant(BusinessPermission.SALES_READ),
  SalesController.listSalesInvoices
);

// Get single invoice
router.get(
  '/invoices/:invoiceId',
  requireTenant(BusinessPermission.SALES_READ),
  SalesController.getSalesInvoice
);

// Create invoice (Draft or Immediate Issue)
router.post(
  '/invoices',
  requireTenant(BusinessPermission.SALES_CREATE),
  SalesController.createSalesInvoice
);

// Update draft invoice
router.patch(
  '/invoices/:invoiceId',
  requireTenant(BusinessPermission.SALES_CREATE),
  SalesController.updateSalesInvoice
);

// Issue draft invoice
router.post(
  '/invoices/:invoiceId/issue',
  requireTenant(BusinessPermission.SALES_ISSUE),
  SalesController.issueSalesInvoice
);

// Record customer payment on invoice
router.post(
  ['/invoices/:invoiceId/payments', '/invoices/:invoiceId/payment'],
  requireTenant(BusinessPermission.SALES_ISSUE),
  SalesController.recordPayment
);

export const salesRouter = router;
