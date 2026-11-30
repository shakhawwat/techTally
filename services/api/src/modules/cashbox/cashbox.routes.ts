import { Router } from 'express';
import { CashboxController } from './cashbox.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const cashboxRouter = Router();

// Dashboard summary of cash on hand, today's flows, and active sessions
cashboxRouter.get(
  '/businesses/:businessId/cashbox/summary',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_READ),
  CashboxController.getSummary
);

// Cash ledger transactions (merges vouchers and GL cash entries)
cashboxRouter.get(
  '/businesses/:businessId/cashbox/transactions',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_READ),
  CashboxController.getTransactions
);

// Expense categories
cashboxRouter.get(
  '/businesses/:businessId/cashbox/categories',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_READ),
  CashboxController.getCategories
);

// Cash drawer sessions
cashboxRouter.get(
  '/businesses/:businessId/cashbox/sessions',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_READ),
  CashboxController.getSessions
);

cashboxRouter.get(
  '/businesses/:businessId/cashbox/sessions/current',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_READ),
  CashboxController.getCurrentSession
);

// Open session (Drawer open / Day start)
cashboxRouter.post(
  '/businesses/:businessId/cashbox/sessions/open',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_MANAGE),
  CashboxController.openSession
);

// Close session (Drawer count / Day end reconciliation)
cashboxRouter.post(
  '/businesses/:businessId/cashbox/sessions/:sessionId/close',
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_RECONCILE),
  CashboxController.closeSession
);

// Cash Income (নগদ আয় / সরাসরি ক্যাশ বিক্রি)
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/income', '/businesses/:businessId/cashbox/cash-income'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_POST),
  CashboxController.recordCashIncome
);

// Cash Expense (নগদ খরচ / পেটি ক্যাশ)
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/expenses', '/businesses/:businessId/cashbox/expense', '/businesses/:businessId/cashbox/cash-expense'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_POST),
  CashboxController.recordCashExpense
);

// Owner Capital Deposit (মালিকের মূলধন জমা)
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/capital/deposit', '/businesses/:businessId/cashbox/owner-deposit'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_POST),
  CashboxController.recordOwnerDeposit
);

// Owner Capital Withdrawal / Drawings (মালিকের ব্যক্তিগত উত্তোলন)
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/capital/withdraw', '/businesses/:businessId/cashbox/owner-withdrawal'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_POST),
  CashboxController.recordOwnerWithdrawal
);

// Bank-Cash Transfers (ক্যাশ থেকে ব্যাংক / ব্যাংক থেকে ক্যাশ)
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/transfers', '/businesses/:businessId/cashbox/transfer'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_POST),
  CashboxController.recordTransfer
);

// Reversal of Cash Transaction
cashboxRouter.post(
  ['/businesses/:businessId/cashbox/vouchers/:voucherId/reverse', '/businesses/:businessId/cashbox/reverse'],
  requireAuth,
  requireTenant(BusinessPermission.CASHBOX_REVERSE),
  CashboxController.reverseTransaction
);
