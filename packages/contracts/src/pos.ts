import { MinorUnitAmount } from './index';

export enum POSTerminalStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export enum POSSessionStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED'
}

export enum POSCheckoutType {
  CASH = 'CASH',
  CREDIT = 'CREDIT',
  PARTIAL = 'PARTIAL',
  BANK = 'BANK'
}

export interface POSTerminalPublic {
  id: string; // trm_...
  businessId: string;
  terminalName: string;
  locationPublicId?: string | null;
  status: POSTerminalStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface POSSessionPublic {
  id: string; // pos_ses_...
  businessId: string;
  terminalPublicId: string;
  terminalName?: string | null;
  cashierPublicId: string;
  cashierName?: string | null;
  status: POSSessionStatus;
  openedAt: string;
  closedAt?: string | null;
  openingNote?: string | null;
  closingNote?: string | null;
  salesCount: number;
  cashSalesMinor: MinorUnitAmount;
  creditSalesMinor: MinorUnitAmount;
  partialSalesMinor: MinorUnitAmount;
  totalCollectedMinor: MinorUnitAmount;
  totalSalesMinor: MinorUnitAmount;
  cashboxSessionPublicId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface POSProductLookupItem {
  id: string; // prd_...
  name: string;
  nameBn?: string | null;
  sku: string;
  barcode?: string | null;
  sellingPriceMinor: MinorUnitAmount;
  unit: string;
  availableStock: number;
  productType: string;
  status: string;
  lowStockThreshold: number;
  isLowStock: boolean;
}

export interface POSCartLineInput {
  productPublicId?: string | null;
  productName?: string | null;
  sku?: string | null;
  quantity: number;
  unit?: string;
  unitPriceMinor?: MinorUnitAmount;
  lineDiscountMinor?: MinorUnitAmount;
}

export interface POSCartLineResult {
  productPublicId?: string | null;
  productName: string;
  sku?: string | null;
  quantity: number;
  unit: string;
  unitPriceMinor: MinorUnitAmount;
  lineDiscountMinor: MinorUnitAmount;
  lineTaxMinor: MinorUnitAmount;
  lineTotalMinor: MinorUnitAmount;
  availableStock?: number;
}

export interface POSCalculateCartInput {
  lineItems: POSCartLineInput[];
  discountMinor?: MinorUnitAmount;
  customerPublicId?: string | null;
  paymentType?: POSCheckoutType;
  amountTenderedMinor?: MinorUnitAmount;
}

export interface POSCartCalculationResult {
  lineItems: POSCartLineResult[];
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  totalMinor: MinorUnitAmount;
  amountTenderedMinor: MinorUnitAmount;
  amountAllocatedMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  changeDueMinor: MinorUnitAmount;
  isValid: boolean;
  warnings?: string[];
}

export interface POSCheckoutInput {
  terminalPublicId?: string | null;
  sessionPublicId?: string | null;
  customerPublicId?: string | null;
  checkoutType: POSCheckoutType;
  lineItems: POSCartLineInput[];
  discountMinor?: MinorUnitAmount;
  amountTenderedMinor?: MinorUnitAmount; // For CASH: what customer gave (change = tendered - total)
  notes?: string | null;
  transactionDate?: string | null;
  paymentMethod?: string;
}

export interface POSCheckoutPublic {
  id: string; // pos_chk_...
  businessId: string;
  terminalPublicId?: string | null;
  terminalName?: string | null;
  sessionPublicId?: string | null;
  salesInvoicePublicId: string;
  invoiceNumber: string;
  receiptNumber: string;
  customerPublicId?: string | null;
  customerName?: string | null;
  cashierPublicId: string;
  cashierName?: string | null;
  checkoutType: POSCheckoutType;
  paymentStatus: string;
  transactionDate: string;
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  totalMinor: MinorUnitAmount;
  paidMinor: MinorUnitAmount;
  changeDueMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  lineItems: POSCartLineResult[];
  createdAt: string;
}

export interface POSReceiptPublic {
  receiptNumber: string;
  invoiceNumber: string;
  businessName: string;
  businessPhone?: string | null;
  businessAddress?: string | null;
  terminalName: string;
  cashierName: string;
  transactionDateTime: string;
  customerName?: string | null;
  lineItems: POSCartLineResult[];
  subtotalMinor: MinorUnitAmount;
  discountMinor: MinorUnitAmount;
  taxMinor: MinorUnitAmount;
  grandTotalMinor: MinorUnitAmount;
  paidMinor: MinorUnitAmount;
  changeDueMinor: MinorUnitAmount;
  outstandingMinor: MinorUnitAmount;
  checkoutType: POSCheckoutType;
  currency: string;
}

export interface POSSummaryReport {
  todayTotalSalesMinor: MinorUnitAmount;
  todaySalesCount: number;
  todayCashSalesMinor: MinorUnitAmount;
  todayCreditSalesMinor: MinorUnitAmount;
  todayPartialSalesMinor: MinorUnitAmount;
  todayCollectedMinor: MinorUnitAmount;
  todayOutstandingMinor: MinorUnitAmount;
}

export interface POSDailyReport {
  summary: POSSummaryReport;
  topSellingProducts: Array<{
    productPublicId?: string | null;
    productName: string;
    quantitySold: number;
    totalRevenueMinor: MinorUnitAmount;
  }>;
  salesByCashier: Array<{
    cashierPublicId: string;
    cashierName: string;
    salesCount: number;
    totalSalesMinor: MinorUnitAmount;
    cashCollectedMinor: MinorUnitAmount;
  }>;
  salesByTerminal: Array<{
    terminalPublicId: string;
    terminalName: string;
    salesCount: number;
    totalSalesMinor: MinorUnitAmount;
  }>;
}
