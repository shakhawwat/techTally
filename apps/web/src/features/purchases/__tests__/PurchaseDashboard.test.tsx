import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PurchaseDashboard } from '../components/PurchaseDashboard';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import {
  InvoiceStatus,
  InvoicePaymentStatus,
  PurchasePaymentType,
  CurrencyCode,
} from '../../invoices/types/invoice.types';

vi.mock('../../invoices/services/invoiceApiService', () => ({
  invoiceApiService: {
    getPurchasesSummary: vi.fn(),
    listPurchaseInvoices: vi.fn(),
    getPurchaseInvoice: vi.fn(),
    createPurchaseInvoice: vi.fn(),
    updatePurchaseInvoice: vi.fn(),
    issuePurchaseInvoice: vi.fn(),
    recordSupplierPayment: vi.fn(),
  },
}));

vi.mock('../../inventory/services/inventoryService', () => ({
  inventoryService: {
    listProducts: vi.fn().mockResolvedValue({ success: true, data: { products: [] } }),
  },
}));

vi.mock('../../khata/services/khataService', () => ({
  khataService: {
    listContacts: vi.fn().mockResolvedValue({ success: true, data: [] }),
  },
}));

describe('PurchaseDashboard Component', () => {
  const dummySummary = {
    totalPurchasesMinor: 4500000, // 45,000.00 BDT
    cashPurchasesMinor: 2000000,  // 20,000.00 BDT
    creditPurchasesMinor: 2500000, // 25,000.00 BDT
    outstandingPayablesMinor: 1000000, // 10,000.00 BDT
    totalInvoicesCount: 8,
    unpaidInvoicesCount: 1,
    partiallyPaidInvoicesCount: 1,
    paidInvoicesCount: 6,
    currency: CurrencyCode.BDT,
  };

  const dummyInvoices = [
    {
      publicId: 'pinv_001',
      businessPublicId: 'biz_123',
      invoiceNumber: 'PUR-2026-000001',
      supplierPublicId: 's_001',
      supplierName: 'Meghna Oil Mills',
      supplierInvoiceReference: 'MOM-8821',
      purchaseDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      currency: CurrencyCode.BDT,
      paymentType: PurchasePaymentType.CREDIT,
      lineItems: [
        {
          productPublicId: 'prd_oil',
          productName: 'Soybean Oil 5L',
          sku: 'OIL-5L',
          quantity: 10,
          unit: 'BOTTLE',
          unitPriceMinor: 80000,
          lineDiscountMinor: 0,
          lineTaxMinor: 0,
          lineTotalMinor: 800000,
        },
      ],
      subtotalMinor: 800000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 800000,
      paidMinor: 300000,
      outstandingMinor: 500000,
      invoiceStatus: InvoiceStatus.ISSUED,
      paymentStatus: InvoicePaymentStatus.PARTIALLY_PAID,
      description: 'Bulk oil procurement',
      inventoryMovementReferences: ['mv_oil_01'],
      createdBy: 'u_1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      publicId: 'pinv_002',
      businessPublicId: 'biz_123',
      invoiceNumber: 'PUR-2026-000002',
      supplierPublicId: null,
      supplierName: 'Local Market Supplier',
      supplierInvoiceReference: null,
      purchaseDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      currency: CurrencyCode.BDT,
      paymentType: PurchasePaymentType.CASH,
      lineItems: [],
      subtotalMinor: 120000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 120000,
      paidMinor: 120000,
      outstandingMinor: 0,
      invoiceStatus: InvoiceStatus.ISSUED,
      paymentStatus: InvoicePaymentStatus.PAID,
      inventoryMovementReferences: [],
      createdBy: 'u_1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    (invoiceApiService.getPurchasesSummary as any).mockResolvedValue({
      success: true,
      data: dummySummary,
    });
    (invoiceApiService.listPurchaseInvoices as any).mockResolvedValue({
      success: true,
      data: {
        invoices: dummyInvoices,
        total: 2,
        page: 1,
        limit: 100,
      },
    });
  });

  it('renders purchase KPI summary cards with Bengali labels', async () => {
    render(<PurchaseDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('ক্রয় ও সরবরাহকারী বিল')).toBeInTheDocument();
    });

    expect(screen.getByText('মোট ক্রয়')).toBeInTheDocument();
    expect(screen.getByText('নগদ ক্রয়')).toBeInTheDocument();
    expect(screen.getByText('বাকি ক্রয়')).toBeInTheDocument();
    expect(screen.getByText('বকেয়া দেনা')).toBeInTheDocument();
  });

  it('renders bill table rows with bill numbers and supplier names', async () => {
    render(<PurchaseDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#PUR-2026-000001')).toBeInTheDocument();
      expect(screen.getByText('Meghna Oil Mills')).toBeInTheDocument();
      expect(screen.getByText('#PUR-2026-000002')).toBeInTheDocument();
    });
  });

  it('filters bills when clicking filter buttons', async () => {
    render(<PurchaseDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#PUR-2026-000001')).toBeInTheDocument();
    });

    // Click 'পরিশোধিত' (Paid) filter button
    const paidFilterBtn = screen.getByRole('button', { name: 'পরিশোধিত' });
    fireEvent.click(paidFilterBtn);

    // Only bill 002 is PAID
    expect(screen.queryByText('#PUR-2026-000001')).not.toBeInTheDocument();
    expect(screen.getByText('#PUR-2026-000002')).toBeInTheDocument();
  });

  it('opens and closes PurchaseInvoiceBuilder modal', async () => {
    render(<PurchaseDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('নতুন ক্রয় বিল')).toBeInTheDocument();
    });

    const createBtn = screen.getByText('নতুন ক্রয় বিল');
    fireEvent.click(createBtn);

    expect(screen.getByText('নতুন ক্রয় বিল এন্ট্রি')).toBeInTheDocument();

    const cancelBtn = screen.getByText('বাতিল');
    fireEvent.click(cancelBtn);

    expect(screen.queryByText('নতুন ক্রয় বিল এন্ট্রি')).not.toBeInTheDocument();
  });

  it('opens details modal when clicking details on a bill', async () => {
    render(<PurchaseDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#PUR-2026-000001')).toBeInTheDocument();
    });

    const detailsBtns = screen.getAllByRole('button', { name: 'বিবরণ' });
    fireEvent.click(detailsBtns[0]);

    expect(screen.getByText(/ক্রয় ও সরবরাহকারী বিল বিস্তারিত/)).toBeInTheDocument();
    expect(screen.getByText(/ডাবল এন্ট্রি/)).toBeInTheDocument();
  });
});
