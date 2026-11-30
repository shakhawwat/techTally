import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ContactDirectoryView } from '../features/khata/components/ContactDirectoryView';
import { KhataOverviewView } from '../features/khata/components/KhataOverviewView';
import { khataService } from '../features/khata/services/khataService';

const ProblemChild: React.FC<{ shouldThrow?: boolean }> = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('Test intentional render explosion');
  }
  return <div>Normal Content</div>;
};

describe('ErrorBoundary & Khata White Screen Prevention Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('1. ErrorBoundary catches render exception and renders localized fallback UI instead of blank screen', () => {
    // Suppress console.error in vitest output for expected error boundary log
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('কিছু একটি সমস্যা হয়েছে')).toBeInTheDocument();
    expect(screen.getByText('পুনরায় চেষ্টা করুন')).toBeInTheDocument();
    expect(screen.getByText('রিলোড করুন')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('2. ErrorBoundary onReset can recover when error condition resolves', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    let allowPass = false;
    const DynamicChild = () => {
      if (!allowPass) {
        throw new Error('Initial test explosion');
      }
      return <div>Normal Content Recovered</div>;
    };

    render(
      <ErrorBoundary onReset={() => { allowPass = true; }}>
        <DynamicChild />
      </ErrorBoundary>
    );
    expect(screen.getByText('কিছু একটি সমস্যা হয়েছে')).toBeInTheDocument();

    // Click retry
    fireEvent.click(screen.getByText('পুনরায় চেষ্টা করুন'));
    expect(screen.getByText('Normal Content Recovered')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('3. ContactDirectoryView renders cleanly with an empty array without crashing', () => {
    render(
      <ContactDirectoryView
        businessId="biz_123"
        lang="bn"
        contacts={[]}
        selectedContact={null}
        onSelectContact={() => {}}
        filterType="ALL"
        onFilterChange={() => {}}
        searchQuery=""
        onSearchChange={() => {}}
        isLoading={false}
        onRefresh={() => {}}
      />
    );

    expect(screen.getByText('কোন কাস্টমার বা সাপ্লায়ার পাওয়া যায়নি')).toBeInTheDocument();
  });

  it('4. ContactDirectoryView does not crash if contacts prop is non-array (defensive guard)', () => {
    render(
      <ContactDirectoryView
        businessId="biz_123"
        lang="bn"
        contacts={null as any}
        selectedContact={null}
        onSelectContact={() => {}}
        filterType="ALL"
        onFilterChange={() => {}}
        searchQuery=""
        onSearchChange={() => {}}
        isLoading={false}
        onRefresh={() => {}}
      />
    );

    expect(screen.getByText('কোন কাস্টমার বা সাপ্লায়ার পাওয়া যায়নি')).toBeInTheDocument();
  });

  it('5. KhataOverviewView renders without white screen when backend returns object envelope in data', async () => {
    vi.spyOn(khataService, 'getSummary').mockResolvedValue({
      success: true,
      data: {
        totalReceivableMinor: 50000,
        totalPayableMinor: 20000,
        netBalanceMinor: 30000,
        customerCount: 1,
        supplierCount: 1,
        activeContactsCount: 2,
      },
    } as any);

    // Simulate backend response returning envelope object: { contacts: [...], total: 1 }
    vi.spyOn(khataService, 'listContacts').mockResolvedValue({
      success: true,
      data: {
        contacts: [
          {
            id: 'c_1',
            businessId: 'biz_123',
            name: 'Rahim Traders',
            displayName: 'Rahim Traders',
            contactType: 'CUSTOMER',
            phone: '01711000000',
            receivableDueMinor: 50000,
            payableDueMinor: 0,
            status: 'ACTIVE',
            isArchived: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    } as any);

    render(<KhataOverviewView businessId="biz_123" lang="bn" />);

    await waitFor(() => {
      expect(screen.getByText('Rahim Traders')).toBeInTheDocument();
    });

    expect(screen.getAllByText('৳৫০০.০০').length).toBeGreaterThanOrEqual(1);
  });
});
