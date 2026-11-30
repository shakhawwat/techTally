import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { KhataOverviewView } from '../components/KhataOverviewView';
import { formatPoisha, parseToPoisha } from '../utils/money';

// Mock khataService
vi.mock('../services/khataService', () => ({
  khataService: {
    getSummary: vi.fn().mockResolvedValue({
      success: true,
      data: {
        totalReceivableMinor: 250000,
        totalPayableMinor: 100000,
        netBalanceMinor: 150000,
        customerCount: 3,
        supplierCount: 2,
        activeContactsCount: 5,
      },
    }),
    listContacts: vi.fn().mockResolvedValue({
      success: true,
      data: [
        {
          id: 'cnt_01',
          name: 'Al-Madina Store',
          contactType: 'CUSTOMER',
          phone: '01811223344',
          receivableDueMinor: 150000,
          payableDueMinor: 0,
          isArchived: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'cnt_02',
          name: 'Bengal Paper Mills',
          contactType: 'SUPPLIER',
          phone: '01711223344',
          receivableDueMinor: 0,
          payableDueMinor: 100000,
          isArchived: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    }),
    getContactStatement: vi.fn().mockResolvedValue({
      success: true,
      data: {
        contactId: 'cnt_01',
        contactName: 'Al-Madina Store',
        contactType: 'CUSTOMER',
        fromDate: new Date().toISOString(),
        toDate: new Date().toISOString(),
        openingBalanceMinor: 0,
        totalDebitsMinor: 150000,
        totalCreditsMinor: 0,
        closingBalanceMinor: 150000,
        entries: [],
      },
    }),
  },
}));

describe('Money Utilities (Poisha & Bengali Digits)', () => {
  it('formats minor poisha into Bengali currency string', () => {
    expect(formatPoisha(250000, { isBengali: true })).toBe('৳২,৫০০.০০');
    expect(formatPoisha(250000, { isBengali: false })).toBe('৳2,500.00');
  });

  it('parses Bengali and English decimal input strings into minor integer poisha', () => {
    expect(parseToPoisha('2500.50')).toBe(250050);
    expect(parseToPoisha('২৫০০.৫০')).toBe(250050);
    expect(parseToPoisha('৳ 1000')).toBe(100000);
  });

  it('rejects invalid or negative amounts in parseToPoisha', () => {
    expect(() => parseToPoisha('-100')).toThrow();
    expect(() => parseToPoisha('invalid')).toThrow();
    expect(() => parseToPoisha('10.999')).toThrow();
  });
});

describe('KhataOverviewView Component Tests', () => {
  it('renders metrics cards with totals and quick action buttons', async () => {
    render(<KhataOverviewView businessId="biz_test_01" lang="bn" />);

    // Check financial metrics labels
    expect(screen.getByText('মোট পাবো')).toBeInTheDocument();
    expect(screen.getByText('মোট দেবো')).toBeInTheDocument();
    expect(screen.getByText('নীট ব্যালেন্স')).toBeInTheDocument();

    // Check action shortcuts
    expect(screen.getByText('বাকিতে বিক্রি')).toBeInTheDocument();
    expect(screen.getByText('টাকা পেলাম')).toBeInTheDocument();
    expect(screen.getByText('বাকিতে কিনলাম')).toBeInTheDocument();
    expect(screen.getByText('টাকা দিলাম')).toBeInTheDocument();

    // Check contacts table renders
    const contactName = await screen.findByText('Al-Madina Store');
    expect(contactName).toBeInTheDocument();
    expect(screen.getByText('Bengal Paper Mills')).toBeInTheDocument();
  });

  it('opens and closes Add Contact modal', async () => {
    render(<KhataOverviewView businessId="biz_test_01" lang="bn" />);

    const addBtn = screen.getByText('+ নতুন কাস্টমার/সাপ্লায়ার');
    fireEvent.click(addBtn);

    // Modal opens
    expect(screen.getByText('নাম *')).toBeInTheDocument();

    // Close button
    const closeBtn = screen.getByText('বাতিল');
    fireEvent.click(closeBtn);

    // Modal closed
    expect(screen.queryByText('নাম *')).not.toBeInTheDocument();
  });
});
