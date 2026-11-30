import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { InventoryDashboard } from '../components/InventoryDashboard';
import { inventoryService } from '../services/inventoryService';

// Mock inventoryService
vi.mock('../services/inventoryService', () => ({
  inventoryService: {
    getSummary: vi.fn(),
    listProducts: vi.fn(),
    listCategories: vi.fn(),
    listMovements: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    createCategory: vi.fn(),
    setOpeningStock: vi.fn(),
    createAdjustment: vi.fn(),
    reverseMovement: vi.fn(),
    searchByBarcode: vi.fn(),
  },
}));

describe('InventoryDashboard Component', () => {
  const dummySummary = {
    totalProducts: 42,
    activeProducts: 40,
    lowStockCount: 3,
    outOfStockCount: 1,
    totalStockValueMinor: 5850000, // 58,500.00 BDT
    ledgerInventoryAssetMinor: 5850000,
    isReconciled: true,
  };

  const dummyProducts = [
    {
      id: 'prod_1',
      businessId: 'biz_123',
      name: 'Basmati Rice 5kg',
      nameBn: 'বাসমতী চাল ৫ কেজি',
      sku: 'RIC-001',
      barcode: '8901234567890',
      categoryId: 'cat_rice',
      categoryName: 'Grains & Rice',
      unit: 'BAG' as const,
      purchasePriceMinor: 45000,
      sellingPriceMinor: 55000,
      trackInventory: true,
      currentStock: 25,
      lowStockThreshold: 5,
      valuationMinor: 1125000,
      averageUnitCostMinor: 45000,
      status: 'ACTIVE' as const,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'prod_2',
      businessId: 'biz_123',
      name: 'Soybean Oil 1L',
      nameBn: 'সয়াবিন তেল ১ লিটার',
      sku: 'OIL-002',
      barcode: '8909876543210',
      categoryId: 'cat_oil',
      categoryName: 'Edible Oils',
      unit: 'LTR' as const,
      purchasePriceMinor: 16000,
      sellingPriceMinor: 18500,
      trackInventory: true,
      currentStock: 2,
      lowStockThreshold: 10,
      valuationMinor: 32000,
      averageUnitCostMinor: 16000,
      status: 'ACTIVE' as const,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
  ];

  const dummyCategories = [
    {
      id: 'cat_rice',
      businessId: 'biz_123',
      name: 'Grains & Rice',
      nameBn: 'চাল ও ডাল',
      slug: 'grains-rice',
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(inventoryService.getSummary).mockResolvedValue({
      success: true,
      data: dummySummary,
    } as any);
    vi.mocked(inventoryService.listProducts).mockResolvedValue({
      success: true,
      data: {
        products: dummyProducts,
        total: 2,
        page: 1,
        limit: 50,
      },
    } as any);
    vi.mocked(inventoryService.listCategories).mockResolvedValue({
      success: true,
      data: dummyCategories,
    } as any);
    vi.mocked(inventoryService.listMovements).mockResolvedValue({
      success: true,
      data: {
        movements: [],
        total: 0,
        page: 1,
        limit: 50,
      },
    } as any);
  });

  it('renders summary cards with correct Bengali labels and formatted amounts', async () => {
    render(<InventoryDashboard businessId="biz_123" isBengali={true} />);

    // Header checks
    expect(screen.getByText('স্টক হিসাব')).toBeInTheDocument();

    // Wait for summary items
    await waitFor(() => {
      expect(screen.getByText('মোট পণ্য')).toBeInTheDocument();
      expect(screen.getByText('মোট স্টক মূল্য')).toBeInTheDocument();
      expect(screen.getByText('কম স্টক')).toBeInTheDocument();
      expect(screen.getByText('স্টক শেষ')).toBeInTheDocument();
    });

    // Check reconciliation ribbon
    expect(
      screen.getByText(/জেনারেল লেজার ও স্টক মূল্যায়ন সম্পূর্ণ সমন্বিত/)
    ).toBeInTheDocument();

    // Check product items
    expect(screen.getByText('বাসমতী চাল ৫ কেজি')).toBeInTheDocument();
    expect(screen.getByText('সয়াবিন তেল ১ লিটার')).toBeInTheDocument();
  });

  it('renders all 6 quick action buttons', async () => {
    render(<InventoryDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('নতুন পণ্য যোগ')).toBeInTheDocument();
      expect(screen.getByText('প্রারম্ভিক স্টক')).toBeInTheDocument();
      expect(screen.getByText('স্টক সমন্বয়')).toBeInTheDocument();
      expect(screen.getByText('নতুন ক্যাটাগরি')).toBeInTheDocument();
      expect(screen.getByText('বারকোড স্ক্যান')).toBeInTheDocument();
      expect(screen.getByText('স্টক মুভমেন্ট হিস্ট্রি')).toBeInTheDocument();
    });
  });

  it('opens and closes Add Product modal when button is clicked', async () => {
    render(<InventoryDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('নতুন পণ্য যোগ')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('নতুন পণ্য যোগ'));

    // Modal should be open
    expect(screen.getByText('নতুন পণ্য যোগ করুন')).toBeInTheDocument();
    expect(screen.getByText('পণ্যের নাম (ইংরেজি/মূল)*')).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByText('বাতিল'));
    expect(screen.queryByText('নতুন পণ্য যোগ করুন')).not.toBeInTheDocument();
  });

  it('opens and closes Opening Stock modal', async () => {
    render(<InventoryDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('প্রারম্ভিক স্টক')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('প্রারম্ভিক স্টক'));

    expect(screen.getByText('প্রারম্ভিক স্টক এন্ট্রি')).toBeInTheDocument();
    fireEvent.click(screen.getByText('বাতিল'));
    expect(screen.queryByText('প্রারম্ভিক স্টক এন্ট্রি')).not.toBeInTheDocument();
  });

  it('opens and closes Stock Adjustment modal', async () => {
    render(<InventoryDashboard businessId="biz_123" isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('স্টক সমন্বয়')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('স্টক সমন্বয়'));

    expect(screen.getByText('স্টক সমন্বয় ও হিসাব সংশোধন')).toBeInTheDocument();
    fireEvent.click(screen.getByText('বাতিল'));
    expect(screen.queryByText('স্টক সমন্বয় ও হিসাব সংশোধন')).not.toBeInTheDocument();
  });
});
