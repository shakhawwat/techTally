import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';
import * as POSController from './pos.controller';

const router = Router({ mergeParams: true });

router.use(requireAuth);

// Product lookup
router.get(
  '/products',
  requireTenant(BusinessPermission.POS_READ),
  POSController.searchProducts
);

// Cart calculation (preview)
router.post(
  ['/checkout/preview', '/cart/calculate'],
  requireTenant(BusinessPermission.POS_READ),
  POSController.calculateCart
);

// Checkout transaction
router.post(
  '/checkout',
  requireTenant(BusinessPermission.POS_CHECKOUT),
  POSController.checkout
);

// Summary & reporting
router.get(
  '/summary',
  requireTenant(BusinessPermission.POS_READ),
  POSController.getPOSSummary
);

router.get(
  '/reports/daily',
  requireTenant(BusinessPermission.POS_REPORTS),
  POSController.getDailyReport
);

// Transactions history
router.get(
  '/transactions',
  requireTenant(BusinessPermission.POS_READ),
  POSController.listTransactions
);

router.get(
  '/transactions/:id',
  requireTenant(BusinessPermission.POS_READ),
  POSController.getTransaction
);

// Receipts
router.get(
  '/receipts/:id',
  requireTenant(BusinessPermission.POS_READ),
  POSController.getReceipt
);

// Terminals
router.post(
  '/terminals',
  requireTenant(BusinessPermission.POS_MANAGE),
  POSController.createTerminal
);

router.get(
  '/terminals',
  requireTenant(BusinessPermission.POS_READ),
  POSController.listTerminals
);

router.get(
  '/terminals/:id',
  requireTenant(BusinessPermission.POS_READ),
  POSController.getTerminal
);

// Sessions
router.post(
  '/sessions/open',
  requireTenant(BusinessPermission.POS_SESSIONS),
  POSController.openSession
);

router.post(
  ['/sessions/close', '/sessions/:id/close'],
  requireTenant(BusinessPermission.POS_SESSIONS),
  POSController.closeSession
);

router.get(
  '/sessions/active',
  requireTenant(BusinessPermission.POS_SESSIONS),
  POSController.getActiveSession
);

router.get(
  '/sessions',
  requireTenant(BusinessPermission.POS_READ),
  POSController.listSessions
);

export const posRouter = router;
