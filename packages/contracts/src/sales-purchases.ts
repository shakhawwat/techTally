import { MinorUnitAmount, CurrencyCode } from './index';

export enum InvoiceType {
  SALES = 'SALES',
  PURCHASE = 'PURCHASE'
}

export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  ISSUED = 'ISSUED',
  VOID = 'VOID'
}

export enum InvoicePaymentStatus {
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID'
}

export enum SalePaymentType {
  CASH = 'CASH',
  CREDIT = 'CREDIT'
}

export enum PurchasePaymentType {
  CASH = 'CASH',
  CREDIT = 'CREDIT'
}

export interface InvoiceLineItemPublic {
  productPublicId?: string | null;
  productName: string;
  sku?: string | null;
  quantity: number;
  unit: string;
  unitPriceMinor: MinorUnitAmount;
  lineDiscountMinor: MinorUnitAmount;
  lineTaxMinor: MinorUnitAmount;
  lineTotalMinor: MinorUnitAmount;
}

export interface SalesInvoicePublic {
  publicId: string; // sinv_...
  businessPublicId: string;
  invoiceNumber: string; // e.g. SALE-2026-000001
  customerPublicId?: string | null;
  customerName?: string | null;
  invoiceDate: string; // ISO date
  dueDate: string; // ISO date
  currency: CurrencyCode;
  paymentType: SalePaymentType;
  lineItems: InvoiceLineItemPublic[];
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  totalMinor: MinorUnitAmount;
  paidMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  invoiceStatus: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  description?: string | null;
  journalPublicId?: string | null;
  cogsJournalPublicId?: string | null;
  inventoryMovementReferences: string[];
  khataTransactionPublicId?: string | null;
  cashTransactionPublicId?: string | null;
  sourceReference?: string | null;
  idempotencyKey?: string | null;
  createdBy: string;
  issuedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  issuedAt?: string | null;
}

export interface PurchaseInvoicePublic {
  publicId: string; // pinv_...
  businessPublicId: string;
  invoiceNumber: string; // e.g. PUR-2026-000001
  supplierPublicId?: string | null;
  supplierName?: string | null;
  supplierInvoiceReference?: string | null;
  purchaseDate: string; // ISO date
  dueDate: string; // ISO date
  currency: CurrencyCode;
  paymentType: PurchasePaymentType;
  lineItems: InvoiceLineItemPublic[];
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  totalMinor: MinorUnitAmount;
  paidMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  invoiceStatus: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  description?: string | null;
  journalPublicId?: string | null;
  inventoryMovementReferences: string[];
  khataTransactionPublicId?: string | null;
  cashTransactionPublicId?: string | null;
  sourceReference?: string | null;
  idempotencyKey?: string | null;
  createdBy: string;
  issuedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  issuedAt?: string | null;
}

export interface CreateSalesInvoiceInput {
  customerPublicId?: string;
  invoiceDate?: string;
  dueDate?: string;
  currency?: CurrencyCode;
  paymentType: SalePaymentType;
  lineItems: {
    productPublicId?: string;
    productName?: string;
    sku?: string;
    quantity: number;
    unit?: string;
    unitPriceMinor: MinorUnitAmount;
    lineDiscountMinor?: MinorUnitAmount;
  }[];
  discountMinor?: MinorUnitAmount;
  description?: string;
  issueImmediately?: boolean;
}

export interface UpdateSalesInvoiceInput {
  customerPublicId?: string;
  invoiceDate?: string;
  dueDate?: string;
  paymentType?: SalePaymentType;
  lineItems?: {
    productPublicId?: string;
    productName?: string;
    sku?: string;
    quantity: number;
    unit?: string;
    unitPriceMinor: MinorUnitAmount;
    lineDiscountMinor?: MinorUnitAmount;
  }[];
  discountMinor?: MinorUnitAmount;
  description?: string;
}

export interface CreatePurchaseInvoiceInput {
  supplierPublicId?: string;
  supplierInvoiceReference?: string;
  purchaseDate?: string;
  dueDate?: string;
  currency?: CurrencyCode;
  paymentType: PurchasePaymentType;
  lineItems: {
    productPublicId?: string;
    productName?: string;
    sku?: string;
    quantity: number;
    unit?: string;
    unitPriceMinor: MinorUnitAmount;
    lineDiscountMinor?: MinorUnitAmount;
  }[];
  discountMinor?: MinorUnitAmount;
  description?: string;
  issueImmediately?: boolean;
}

export interface UpdatePurchaseInvoiceInput {
  supplierPublicId?: string;
  supplierInvoiceReference?: string;
  purchaseDate?: string;
  dueDate?: string;
  paymentType?: PurchasePaymentType;
  lineItems?: {
    productPublicId?: string;
    productName?: string;
    sku?: string;
    quantity: number;
    unit?: string;
    unitPriceMinor: MinorUnitAmount;
    lineDiscountMinor?: MinorUnitAmount;
  }[];
  discountMinor?: MinorUnitAmount;
  description?: string;
}

export interface RecordCustomerInvoicePaymentInput {
  amountMinor: MinorUnitAmount;
  paymentDate?: string;
  paymentMethod: 'CASH' | 'BANK';
  description?: string;
  receiptNumber?: string;
}

export interface RecordSupplierInvoicePaymentInput {
  amountMinor: MinorUnitAmount;
  paymentDate?: string;
  paymentMethod: 'CASH' | 'BANK';
  description?: string;
  receiptNumber?: string;
}

export interface SalesSummaryPublic {
  totalSalesMinor: MinorUnitAmount;
  cashSalesMinor: MinorUnitAmount;
  creditSalesMinor: MinorUnitAmount;
  outstandingReceivablesMinor: MinorUnitAmount;
  totalInvoicesCount: number;
  unpaidInvoicesCount: number;
  partiallyPaidInvoicesCount: number;
  paidInvoicesCount: number;
  totalCogsMinor: MinorUnitAmount;
  currency: CurrencyCode;
}

export interface PurchasesSummaryPublic {
  totalPurchasesMinor: MinorUnitAmount;
  cashPurchasesMinor: MinorUnitAmount;
  creditPurchasesMinor: MinorUnitAmount;
  outstandingPayablesMinor: MinorUnitAmount;
  totalInvoicesCount: number;
  unpaidInvoicesCount: number;
  partiallyPaidInvoicesCount: number;
  paidInvoicesCount: number;
  currency: CurrencyCode;
}
