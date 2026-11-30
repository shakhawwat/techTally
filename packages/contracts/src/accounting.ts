/**
 * @techytally/contracts - Core Accounting Contracts & Domain Types
 */

import { CurrencyCode, MinorUnitAmount } from './index';

export enum AccountType {
  ASSET = 'ASSET',
  LIABILITY = 'LIABILITY',
  EQUITY = 'EQUITY',
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export enum NormalBalanceSide {
  DEBIT = 'DEBIT',
  CREDIT = 'CREDIT'
}

export interface AccountPublic {
  id: string; // publicId (acc_...)
  businessId: string; // business publicId (biz_...)
  accountCode: string;
  name: string;
  accountType: AccountType;
  normalBalance: NormalBalanceSide;
  parentAccountId?: string | null;
  currency: CurrencyCode;
  isActive: boolean;
  isSystemControlled: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalLinePublic {
  lineNumber: number;
  accountId: string; // account publicId (acc_...)
  accountCode: string;
  accountName: string;
  debitAmount: MinorUnitAmount; // integer minor units
  creditAmount: MinorUnitAmount; // integer minor units
  contactId?: string | null; // customer / supplier publicId for future Khata
  description?: string;
}

export enum JournalStatus {
  POSTED = 'POSTED',
  REVERSED = 'REVERSED'
}

export enum JournalSourceType {
  MANUAL = 'MANUAL',
  OPENING_BALANCE = 'OPENING_BALANCE',
  SALE = 'SALE',
  SALE_RETURN = 'SALE_RETURN',
  PURCHASE = 'PURCHASE',
  PURCHASE_RETURN = 'PURCHASE_RETURN',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_MADE = 'PAYMENT_MADE',
  EXPENSE = 'EXPENSE',
  OWNER_EQUITY = 'OWNER_EQUITY',
  TRANSFER = 'TRANSFER',
  REVERSAL = 'REVERSAL',
  INVENTORY_OPENING = 'INVENTORY_OPENING',
  INVENTORY_ADJUSTMENT = 'INVENTORY_ADJUSTMENT'
}

export interface JournalEntryPublic {
  id: string; // publicId (jrn_...)
  businessId: string;
  entryNumber: number;
  transactionDate: string; // ISO date string
  postingTimestamp: string; // ISO timestamp
  sourceType: JournalSourceType;
  sourceReference: string;
  description: string;
  currency: CurrencyCode;
  totalDebit: MinorUnitAmount;
  totalCredit: MinorUnitAmount;
  lines: JournalLinePublic[];
  status: JournalStatus;
  reversalOfJournalId?: string | null;
  reversedByJournalId?: string | null;
  reversalReason?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
}

export interface AccountBalancePublic {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  normalBalance: NormalBalanceSide;
  currency: CurrencyCode;
  totalDebit: MinorUnitAmount;
  totalCredit: MinorUnitAmount;
  netBalance: MinorUnitAmount; // calculated according to normalBalance side
  normalBalanceDirection: NormalBalanceSide;
  transactionCount: number;
  asOfDate?: string;
}

export interface TrialBalanceEntryPublic {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  debitBalance: MinorUnitAmount;
  creditBalance: MinorUnitAmount;
}

export interface TrialBalancePublic {
  businessId: string;
  asOfDate: string;
  currency: CurrencyCode;
  entries: TrialBalanceEntryPublic[];
  totalDebit: MinorUnitAmount;
  totalCredit: MinorUnitAmount;
  isBalanced: boolean;
}
