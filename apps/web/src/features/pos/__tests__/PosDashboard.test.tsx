import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PosDashboard } from '../components/PosDashboard';
import { posApiService } from '../services/posApiService';
import { POSCheckoutType } from '@techytally/contracts';

vi.mock('../services/posApiService', () => ({
  posApiService: {
    searchProducts: vi.fn(),
    calculateCart: vi.fn(),
    checkout: vi.fn(),
    getReceipt: vi.fn(),
    getPOSSummary: vi.fn(),
    getDailyReport: vi.fn(),
    listTransactions: vi.fn(),
    getTransaction: vi.fn(),
    listTerminals: vi.fn(),
    createTerminal: vi.fn(),
    getActiveSession: vi.fn(),
    openSession: vi.fn(),
    closeSession: vi.fn(),
  },
}));

vi.mock('../../khata/services/khataService', () => ({
  khataService: {
    listContacts: vi.fn().mockResolvedValue({
      success: true,
      data: [
        { id: 'cnt_cust1', displayName: 'Rahim Traders', phone: '01711000000', netBalance: 14000 },
        { id: 'cnt_cust2', displayName: 'Karim Store', phone: '01811000000', netBalance: 0 },
      ],
    }),
  },
}));

describe('PosDashboard Component Tests', () => {
  const dummyProducts = [
    {
      id: 'prod_1',
      name: 'Miniket Rice 25kg',
      nameBn: 'মিনিকেট চাল ২৫কেজি',
      sku: 'RICE-25KG',
      barcode: '8941234567890',
      sellingPriceMinor: 220000, // ৳2,200.00
      unit: 'BAG',
      availableStock: 50,
      productType: 'PHYSICAL',
      status: 'ACTIVE',
      lowStockThreshold: 10,
      isLowStock: false,
    },
    {
      id: 'prod_2',
      name: 'Soybean Oil 5L',
      nameBn: 'সয়াবিন তেল ৫ লিটার',
      sku: 'OIL-5L',
      barcode: '8949876543210',
      sellingPriceMinor: 85000, // ৳850.00
      unit: 'BOTTLE',
      availableStock: 5,
      productType: 'PHYSICAL',
      status: 'ACTIVE',
      lowStockThreshold: 10,
      isLowStock: true,
    },
    {
      id: 'prod_3',
      name: 'Delivery Fee',
      nameBn: 'ডেলিভারি চার্জ',
      sku: 'SRV-DELIV',
      barcode: null,
      sellingPriceMinor: 6000, // ৳60.00
      unit: 'SERVICE',
      availableStock: 0,
      productType: 'SERVICE',
      status: 'ACTIVE',
      lowStockThreshold: 0,
      isLowStock: false,
    },
  ];

  const dummyTerminals = [
    {
      id: 'trm_1',
      businessId: 'biz_test',
      terminalName: 'Counter 1 (Main Register)',
      status: 'ACTIVE',
      createdBy: 'usr_1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const dummyTransactions = [
    {
      id: 'pchk_1',
      businessId: 'biz_test',
      terminalName: 'Counter 1',
      salesInvoicePublicId: 'sinv_1',
      invoiceNumber: 'SALE-2026-000001',
      receiptNumber: 'RCP-20261108-00001',
      customerName: 'Rahim Traders',
      cashierName: 'Kamal Cashier',
      checkoutType: POSCheckoutType.CASH,
      paymentStatus: 'PAID',
      transactionDate: new Date().toISOString(),
      subtotalMinor: 220000,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: 220000,
      paidMinor: 220000,
      changeDueMinor: 0,
      outstandingMinor: 0,
      lineItems: [],
      createdAt: new Date().toISOString(),
    },
  ];

  const dummyDailyReport = {
    summary: {
      todayTotalSalesMinor: 500000,
      todaySalesCount: 4,
      todayCashSalesMinor: 300000,
      todayCreditSalesMinor: 200000,
      todayPartialSalesMinor: 0,
      todayCollectedMinor: 300000,
      todayOutstandingMinor: 200000,
    },
    topSellingProducts: [
      {
        productPublicId: 'prod_1',
        productName: 'Miniket Rice 25kg',
        quantitySold: 2,
        totalRevenueMinor: 440000,
      },
    ],
    salesByCashier: [
      {
        cashierPublicId: 'usr_cashier1',
        cashierName: 'Kamal Cashier',
        salesCount: 4,
        totalSalesMinor: 500000,
        cashCollectedMinor: 300000,
      },
    ],
    salesByTerminal: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(posApiService.searchProducts).mockResolvedValue({
      success: true,
      data: dummyProducts as any,
    });

    vi.mocked(posApiService.listTerminals).mockResolvedValue({
      success: true,
      data: dummyTerminals as any,
    });

    vi.mocked(posApiService.getActiveSession).mockResolvedValue({
      success: true,
      data: null,
    });

    vi.mocked(posApiService.calculateCart).mockResolvedValue({
      success: true,
      data: {
        lineItems: [],
        subtotalMinor: 220000,
        discountMinor: 0,
        taxMinor: 0,
        totalMinor: 220000,
        amountTenderedMinor: 220000,
        amountAllocatedMinor: 220000,
        outstandingMinor: 0,
        changeDueMinor: 0,
        isValid: true,
      },
    });

    vi.mocked(posApiService.listTransactions).mockResolvedValue({
      success: true,
      data: {
        transactions: dummyTransactions as any,
        total: 1,
        page: 1,
        limit: 15,
      },
    });

    vi.mocked(posApiService.getDailyReport).mockResolvedValue({
      success: true,
      data: dummyDailyReport as any,
    });
  });

  it('renders PosDashboard with header, business name, and tabs in Bengali', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    expect(screen.getByText(/পয়েন্ট অব সেল \(POS\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Techy Super Retail/i)).toBeInTheDocument();
    expect(screen.getByText(/কাউন্টার চেকআউট/i)).toBeInTheDocument();
    expect(screen.getByText(/বিক্রয় ইতিহাস/i)).toBeInTheDocument();
    expect(screen.getByText(/দৈনিক রিপোর্ট/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(posApiService.searchProducts).toHaveBeenCalled();
      expect(posApiService.listTerminals).toHaveBeenCalled();
    });
  });

  it('renders product catalog items and adds product to cart on click', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Miniket Rice 25kg')).toBeInTheDocument();
      expect(screen.getByText('Soybean Oil 5L')).toBeInTheDocument();
    });

    // Add Miniket Rice to cart
    fireEvent.click(screen.getByText('Miniket Rice 25kg'));

    // Verify item is added to cart panel
    await waitFor(() => {
      expect(screen.getByText('চেকআউট কার্ট')).toBeInTheDocument();
      expect(screen.getByText(/পেমেন্টে যান/i)).toBeInTheDocument();
    });
  });

  it('handles barcode scanner search submission', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    const barcodeInput = screen.getByPlaceholderText(/বারকোড স্ক্যান করুন বা SKU\/বারকোড লিখুন/i);
    fireEvent.change(barcodeInput, { target: { value: '8941234567890' } });
    const form = barcodeInput.closest('form');
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(posApiService.searchProducts).toHaveBeenCalledWith(
        'biz_test',
        expect.objectContaining({ q: '8941234567890' })
      );
    });
  });

  it('opens payment modal and confirms cash checkout', async () => {
    vi.mocked(posApiService.checkout).mockResolvedValue({
      success: true,
      data: {
        id: 'pchk_new1',
        businessId: 'biz_test',
        invoiceNumber: 'SALE-2026-000002',
        receiptNumber: 'RCP-20261108-00002',
        checkoutType: POSCheckoutType.CASH,
        subtotalMinor: 220000,
        discountMinor: 0,
        totalMinor: 220000,
        paidMinor: 220000,
        changeDueMinor: 0,
        outstandingMinor: 0,
        itemsCount: 1,
        items: [],
        createdAt: new Date().toISOString(),
      } as any,
    });

    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Miniket Rice 25kg')).toBeInTheDocument();
    });

    // Add item to cart
    fireEvent.click(screen.getByText('Miniket Rice 25kg'));

    // Proceed to pay
    await waitFor(() => {
      const payBtn = screen.getByText(/পেমেন্টে যান/i);
      fireEvent.click(payBtn);
    });

    // Verify Payment Modal opened
    await waitFor(() => {
      expect(screen.getByText(/পেমেন্ট ও চেকআউট সম্পন্ন করুন/i)).toBeInTheDocument();
      expect(screen.getByText(/নগদ \(Cash\)/i)).toBeInTheDocument();
    });

    // Confirm checkout
    const confirmBtn = screen.getByText(/বিক্রয় নিশ্চিত করুন/i);
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(posApiService.checkout).toHaveBeenCalledWith(
        'biz_test',
        expect.objectContaining({
          checkoutType: POSCheckoutType.CASH,
        }),
        expect.any(String)
      );
      expect(screen.getByText(/বিক্রয় সফলভাবে সম্পন্ন হয়েছে!/i)).toBeInTheDocument();
    });
  });

  it('switches to Sales History view and renders transaction list', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    // Click Sales History tab
    fireEvent.click(screen.getByText(/বিক্রয় ইতিহাস/i));

    await waitFor(() => {
      expect(posApiService.listTransactions).toHaveBeenCalled();
      expect(screen.getByText('RCP-20261108-00001')).toBeInTheDocument();
      expect(screen.getByText('Rahim Traders')).toBeInTheDocument();
    });
  });

  it('switches to Daily Reports view and renders summary cards', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    // Click Daily Reports tab
    fireEvent.click(screen.getByText(/দৈনিক রিপোর্ট/i));

    await waitFor(() => {
      expect(posApiService.getDailyReport).toHaveBeenCalled();
      expect(screen.getByText(/দৈনিক বিক্রয় ও ক্যাশিয়ার রিপোর্ট/i)).toBeInTheDocument();
      expect(screen.getByText(/আজকের মোট বিক্রয়/i)).toBeInTheDocument();
      expect(screen.getByText(/সর্বোচ্চ বিক্রিত পণ্য/i)).toBeInTheDocument();
    });
  });

  it('opens and closes shift session modal', async () => {
    render(
      <PosDashboard
        businessId="biz_test"
        businessName="Techy Super Retail"
        isBengali={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Techy Super Retail/i)).toBeInTheDocument();
    });

    // Click Shift button in header
    const shiftBtn = screen.getByText(/শিফট/i);
    fireEvent.click(shiftBtn);

    await waitFor(() => {
      expect(screen.getByText(/ক্যাশিয়ার শিফট সেশন/i)).toBeInTheDocument();
      expect(screen.getByText(/নতুন শিফট শুরু করতে/i)).toBeInTheDocument();
    });

    // Close modal
    fireEvent.click(screen.getByText('✕'));
    await waitFor(() => {
      expect(screen.queryByText(/ক্যাশিয়ার শিফট সেশন/i)).not.toBeInTheDocument();
    });
  });
});
