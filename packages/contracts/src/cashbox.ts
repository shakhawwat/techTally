/**
 * @techytally/contracts - Cashbox & Daily Cash Management Contracts
 */

import { CurrencyCode, MinorUnitAmount } from './index';

export enum CashSessionStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  RECONCILIATION_REQUIRED = 'RECONCILIATION_REQUIRED'
}

export enum CashTransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  CAPITAL_DEPOSIT = 'CAPITAL_DEPOSIT',
  CAPITAL_WITHDRAWAL = 'CAPITAL_WITHDRAWAL',
  TRANSFER_IN = 'TRANSFER_IN', // Bank to Cash
  TRANSFER_OUT = 'TRANSFER_OUT', // Cash to Bank
  KHATA_COLLECTION = 'KHATA_COLLECTION',
  KHATA_PAYMENT = 'KHATA_PAYMENT'
}

export interface CashSessionPublic {
  id: string; // cses_...
  businessId: string; // biz_...
  sessionNumber: number;
  cashAccountId: string; // acc_...
  status: CashSessionStatus;
  openedAt: string; // ISO
  openedByUserId: string; // usr_...
  openingCountedPoisha: MinorUnitAmount;
  openingLedgerPoisha: MinorUnitAmount;
  openingVariancePoisha: MinorUnitAmount;
  openingNotes?: string;
  closedAt?: string; // ISO
  closedByUserId?: string; // usr_...
  closingCountedPoisha?: MinorUnitAmount;
  closingLedgerPoisha?: MinorUnitAmount;
  closingVariancePoisha?: MinorUnitAmount;
  closingNotes?: string;
  reconciliationNotes?: string;
  businessTimezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseCategoryPublic {
  id: string; // expcat_...
  businessId: string;
  name: string;
  nameBn: string;
  code: string;
  linkedAccountId: string;
  isActive: boolean;
  isSystemDefault: boolean;
  description?: string;
  createdAt: string;
}

export interface CashTransactionItemPublic {
  id: string; // csh_... or jrn_...
  businessId: string;
  journalEntryId: string;
  sourceType: string;
  sourceReference: string;
  transactionType: CashTransactionType;
  direction: 'INFLOW' | 'OUTFLOW';
  amountPoisha: MinorUnitAmount;
  description: string;
  categoryName?: string;
  categoryCode?: string;
  receiptNumber?: string;
  payeeOrPayerName?: string;
  transactionDate: string; // ISO
  postingTimestamp: string; // ISO
  isReversed: boolean;
  createdByUserPublicId?: string;
  runningBalancePoisha?: MinorUnitAmount;
}

export interface CashboxSummaryPublic {
  businessId: string;
  currency: CurrencyCode;
  currentCashBalancePoisha: MinorUnitAmount;
  todayInflowPoisha: MinorUnitAmount;
  todayOutflowPoisha: MinorUnitAmount;
  todayNetCashflowPoisha: MinorUnitAmount;
  activeSession: CashSessionPublic | null;
  lastClosedSession: CashSessionPublic | null;
  asOfTimestamp: string;
}

export interface CashboxTransactionsResponse {
  items: CashTransactionItemPublic[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
