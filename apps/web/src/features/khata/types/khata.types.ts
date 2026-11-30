export type ContactType = 'CUSTOMER' | 'SUPPLIER' | 'BOTH';

export interface ContactPublic {
  id: string;
  businessId: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  contactType: ContactType;
  receivableDueMinor: number;
  payableDueMinor: number;
  creditLimitMinor?: number;
  notes?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContactBalanceSummaryPublic {
  contactId: string;
  contactName: string;
  contactType: ContactType;
  receivableDueMinor: number;
  payableDueMinor: number;
  netDueMinor: number;
  asOf: string;
}

export interface KhataDashboardSummaryPublic {
  totalReceivableMinor: number;
  totalPayableMinor: number;
  netBalanceMinor: number;
  customerCount: number;
  supplierCount: number;
  activeContactsCount: number;
}

export interface KhataStatementEntryPublic {
  id: string;
  transactionType: string;
  date: string;
  reference: string;
  description: string;
  debitMinor: number;
  creditMinor: number;
  runningBalanceMinor: number;
  journalEntryId?: string;
  isReversed: boolean;
  originalTransactionId?: string;
}

export interface ContactStatementPublic {
  contactId: string;
  contactName: string;
  contactType: ContactType;
  fromDate: string;
  toDate: string;
  openingBalanceMinor: number;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  closingBalanceMinor: number;
  entries: KhataStatementEntryPublic[];
}
