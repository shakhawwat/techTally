import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SalesDashboard } from '../components/SalesDashboard';
import { invoiceApiService } from '../../invoices/services/invoiceApiService';
import {
  InvoiceStatus,
  InvoicePaymentStatus,
  SalePaymentType,
  CurrencyCode,
} from '../../invoices/types/invoice.types';

vi.mock('../../invoices/services/invoiceApiService', () => ({
  invoiceApiService: {
    getSalesSummary: vi.fn(),
    listSalesInvoices: vi.fn(),
    getSalesInvoice: vi.fn(),
    createSalesInvoice: vi.fn(),
    updateSalesInvoice: vi.fn(),
    issueSalesInvoice: vi.fn(),
    recordCustomerPayment: vi.fn(),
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

describe('SalesDashboard Component', () => {
  const dummySummary = {
    totalSalesMinor: 2500000, // 25,000.00 BDT
    cashSalesMinor: 1500000,  // 15,000.00 BDT
    creditSalesMinor: 1000000, // 10,000.00 BDT
    outstandingReceivablesMinor: 500000, // 5,000.00 BDT
    totalInvoicesCount: 12,
    unpaidInvoicesCount: 2,
    partiallyPaidInvoicesCount: 1,
    paidInvoicesCount: 9,
    totalCogsMinor: 1800000,
    currency: CurrencyCode.BDT,
  };

  const dummyInvoices = [
    {
      publicId: 'sinv_001',
      businessPublicId: 'biz_123',
      invoiceNumber: 'SALE-2026-000001',
      customerPublicId: 'c_001',
      customerName: 'Rahim Trading',
      invoiceDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      currency: CurrencyCode.BDT,
      paymentType: SalePaymentType.CREDIT,
      lineItems: [
        {
          productPublicId: 'prd_1',
          productName: 'Miniket Rice 50kg',
          sku: 'RIC-50',
          quantity: 2,
          unit: 'BAG',
          unitPriceMinor: 350000,
          lineDiscountMinor: 0,
          lineTaxMinor: 0,
          lineTotalMinor: 700000,
        },
      ],
      subtotalMinor: 700000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 700000,
      paidMinor: 200000,
      outstandingMinor: 500000,
      invoiceStatus: InvoiceStatus.ISSUED,
      paymentStatus: InvoicePaymentStatus.PARTIALLY_PAID,
      description: 'Monthly grocery supply',
      inventoryMovementReferences: ['mv_001'],
      createdBy: 'u_1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      publicId: 'sinv_002',
      businessPublicId: 'biz_123',
      invoiceNumber: 'SALE-2026-000002',
      customerPublicId: null,
      customerName: 'Walk-in Cash Customer',
      invoiceDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      currency: CurrencyCode.BDT,
      paymentType: SalePaymentType.CASH,
      lineItems: [],
      subtotalMinor: 150000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 150000,
      paidMinor: 150000,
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
    (invoiceApiService.getSalesSummary as any).mockResolvedValue({
      success: true,
      data: dummySummary,
    });
    (invoiceApiService.listSalesInvoices as any).mockResolvedValue({
      success: true,
      data: {
        invoices: dummyInvoices,
        total: 2,
        page: 1,
        limit: 100,
      },
    });
  });

  it('renders sales KPI summary cards with Bengali labels', async () => {
    render(<SalesDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('বিক্রয় ও ইনভয়েস ব্যবস্থাপনা')).toBeInTheDocument();
    });

    expect(screen.getByText('মোট বিক্রি')).toBeInTheDocument();
    expect(screen.getByText('নগদ বিক্রি')).toBeInTheDocument();
    expect(screen.getByText('বাকি বিক্রি')).toBeInTheDocument();
    expect(screen.getByText('বকেয়া পাওনা')).toBeInTheDocument();
  });

  it('renders invoice table rows with invoice numbers and customer names', async () => {
    render(<SalesDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#SALE-2026-000001')).toBeInTheDocument();
      expect(screen.getByText('Rahim Trading')).toBeInTheDocument();
      expect(screen.getByText('#SALE-2026-000002')).toBeInTheDocument();
    });
  });

  it('filters invoices when clicking filter buttons', async () => {
    render(<SalesDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#SALE-2026-000001')).toBeInTheDocument();
    });

    // Click 'পরিশোধিত' (Paid) filter button
    const paidFilterBtn = screen.getByRole('button', { name: 'পরিশোধিত' });
    fireEvent.click(paidFilterBtn);

    // Only invoice 002 is PAID
    expect(screen.queryByText('#SALE-2026-000001')).not.toBeInTheDocument();
    expect(screen.getByText('#SALE-2026-000002')).toBeInTheDocument();
  });

  it('opens and closes SalesInvoiceBuilder modal', async () => {
    render(<SalesDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('নতুন বিক্রয় চালান')).toBeInTheDocument();
    });

    const createBtn = screen.getByText('নতুন বিক্রয় চালান');
    fireEvent.click(createBtn);

    expect(screen.getByText('নতুন বিক্রয় চালান তৈরি')).toBeInTheDocument();

    const cancelBtn = screen.getByText('বাতিল');
    fireEvent.click(cancelBtn);

    expect(screen.queryByText('নতুন বিক্রয় চালান তৈরি')).not.toBeInTheDocument();
  });

  it('opens details modal when clicking details', async () => {
    render(<SalesDashboard businessId="biz_123" businessName="Test Shop" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('#SALE-2026-000001')).toBeInTheDocument();
    });

    const detailsBtns = screen.getAllByRole('button', { name: 'বিবরণ' });
    fireEvent.click(detailsBtns[0]);

    expect(screen.getByText(/বিক্রয় চালান বিস্তারিত/)).toBeInTheDocument();
    expect(screen.getByText(/ডাবল এন্ট্রি/)).toBeInTheDocument();
  });
});
