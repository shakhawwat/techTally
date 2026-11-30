import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { KhataDashboard } from '../components/KhataDashboard';
import { KhataSummaryCard } from '../components/KhataSummaryCard';
import { QuickTransactionActions } from '../components/QuickTransactionActions';
import { ContactTypeFilters } from '../components/ContactTypeFilters';
import { EmptyContactsState } from '../components/EmptyContactsState';
import { KhataLoadingState } from '../components/KhataLoadingState';
import { KhataErrorState } from '../components/KhataErrorState';
import { khataService } from '../services/khataService';

describe('Digital Khata UI Component Architecture & Layout Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. KhataSummaryCard', () => {
    it('renders receivable card with formatted poisha, count badge, and label in Bengali', () => {
      render(
        <KhataSummaryCard
          label="মোট পাবো"
          amountMinor={125050}
          isBengali={true}
          count={5}
          countLabel="কাস্টমার"
          subtitle="কাস্টমারদের নিকট বর্তমান বাকি"
          variant="receivable"
        />
      );

      expect(screen.getByText('মোট পাবো')).toBeInTheDocument();
      expect(screen.getByText('৳১,২৫০.৫০')).toBeInTheDocument();
      expect(screen.getByText('5 কাস্টমার')).toBeInTheDocument();
      expect(screen.getByText('কাস্টমারদের নিকট বর্তমান বাকি')).toBeInTheDocument();
    });

    it('renders net card with dark styling variant and formatted poisha in English', () => {
      render(
        <KhataSummaryCard
          label="Net Position"
          amountMinor={50000}
          isBengali={false}
          count={3}
          countLabel="Active"
          subtitle="Net difference"
          variant="net"
        />
      );

      expect(screen.getByText('Net Position')).toBeInTheDocument();
      expect(screen.getByText('৳500.00')).toBeInTheDocument();
      expect(screen.getByText('3 Active')).toBeInTheDocument();
    });
  });

  describe('2. QuickTransactionActions', () => {
    it('renders all 4 financial action buttons and handles clicks', () => {
      const onCreditSale = vi.fn();
      const onCustomerPayment = vi.fn();
      const onCreditPurchase = vi.fn();
      const onSupplierPayment = vi.fn();

      render(
        <QuickTransactionActions
          lang="bn"
          onCreditSale={onCreditSale}
          onCustomerPayment={onCustomerPayment}
          onCreditPurchase={onCreditPurchase}
          onSupplierPayment={onSupplierPayment}
        />
      );

      const saleBtn = screen.getByTestId('khata-action-credit-sale');
      const payBtn = screen.getByTestId('khata-action-customer-payment');
      const purchaseBtn = screen.getByTestId('khata-action-credit-purchase');
      const supplierBtn = screen.getByTestId('khata-action-supplier-payment');

      expect(saleBtn).toHaveTextContent('বাকিতে বিক্রি');
      expect(payBtn).toHaveTextContent('টাকা পেলাম');
      expect(purchaseBtn).toHaveTextContent('বাকিতে কিনলাম');
      expect(supplierBtn).toHaveTextContent('টাকা দিলাম');

      fireEvent.click(saleBtn);
      expect(onCreditSale).toHaveBeenCalledTimes(1);

      fireEvent.click(payBtn);
      expect(onCustomerPayment).toHaveBeenCalledTimes(1);

      fireEvent.click(purchaseBtn);
      expect(onCreditPurchase).toHaveBeenCalledTimes(1);

      fireEvent.click(supplierBtn);
      expect(onSupplierPayment).toHaveBeenCalledTimes(1);
    });

    it('renders quick action buttons in English when lang="en"', () => {
      render(
        <QuickTransactionActions
          lang="en"
          onCreditSale={vi.fn()}
          onCustomerPayment={vi.fn()}
          onCreditPurchase={vi.fn()}
          onSupplierPayment={vi.fn()}
        />
      );

      expect(screen.getByText('Credit Sale')).toBeInTheDocument();
      expect(screen.getByText('Customer Payment')).toBeInTheDocument();
      expect(screen.getByText('Credit Purchase')).toBeInTheDocument();
      expect(screen.getByText('Supplier Payment')).toBeInTheDocument();
    });
  });

  describe('3. ContactTypeFilters', () => {
    it('switches between ALL, CUSTOMER, and SUPPLIER filter tabs', () => {
      const onFilterChange = vi.fn();
      render(
        <ContactTypeFilters
          filterType="ALL"
          onFilterChange={onFilterChange}
          lang="bn"
        />
      );

      const customerFilter = screen.getByTestId('khata-filter-customer');
      const supplierFilter = screen.getByTestId('khata-filter-supplier');

      fireEvent.click(customerFilter);
      expect(onFilterChange).toHaveBeenCalledWith('CUSTOMER');

      fireEvent.click(supplierFilter);
      expect(onFilterChange).toHaveBeenCalledWith('SUPPLIER');
    });
  });

  describe('4. EmptyContactsState', () => {
    it('displays professional Bengali empty state and triggers Add Contact', () => {
      const onAdd = vi.fn();
      render(<EmptyContactsState lang="bn" onAddContact={onAdd} />);

      expect(screen.getByText('এখনো কোনো কাস্টমার বা সাপ্লায়ার নেই')).toBeInTheDocument();
      expect(screen.getByText('কোন কাস্টমার বা সাপ্লায়ার পাওয়া যায়নি')).toBeInTheDocument();

      const addBtn = screen.getByTestId('khata-empty-add-btn');
      fireEvent.click(addBtn);
      expect(onAdd).toHaveBeenCalledTimes(1);
    });
  });

  describe('5. Loading & Error States', () => {
    it('renders loading spinner and message', () => {
      render(<KhataLoadingState lang="bn" />);
      expect(screen.getByText('অপেক্ষা করুন...')).toBeInTheDocument();
    });

    it('renders error state with message and retry action', () => {
      const onRetry = vi.fn();
      render(
        <KhataErrorState
          error="সার্ভার কানেকশন এরর"
          lang="bn"
          onRetry={onRetry}
        />
      );

      expect(screen.getByText('সার্ভার কানেকশন এরর')).toBeInTheDocument();
      const retryBtn = screen.getByText('পুনরায় চেষ্টা করুন');
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('6. Full KhataDashboard Integration', () => {
    it('renders complete dashboard with header, summary, quick actions, search, and contacts in English', async () => {
      vi.spyOn(khataService, 'getSummary').mockResolvedValue({
        success: true,
        data: {
          totalReceivableMinor: 300000,
          totalPayableMinor: 150000,
          netBalanceMinor: 150000,
          customerCount: 4,
          supplierCount: 2,
          activeContactsCount: 6,
        },
      } as any);

      vi.spyOn(khataService, 'listContacts').mockResolvedValue({
        success: true,
        data: {
          contacts: [
            {
              id: 'c1',
              name: 'Dhaka Tech Traders',
              contactType: 'CUSTOMER',
              phone: '01700000000',
              receivableDueMinor: 300000,
              payableDueMinor: 0,
              isArchived: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          total: 1,
        },
      } as any);

      render(<KhataDashboard businessId="biz_en_test" lang="en" />);

      // Verify header in English
      expect(screen.getByText('Digital Khata')).toBeInTheDocument();
      expect(screen.getByText('Track your business receivables and payables')).toBeInTheDocument();

      // Verify summary labels in English
      expect(screen.getByText('Total Receivable')).toBeInTheDocument();
      expect(screen.getByText('Total Payable')).toBeInTheDocument();
      expect(screen.getByText('Net Balance')).toBeInTheDocument();

      // Verify Contact Row loaded
      await waitFor(() => {
        expect(screen.getByText('Dhaka Tech Traders')).toBeInTheDocument();
      });

      expect(screen.getAllByText('৳3,000.00').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Statement →')).toBeInTheDocument();
    });
  });
});
