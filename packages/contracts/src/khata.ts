/**
 * @techytally/contracts - Contact and Digital Khata Contracts
 */

import { CurrencyCode, MinorUnitAmount } from './index';

export enum ContactType {
  CUSTOMER = 'CUSTOMER',
  SUPPLIER = 'SUPPLIER',
  BOTH = 'BOTH'
}

export enum ContactStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived'
}

export interface ContactPublic {
  id: string; // publicId (cnt_...)
  businessId: string; // business publicId (biz_...)
  contactType: ContactType;
  displayName: string;
  phone?: string | null;
  phoneNormalized?: string | null;
  address?: string | null;
  notes?: string | null;
  creditLimitMinor?: MinorUnitAmount | null;
  status: ContactStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ContactBalanceSummaryPublic {
  contactId: string;
  displayName: string;
  contactType: ContactType;
  phone?: string | null;
  currency: CurrencyCode;
  receivableDue: MinorUnitAmount; // Outstanding amount customer owes business (৳)
  payableDue: MinorUnitAmount; // Outstanding amount business owes supplier (৳)
  netDue: MinorUnitAmount; // receivableDue - payableDue
  transactionCount: number;
  lastTransactionDate?: string | null;
}

export enum KhataTransactionType {
  CREDIT_SALE = 'CREDIT_SALE', // বাকিতে বিক্রি (DR 1100, CR 4000)
  CUSTOMER_PAYMENT = 'CUSTOMER_PAYMENT', // টাকা পেলাম (DR 1000/1010, CR 1100)
  CREDIT_PURCHASE = 'CREDIT_PURCHASE', // বাকিতে কিনলাম (DR 5000/6000, CR 2000)
  SUPPLIER_PAYMENT = 'SUPPLIER_PAYMENT', // টাকা দিলাম (DR 2000, CR 1000/1010)
  CUSTOMER_OPENING_BALANCE = 'CUSTOMER_OPENING_BALANCE', // কাস্টমার প্রারম্ভিক বাকি (DR 1100, CR 3900)
  SUPPLIER_OPENING_BALANCE = 'SUPPLIER_OPENING_BALANCE', // সাপ্লায়ার প্রারম্ভিক দেনা (DR 3900, CR 2000)
  REVERSAL = 'REVERSAL' // রিভার্সাল / বাতিল
}

export interface KhataStatementEntryPublic {
  id: string; // transaction publicId (kht_...)
  journalId: string; // jrn_...
  entryNumber: number;
  transactionDate: string;
  transactionType: KhataTransactionType;
  description: string;
  amount: MinorUnitAmount;
  moneyReceived: MinorUnitAmount; // Payment received from customer (reduces receivable)
  moneyPaid: MinorUnitAmount; // Payment given to supplier (reduces payable)
  runningBalance: MinorUnitAmount; // Running balance after this transaction
  status: 'POSTED' | 'REVERSED';
  reversalOfTransactionId?: string | null;
  reversedByTransactionId?: string | null;
  createdAt: string;
}

export interface ContactStatementPublic {
  contact: ContactPublic;
  asOfDate: string;
  currency: CurrencyCode;
  openingBalance: MinorUnitAmount;
  closingBalance: MinorUnitAmount;
  totalDebit: MinorUnitAmount;
  totalCredit: MinorUnitAmount;
  entries: KhataStatementEntryPublic[];
}

export interface KhataDashboardSummaryPublic {
  businessId: string;
  currency: CurrencyCode;
  totalReceivables: MinorUnitAmount; // মোট পাবো (AR 1100)
  totalPayables: MinorUnitAmount; // মোট দেবো (AP 2000)
  netBalance: MinorUnitAmount; // totalReceivables - totalPayables
  customerCount: number;
  supplierCount: number;
  activeDebtorsCount: number; // Contacts with receivableDue > 0
  activeCreditorsCount: number; // Contacts with payableDue > 0
  recentTransactions: KhataStatementEntryPublic[];
}

export interface PaymentAllocationPublic {
  id: string; // alc_...
  businessId: string;
  contactId: string;
  paymentTransactionId: string; // Payment transaction
  creditTransactionId: string; // Original credit sale / purchase transaction
  amount: MinorUnitAmount; // Allocated poisha
  createdAt: string;
}
