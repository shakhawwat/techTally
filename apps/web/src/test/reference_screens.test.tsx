import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BusinessToolsGrid } from '../features/khata/components/BusinessToolsGrid';
import { PaymentsWalletView } from '../features/payments/components/PaymentsWalletView';
import { MenuView } from '../features/menu/components/MenuView';
import { AuthProvider } from '../context/AuthContext';
import { BusinessProvider, Business } from '../context/BusinessContext';
import { LanguageProvider } from '../context/LanguageContext';

describe('Screen A: BusinessToolsGrid Component', () => {
  it('renders all 8 business shortcut tools in Bengali', () => {
    const handleSwitch = vi.fn();
    const handleCashbox = vi.fn();
    const handleInventory = vi.fn();

    render(
      <BusinessToolsGrid
        lang="bn"
        onSwitchBusiness={handleSwitch}
        onOpenCashbox={handleCashbox}
        onOpenInventory={handleInventory}
      />
    );

    // Verify all 8 tools are present
    expect(screen.getByText('মাল্টি ব্যবসা')).toBeInTheDocument();
    expect(screen.getByText('স্টক হিসাব')).toBeInTheDocument();
    expect(screen.getByText('ব্যবসার নোট')).toBeInTheDocument();
    expect(screen.getByText('গ্রুপ তাগাদা')).toBeInTheDocument();
    expect(screen.getByText('QR কোড')).toBeInTheDocument();
    expect(screen.getByText('ডাটা ব্যাকআপ')).toBeInTheDocument();
    expect(screen.getByText('খাতা মেসেজ')).toBeInTheDocument();
    expect(screen.getByText('ক্যাশবক্স')).toBeInTheDocument();

    // Tap Multi-business
    fireEvent.click(screen.getByText('মাল্টি ব্যবসা'));
    expect(handleSwitch).toHaveBeenCalledTimes(1);

    // Tap Cashbox
    fireEvent.click(screen.getByText('ক্যাশবক্স'));
    expect(handleCashbox).toHaveBeenCalledTimes(1);

    // Tap Stock Accounting (calls onOpenInventory)
    fireEvent.click(screen.getByText('স্টক হিসাব'));
    expect(handleInventory).toHaveBeenCalledTimes(1);
  });
});

describe('Screen B: PaymentsWalletView Component', () => {
  const dummyBiz: Business = {
    id: 'biz_test_123',
    name: 'ঢাকা টেক ট্রেডার্স',
    businessType: 'Retail',
    category: 'Electronics',
    ownerUserId: 'usr_owner_123',
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
    preferredLanguage: 'bn',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  it('renders hero wallet balance, regulatory notice, and all 8 payment services', () => {
    render(<PaymentsWalletView business={dummyBiz} lang="bn" />);

    expect(screen.getByText('ওয়ালেট ব্যালেন্স')).toBeInTheDocument();
    expect(screen.getByText('৳ ০.০০')).toBeInTheDocument();
    expect(screen.getByText(/আর্কিটেকচার ও নিয়ন্ত্রক সতর্কতা/)).toBeInTheDocument();
    expect(screen.getByText(/অভ্যন্তরীণ ক্যাশবক্স কোনো নিয়ন্ত্রিত ই-ওয়ালেট নয়/)).toBeInTheDocument();

    // Verify 8 payment services
    expect(screen.getAllByText('টাকা যোগ').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('সেন্ড মানি')).toBeInTheDocument();
    expect(screen.getByText('ব্যাংক ট্রান্সফার')).toBeInTheDocument();
    expect(screen.getByText('ওয়ালেট ট্রান্সফার')).toBeInTheDocument();
    expect(screen.getByText('মোবাইল রিচার্জ')).toBeInTheDocument();
    expect(screen.getByText('মার্চেন্ট পেমেন্ট')).toBeInTheDocument();
    expect(screen.getByText('কিউআর কোড')).toBeInTheDocument();
    expect(screen.getByText('বিল পেমেন্ট')).toBeInTheDocument();

    // Click service to test "Integration Required" modal
    fireEvent.click(screen.getByTestId('service-add_money'));
    expect(screen.getByText('ইন্টিগ্রেশন প্রয়োজন (Integration Required)')).toBeInTheDocument();
    expect(screen.getByText(/বাংলাদেশ ব্যাংক অনুমোদিত পেমেন্ট সার্ভিস প্রোভাইডার/)).toBeInTheDocument();
    expect(screen.getByText('বুঝেছি')).toBeInTheDocument();

    fireEvent.click(screen.getByText('বুঝেছি'));
  });
});

describe('Screen C: MenuView Component', () => {
  it('renders all 6 menu sections and handles navigation callbacks', () => {
    const handleSwitch = vi.fn();
    const handleAdd = vi.fn();
    const handleKhata = vi.fn();
    const handleCashbox = vi.fn();
    const handleLogout = vi.fn();
    const handleLogoutAll = vi.fn();

    render(
      <AuthProvider>
        <BusinessProvider>
          <LanguageProvider>
            <MenuView
              onSwitchBusiness={handleSwitch}
              onAddBusiness={handleAdd}
              onNavigateToKhata={handleKhata}
              onNavigateToCashbox={handleCashbox}
              onLogout={handleLogout}
              onLogoutAll={handleLogoutAll}
            />
          </LanguageProvider>
        </BusinessProvider>
      </AuthProvider>
    );

    // Check menu sections
    expect(screen.getByText('প্রিমিয়াম ও প্যাকেজ')).toBeInTheDocument();
    expect(screen.getByText('হিসাব (Accounts)')).toBeInTheDocument();
    expect(screen.getByText('ব্যবসার হিসাব')).toBeInTheDocument();
    expect(screen.getByText('টুলস ও সেটিংস')).toBeInTheDocument();
    expect(screen.getByText('সেশন ব্যবস্থাপনা')).toBeInTheDocument();

    // Check key items
    expect(screen.getByText('চার্ট অব অ্যাকাউন্টস')).toBeInTheDocument();
    expect(screen.getByText('ট্রানজেকশন হিস্ট্রি')).toBeInTheDocument();
    expect(screen.getByText('বাকি হিসাব')).toBeInTheDocument();
    expect(screen.getByText('লগআউট')).toBeInTheDocument();

    // Click Due Accounts
    fireEvent.click(screen.getByText('বাকি হিসাব'));
    expect(handleKhata).toHaveBeenCalledTimes(1);

    // Click Cash Accounts
    fireEvent.click(screen.getByText('ক্যাশ হিসাব'));
    expect(handleCashbox).toHaveBeenCalledTimes(1);

    // Click Logout button
    fireEvent.click(screen.getByText('লগআউট'));
    expect(handleLogout).toHaveBeenCalledTimes(1);

    // Click Logout All button
    fireEvent.click(screen.getByText('সব ডিভাইস থেকে লগআউট'));
    expect(handleLogoutAll).toHaveBeenCalledTimes(1);
  });
});
