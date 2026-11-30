import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../core/api';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  preferredLanguage?: 'bn' | 'en';
  status: string;
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, pass: string, phone?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = async () => {
    const res = await api.request<{ user: User }>('/api/v1/me');
    if (res.success && res.data?.user) {
      setUser(res.data.user);
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const refreshed = await api.refreshToken();
        if (refreshed) {
          await refreshProfile();
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    bootstrap();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.request<{ user: User; accessToken: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass }),
    });

    if (res.success && res.data) {
      api.setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      return { success: true };
    }

    return {
      success: false,
      error: res.error?.message || 'Login failed',
    };
  };

  const register = async (name: string, email: string, pass: string, phone?: string) => {
    const res = await api.request<{ user: User; accessToken: string }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: name,
        email,
        password: pass,
        phone: phone || undefined,
        preferredLanguage: 'bn',
      }),
    });

    if (res.success && res.data) {
      api.setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      return { success: true };
    }

    return {
      success: false,
      error: res.error?.message || 'Registration failed',
    };
  };

  const logout = async () => {
    try {
      await api.request('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      api.setAccessToken(null);
      api.setActiveBusinessId(null);
      try {
        localStorage.removeItem('techytally_active_business_id');
      } catch {
        // ignore
      }
      setUser(null);
    }
  };

  const logoutAll = async () => {
    try {
      await api.request('/api/v1/auth/logout-all', { method: 'POST' });
    } finally {
      api.setAccessToken(null);
      api.setActiveBusinessId(null);
      try {
        localStorage.removeItem('techytally_active_business_id');
      } catch {
        // ignore
      }
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        logoutAll,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
