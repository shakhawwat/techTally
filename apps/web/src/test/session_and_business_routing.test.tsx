import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { App } from '../app/App';
import { api } from '../core/api';

vi.mock('../features/khata/components/KhataOverviewView', () => ({
  KhataOverviewView: () => <div data-testid="khata-overview-view">Khata Overview Loaded</div>,
}));

describe('Session Restoration, Business Persistence & Routing Hotfix Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    api.setAccessToken(null);
    api.setActiveBusinessId(null);
  });

  it('1. Unauthenticated startup: renders WelcomePage without false redirect', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue(false);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('আপনার ব্যবসার হিসাব সহজে রাখুন')).toBeInTheDocument();
    });
    expect(screen.getByText('লগইন করুন')).toBeInTheDocument();
    expect(screen.queryByText('ব্যবসা সেটআপ শুরু করুন')).not.toBeInTheDocument();
  });

  it('2. First-time user with zero businesses: routes cleanly to OnboardingPage', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue(true);
    vi.spyOn(api, 'request').mockImplementation(async (path: string) => {
      if (path === '/api/v1/me') {
        return {
          success: true,
          data: {
            user: {
              id: 'usr_new_1',
              fullName: 'New Trader',
              email: 'new@techytally.com',
              status: 'active',
            },
          },
        };
      }
      if (path === '/api/v1/businesses') {
        return {
          success: true,
          data: { items: [], businesses: [], total: 0 },
        };
      }
      return { success: true, data: {} };
    });

    render(<App />);

    // Initially should show loading
    // Then once businesses confirmed empty, should show Onboarding Step 1
    await waitFor(() => {
      expect(screen.getByText('ব্যবসা সেটআপ শুরু করুন')).toBeInTheDocument();
    });
    expect(screen.getByText('সেটআপ শুরু করুন')).toBeInTheDocument();
  });

  it('3. Existing user with one business: restores session, loads business and directly renders Dashboard', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue(true);
    vi.spyOn(api, 'request').mockImplementation(async (path: string) => {
      if (path === '/api/v1/me') {
        return {
          success: true,
          data: {
            user: {
              id: 'usr_exist_1',
              fullName: 'Shakhawat Hossain',
              email: 'shakowathhh@gmail.com',
              status: 'active',
            },
          },
        };
      }
      if (path === '/api/v1/businesses') {
        return {
          success: true,
          data: {
            items: [
              {
                id: 'biz_techyfellow_1',
                name: 'techyfellow',
                businessType: 'RETAIL',
                ownerUserId: 'usr_exist_1',
                currency: 'BDT',
                timezone: 'Asia/Dhaka',
                preferredLanguage: 'bn',
                status: 'active',
              },
            ],
            total: 1,
          },
        };
      }
      if (path.includes('/members/me')) {
        return {
          success: true,
          data: {
            id: 'mem_1',
            businessId: 'biz_techyfellow_1',
            userId: 'usr_exist_1',
            role: 'OWNER',
            status: 'active',
          },
        };
      }
      return { success: true, data: {} };
    });

    render(<App />);

    // Must open DashboardPage directly without ever stopping at OnboardingPage!
    await waitFor(() => {
      expect(screen.getByText('techyfellow')).toBeInTheDocument();
    });
    expect(screen.getByTestId('khata-overview-view')).toBeInTheDocument();
    expect(screen.queryByText('ব্যবসা সেটআপ শুরু করুন')).not.toBeInTheDocument();
    expect(localStorage.getItem('techytally_active_business_id')).toBe('biz_techyfellow_1');
  });

  it('4. Existing user with multiple businesses: restores authorized selected business from localStorage', async () => {
    localStorage.setItem('techytally_active_business_id', 'biz_dhaka_2');

    vi.spyOn(api, 'refreshToken').mockResolvedValue(true);
    vi.spyOn(api, 'request').mockImplementation(async (path: string) => {
      if (path === '/api/v1/me') {
        return {
          success: true,
          data: {
            user: {
              id: 'usr_multi_1',
              fullName: 'Shakhawat Hossain',
              email: 'shakowathhh@gmail.com',
              status: 'active',
            },
          },
        };
      }
      if (path === '/api/v1/businesses') {
        return {
          success: true,
          data: {
            items: [
              {
                id: 'biz_techyfellow_1',
                name: 'techyfellow',
                businessType: 'RETAIL',
                ownerUserId: 'usr_multi_1',
                currency: 'BDT',
                timezone: 'Asia/Dhaka',
                preferredLanguage: 'bn',
                status: 'active',
              },
              {
                id: 'biz_dhaka_2',
                name: 'dhaka store',
                businessType: 'WHOLESALE',
                ownerUserId: 'usr_multi_1',
                currency: 'BDT',
                timezone: 'Asia/Dhaka',
                preferredLanguage: 'bn',
                status: 'active',
              },
            ],
            total: 2,
          },
        };
      }
      if (path.includes('/members/me')) {
        return {
          success: true,
          data: {
            id: 'mem_2',
            businessId: 'biz_dhaka_2',
            userId: 'usr_multi_1',
            role: 'OWNER',
            status: 'active',
          },
        };
      }
      return { success: true, data: {} };
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('dhaka store')).toBeInTheDocument();
    });
    expect(screen.getByTestId('khata-overview-view')).toBeInTheDocument();
    expect(screen.queryByText('ব্যবসা সেটআপ শুরু করুন')).not.toBeInTheDocument();
  });

  it('5. API failure during business load: displays retry card, NEVER false onboarding', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue(true);
    vi.spyOn(api, 'request').mockImplementation(async (path: string) => {
      if (path === '/api/v1/me') {
        return {
          success: true,
          data: {
            user: {
              id: 'usr_err_1',
              fullName: 'Tester',
              email: 'test@tt.com',
              status: 'active',
            },
          },
        };
      }
      if (path === '/api/v1/businesses') {
        return {
          success: false,
          error: {
            code: 'DATABASE_TIMEOUT',
            message: 'Database query timed out',
          },
        };
      }
      return { success: true, data: {} };
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('ব্যবসার তথ্য লোড করা যায়নি')).toBeInTheDocument();
    });
    expect(screen.getByText('পুনরায় চেষ্টা করুন')).toBeInTheDocument();
    // Must NOT falsely route to Onboarding!
    expect(screen.queryByText('ব্যবসা সেটআপ শুরু করুন')).not.toBeInTheDocument();
  });

  it('6. Logout clears business selection and active business ID', async () => {
    localStorage.setItem('techytally_active_business_id', 'biz_to_clear');
    api.setActiveBusinessId('biz_to_clear');

    vi.spyOn(api, 'refreshToken').mockResolvedValue(true);
    vi.spyOn(api, 'request').mockImplementation(async (path: string) => {
      if (path === '/api/v1/me') {
        return {
          success: true,
          data: {
            user: {
              id: 'usr_logout_1',
              fullName: 'Logout Tester',
              email: 'out@tt.com',
              status: 'active',
            },
          },
        };
      }
      if (path === '/api/v1/businesses') {
        return {
          success: true,
          data: {
            items: [
              {
                id: 'biz_to_clear',
                name: 'Logout Biz',
                businessType: 'RETAIL',
                ownerUserId: 'usr_logout_1',
                currency: 'BDT',
                timezone: 'Asia/Dhaka',
                preferredLanguage: 'bn',
                status: 'active',
              },
            ],
            total: 1,
          },
        };
      }
      if (path.includes('/members/me')) {
        return {
          success: true,
          data: { id: 'mem_1', role: 'OWNER', status: 'active' },
        };
      }
      if (path === '/api/v1/auth/logout') {
        return { success: true, data: {} };
      }
      return { success: true, data: {} };
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Logout Biz')).toBeInTheDocument();
    });

    // Click logout
    const logoutBtn = screen.getByRole('button', { name: /লগআউট/ });
    fireEvent.click(logoutBtn);

    // Modal opens, click confirm logout
    await waitFor(() => {
      expect(screen.getByText('আপনি কি লগআউট করতে চান?')).toBeInTheDocument();
    });
    const confirmBtn = screen.getByRole('button', { name: 'নিশ্চিত' });
    fireEvent.click(confirmBtn);

    // Should return to Welcome page
    await waitFor(() => {
      expect(screen.getByText('আপনার ব্যবসার হিসাব সহজে রাখুন')).toBeInTheDocument();
    });

    expect(localStorage.getItem('techytally_active_business_id')).toBeNull();
    expect(api.getActiveBusinessId()).toBeNull();
  });
});
