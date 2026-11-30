import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';
import { ReportsController } from './reports.controller';

export const reportsRouter = Router({ mergeParams: true });

// 1. Owner Dashboard Aggregation (Owner role required)
reportsRouter.get(
  '/dashboard',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_OWNER),
  ReportsController.getOwnerDashboard
);

// 2. Financial Statements (Financial permissions required)
reportsRouter.get(
  '/profit-loss',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getProfitLoss
);

reportsRouter.get(
  '/balance-sheet',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getBalanceSheet
);

reportsRouter.get(
  '/cash-flow',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getCashFlow
);

reportsRouter.get(
  '/trial-balance',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getTrialBalance
);

reportsRouter.get(
  '/general-ledger',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getGeneralLedger
);

reportsRouter.get(
  '/receivables',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getReceivables
);

reportsRouter.get(
  '/payables',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getPayables
);

reportsRouter.get(
  '/reconciliation',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_FINANCIAL),
  ReportsController.getReconciliation
);

// 3. Operational Analytics (General reports read permission required)
reportsRouter.get(
  '/sales',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_READ),
  ReportsController.getSalesAnalytics
);

reportsRouter.get(
  '/purchases',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_READ),
  ReportsController.getPurchaseAnalytics
);

reportsRouter.get(
  '/inventory',
  requireAuth,
  requireTenant(BusinessPermission.REPORTS_READ),
  ReportsController.getInventoryAnalytics
);
