import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../core/api';
import { useAuth } from './AuthContext';

export interface Business {
  id: string;
  name: string;
  businessType: string;
  category?: string | null;
  ownerUserId: string;
  phone?: string | null;
  address?: string | null;
  currency: string;
  timezone: string;
  preferredLanguage: string;
  status: string;
  createdAt?: string;
}

export interface BusinessMembership {
  id: string;
  businessId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'ACCOUNTANT' | 'CASHIER' | 'VIEWER';
  status: string;
}

export type BusinessStateStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

const ACTIVE_BIZ_STORAGE_KEY = 'techytally_active_business_id';

interface BusinessContextType {
  businesses: Business[];
  activeBusiness: Business | null;
  activeMembership: BusinessMembership | null;
  isLoading: boolean;
  status: BusinessStateStatus;
  error: string | null;
  loadBusinesses: () => Promise<void>;
  switchBusiness: (business: Business) => Promise<void>;
  createBusiness: (payload: {
    name: string;
    businessType: string;
    category?: string;
    phone?: string;
    address?: string;
    currency?: string;
    timezone?: string;
    preferredLanguage?: string;
  }) => Promise<{ success: boolean; business?: Business; error?: string }>;
}

const BusinessContext = createContext<BusinessContextType | null>(null);

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [activeMembership, setActiveMembership] = useState<BusinessMembership | null>(null);
  const [status, setStatus] = useState<BusinessStateStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const loadMembership = async (businessId: string): Promise<BusinessMembership | null> => {
    try {
      const res = await api.request<any>(
        `/api/v1/businesses/${businessId}/members/me`
      );
      if (res.success && res.data) {
        const mem = res.data.membership || res.data;
        setActiveMembership(mem);
        return mem;
      }
    } catch {
      // ignore
    }
    setActiveMembership(null);
    return null;
  };

  const loadBusinesses = useCallback(async () => {
    if (!isAuthenticated) {
      setBusinesses([]);
      setActiveBusiness(null);
      setActiveMembership(null);
      setStatus('idle');
      setError(null);
      return;
    }

    setStatus('loading');
    setError(null);

    try {
      const res = await api.request<any>('/api/v1/businesses');
      if (res.success && res.data) {
        const rawList = res.data.businesses || res.data.items || (Array.isArray(res.data) ? res.data : []);
        const list: Business[] = Array.isArray(rawList) ? rawList : [];
        setBusinesses(list);

        if (list.length > 0) {
          // Restore saved selection if authorized, otherwise default to first accessible business
          let savedId: string | null = null;
          try {
            savedId = localStorage.getItem(ACTIVE_BIZ_STORAGE_KEY);
          } catch {
            // ignore
          }

          const currentApiId = api.getActiveBusinessId();
          const targetId = savedId || currentApiId;
          const match = targetId ? list.find((b) => b.id === targetId) : null;
          const selected = match || list[0];

          setActiveBusiness(selected);
          api.setActiveBusinessId(selected.id);
          try {
            localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, selected.id);
          } catch {
            // ignore
          }

          await loadMembership(selected.id);
          setStatus('ready');
        } else {
          setActiveBusiness(null);
          setActiveMembership(null);
          api.setActiveBusinessId(null);
          try {
            localStorage.removeItem(ACTIVE_BIZ_STORAGE_KEY);
          } catch {
            // ignore
          }
          setStatus('empty');
        }
      } else {
        const errMsg = res.error?.message || 'Failed to load business list';
        setError(errMsg);
        setStatus('error');
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Network error while loading businesses';
      setError(errMsg);
      setStatus('error');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  const switchBusiness = async (business: Business) => {
    setActiveBusiness(business);
    api.setActiveBusinessId(business.id);
    try {
      localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, business.id);
    } catch {
      // ignore
    }
    await loadMembership(business.id);
  };

  const createBusiness = async (payload: {
    name: string;
    businessType: string;
    category?: string;
    phone?: string;
    address?: string;
    currency?: string;
    timezone?: string;
    preferredLanguage?: string;
  }) => {
    const res = await api.request<{ business: Business; membership: BusinessMembership }>(
      '/api/v1/businesses',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );

    if (res.success && res.data?.business) {
      const newBiz = res.data.business;
      const mem = res.data.membership;

      // Update state immediately from verified server data
      setBusinesses((prev) => {
        const exists = prev.some((b) => b.id === newBiz.id);
        return exists ? prev : [newBiz, ...prev];
      });
      setActiveBusiness(newBiz);
      setActiveMembership(mem || null);
      api.setActiveBusinessId(newBiz.id);
      try {
        localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, newBiz.id);
      } catch {
        // ignore
      }
      setStatus('ready');

      // Refresh list in background to sync any server-derived properties
      await loadBusinesses();

      return { success: true, business: newBiz };
    }

    return {
      success: false,
      error: res.error?.message || 'Failed to create business',
    };
  };

  return (
    <BusinessContext.Provider
      value={{
        businesses,
        activeBusiness,
        activeMembership,
        isLoading: status === 'loading' || status === 'idle',
        status,
        error,
        loadBusinesses,
        switchBusiness,
        createBusiness,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusiness = () => {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error('useBusiness must be used within a BusinessProvider');
  }
  return context;
};
