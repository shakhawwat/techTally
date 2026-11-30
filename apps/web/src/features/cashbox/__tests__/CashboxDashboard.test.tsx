import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CashboxDashboard } from '../components/CashboxDashboard';
import { CashInModal } from '../components/CashInModal';
import { CashOutModal } from '../components/CashOutModal';
import { CashSessionModal } from '../components/CashSessionModal';
import { cashboxService } from '../services/cashboxService';
import { CashTransactionType, CurrencyCode } from '../types/cashbox.types';

vi.mock('../services/cashboxService', () => ({
  cashboxService: {
    getSummary: vi.fn(),
    listTransactions: vi.fn(),
    getCategories: vi.fn(),
    getSessions: vi.fn(),
    getCurrentSession: vi.fn(),
    recordIncome: vi.fn(),
    recordExpense: vi.fn(),
    recordCapitalDeposit: vi.fn(),
    recordCapitalWithdrawal: vi.fn(),
    recordTransfer: vi.fn(),
    openSession: vi.fn(),
    closeSession: vi.fn(),
    reverseTransaction: vi.fn(),
  },
}));

describe('CashboxDashboard React Component Tests', () => {
  const dummyBusinessId = 'biz_test_123';

  const mockSummary = {
    businessId: dummyBusinessId,
    currency: CurrencyCode.BDT,
    currentCashBalancePoisha: 140000, // ৳1,400.00
    todayInflowPoisha: 160000, // ৳1,600.00
    todayOutflowPoisha: 20000, // ৳200.00
    todayNetCashflowPoisha: 140000, // ৳1,400.00
    activeSession: {
      id: 'cses_1',
      businessId: dummyBusinessId,
      sessionNumber: 1,
      cashAccountId: 'acc_cash_1000',
      status: 'OPEN' as any,
      openedAt: new Date().toISOString(),
      openedByUserId: 'usr_owner_1',
      openingCountedPoisha: 100000,
      openingLedgerPoisha: 100000,
      openingVariancePoisha: 0,
      businessTimezone: 'Asia/Dhaka',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    lastClosedSession: null,
    asOfTimestamp: new Date().toISOString(),
  };

  const mockTransactions = {
    items: [
      {
        id: 'csh_income_1',
        businessId: dummyBusinessId,
        journalEntryId: 'jrn_1',
        sourceType: 'CASH_VOUCHER',
        sourceReference: 'REC-001',
        transactionType: CashTransactionType.INCOME,
        direction: 'INFLOW' as const,
        amountPoisha: 50000,
        description: 'Counter Cash Sale',
        payeeOrPayerName: 'Walk-in Customer',
        transactionDate: new Date().toISOString(),
        postingTimestamp: new Date().toISOString(),
        isReversed: false,
        runningBalancePoisha: 140000,
      },
      {
        id: 'csh_expense_1',
        businessId: dummyBusinessId,
        journalEntryId: 'jrn_2',
        sourceType: 'CASH_VOUCHER',
        sourceReference: 'EXP-001',
        transactionType: CashTransactionType.EXPENSE,
        direction: 'OUTFLOW' as const,
        amountPoisha: 20000,
        description: 'Office tea and snacks',
        categoryCode: 'SNACKS',
        categoryName: 'নাস্তা ও আপ্যায়ন',
        payeeOrPayerName: 'Local Tea Stall',
        transactionDate: new Date().toISOString(),
        postingTimestamp: new Date().toISOString(),
        isReversed: false,
        runningBalancePoisha: 90000,
      },
    ],
    total: 2,
    page: 1,
    limit: 50,
    totalPages: 1,
  };

  const mockCategories = {
    categories: [
      {
        id: 'expcat_1',
        businessId: dummyBusinessId,
        name: 'Snacks & Tea',
        nameBn: 'নাস্তা ও আপ্যায়ন',
        code: 'SNACKS',
        linkedAccountId: 'acc_exp_6000',
        isActive: true,
        isSystemDefault: true,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cashboxService.getSummary).mockResolvedValue({
      success: true,
      data: mockSummary,
      
    });
    vi.mocked(cashboxService.listTransactions).mockResolvedValue({
      success: true,
      data: mockTransactions,
      
    });
    vi.mocked(cashboxService.getCategories).mockResolvedValue({
      success: true,
      data: mockCategories,
      
    });
    vi.mocked(cashboxService.getSessions).mockResolvedValue({
      success: true,
      data: { items: [], total: 0 },
      
    });
  });

  it('renders Cashbox dashboard with Bengali headers and 4 summary cards', async () => {
    render(<CashboxDashboard businessId={dummyBusinessId} isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('ক্যাশবক্স')).toBeInTheDocument();
      expect(screen.getByText('আপনার ব্যবসার নগদ টাকার হিসাব')).toBeInTheDocument();
    });

    // 4 Summary cards
    expect(screen.getByText('বর্তমান নগদ')).toBeInTheDocument();
    expect(screen.getByText('আজকের জমা')).toBeInTheDocument();
    expect(screen.getByText('আজকের খরচ')).toBeInTheDocument();
    expect(screen.getByText('আজকের নিট পরিবর্তন')).toBeInTheDocument();

    // Check formatted amounts
    expect(screen.getAllByText('৳1,400.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('৳1,600.00')).toBeInTheDocument();
    expect(screen.getByText('৳200.00')).toBeInTheDocument();
  });

  it('renders quick action buttons and active drawer shift banner', async () => {
    render(<CashboxDashboard businessId={dummyBusinessId} isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByTestId('action-cash-in')).toBeInTheDocument();
      expect(screen.getByTestId('action-cash-out')).toBeInTheDocument();
      expect(screen.getByTestId('action-owner-deposit')).toBeInTheDocument();
      expect(screen.getByTestId('action-owner-withdrawal')).toBeInTheDocument();
      expect(screen.getByTestId('action-transfer')).toBeInTheDocument();
      expect(screen.getByTestId('action-session')).toBeInTheDocument();
      expect(screen.getByText(/সেশন #1 চলমান/)).toBeInTheDocument();
    });
  });

  it('renders transactions table with inflow, outflow, and running balances', async () => {
    render(<CashboxDashboard businessId={dummyBusinessId} isBengali={true} />);

    await waitFor(() => {
      expect(screen.getByText('Counter Cash Sale')).toBeInTheDocument();
      expect(screen.getByText('Office tea and snacks')).toBeInTheDocument();
      expect(screen.getByText('+৳500.00')).toBeInTheDocument();
      expect(screen.getByText('-৳200.00')).toBeInTheDocument();
    });
  });

  it('submits Cash In modal correctly', async () => {
    vi.mocked(cashboxService.recordIncome).mockResolvedValue({
      success: true,
      data: { voucher: {} as any, journalEntryId: 'jrn_x' },
      
    });

    const onSuccess = vi.fn();
    const onClose = vi.fn();

    render(
      <CashInModal
        businessId={dummyBusinessId}
        isOpen={true}
        onClose={onClose}
        onSuccess={onSuccess}
        isBengali={true}
      />
    );

    expect(screen.getByText('নগদ টাকা জমা (ক্যাশ ইন)')).toBeInTheDocument();

    const amountInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(amountInput, { target: { value: '500' } });

    const descInput = screen.getByPlaceholderText('উদা: কাউন্টার ক্যাশ বিক্রি');
    fireEvent.change(descInput, { target: { value: 'Counter Sale' } });

    const form = amountInput.closest('form')!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(cashboxService.recordIncome).toHaveBeenCalledWith(
        dummyBusinessId,
        expect.objectContaining({
          amountPoisha: 50000,
          description: 'Counter Sale',
        })
      );
      expect(onSuccess).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('submits Cash Out modal with expense category correctly', async () => {
    vi.mocked(cashboxService.recordExpense).mockResolvedValue({
      success: true,
      data: { voucher: {} as any, journalEntryId: 'jrn_y' },
      
    });

    const onSuccess = vi.fn();
    const onClose = vi.fn();

    render(
      <CashOutModal
        businessId={dummyBusinessId}
        isOpen={true}
        categories={mockCategories.categories}
        onClose={onClose}
        onSuccess={onSuccess}
        isBengali={true}
      />
    );

    expect(screen.getByText('নগদ খরচ (ক্যাশ আউট)')).toBeInTheDocument();

    const amountInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(amountInput, { target: { value: '150' } });

    const descInput = screen.getByPlaceholderText('উদা: অফিসের চা-নাস্তা খরচ');
    fireEvent.change(descInput, { target: { value: 'Tea and biscuits' } });

    const form = amountInput.closest('form')!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(cashboxService.recordExpense).toHaveBeenCalledWith(
        dummyBusinessId,
        expect.objectContaining({
          amountPoisha: 15000,
          categoryCode: 'SNACKS',
          description: 'Tea and biscuits',
        })
      );
      expect(onSuccess).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('displays expected ledger cash and variance in CashSessionModal', async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    render(
      <CashSessionModal
        businessId={dummyBusinessId}
        isOpen={true}
        activeSession={mockSummary.activeSession}
        currentGlBalancePoisha={140000}
        onClose={onClose}
        onSuccess={onSuccess}
        isBengali={true}
      />
    );

    expect(screen.getByText(/দিনের ক্যাশ হিসাব বন্ধ ও সমন্বয়/)).toBeInTheDocument();
    expect(screen.getByText('৳1,400.00')).toBeInTheDocument();

    const countInput = screen.getByPlaceholderText('0.00');
    fireEvent.change(countInput, { target: { value: '1390' } }); // ৳10 shortage

    await waitFor(() => {
      expect(screen.getByText(/10\.00 ঘাটতি/i)).toBeInTheDocument();
    });
  });
});
