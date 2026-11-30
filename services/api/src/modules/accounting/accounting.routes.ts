import { Router } from 'express';
import { AccountingController } from './accounting.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const accountingRouter = Router();

// List Accounts
accountingRouter.get(
  '/businesses/:businessId/accounting/accounts',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.listAccounts
);

// Get Account By ID
accountingRouter.get(
  '/businesses/:businessId/accounting/accounts/:accountId',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.getAccountById
);

// Get Real-Time Account Balance
accountingRouter.get(
  '/businesses/:businessId/accounting/accounts/:accountId/balance',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.getAccountBalance
);

// List Posted Journals
accountingRouter.get(
  '/businesses/:businessId/accounting/journals',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.listJournals
);

// Get Journal By ID
accountingRouter.get(
  '/businesses/:businessId/accounting/journals/:journalId',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.getJournalById
);

// Get Trial Balance
accountingRouter.get(
  '/businesses/:businessId/accounting/trial-balance',
  requireAuth,
  requireTenant(BusinessPermission.ACCOUNTING_READ),
  AccountingController.getTrialBalance
);
