import React, { useState } from 'react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { BusinessProvider, useBusiness } from '../context/BusinessContext';
import { LanguageProvider } from '../context/LanguageContext';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { WelcomePage } from '../pages/WelcomePage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { DashboardPage } from '../pages/DashboardPage';

type ViewState = 'welcome' | 'login' | 'register' | 'onboarding' | 'dashboard';

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { businesses, status: bizStatus, error: bizError, loadBusinesses } = useBusiness();
  const [currentView, setCurrentView] = useState<ViewState>('welcome');

  // 1. Loading Phase: Waiting for Auth or Business Context to resolve
  if (authLoading || (isAuthenticated && (bizStatus === 'loading' || bizStatus === 'idle'))) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            backgroundColor: '#16C2FF',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '28px',
            marginBottom: '20px',
            boxShadow: '0 8px 20px rgba(22, 194, 255, 0.3)',
          }}
        >
          tT
        </div>
        <div style={{ color: '#64748B', fontWeight: 600, fontSize: '0.95rem' }}>
          techyTally লোড হচ্ছে...
        </div>
      </div>
    );
  }

  // 2. Authenticated Error Phase: API failure while fetching businesses (do not falsely route to onboarding)
  if (isAuthenticated && bizStatus === 'error') {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '440px',
            width: '100%',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>⚠️</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>
            ব্যবসার তথ্য লোড করা যায়নি
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '24px' }}>
            {bizError || 'নেটওয়ার্ক বা সার্ভার সমস্যার কারণে আপনার ব্যবসার তালিকা লোড করা যায়নি।'}
          </p>
          <button
            type="button"
            onClick={() => loadBusinesses()}
            style={{
              width: '100%',
              padding: '12px 20px',
              backgroundColor: '#16C2FF',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            পুনরায় চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  // 3. Authenticated Routing
  if (isAuthenticated) {
    // If the confirmed business list is genuinely empty (first-time user) OR user explicitly requested onboarding
    if (bizStatus === 'empty' || currentView === 'onboarding') {
      return (
        <OnboardingPage
          onComplete={() => setCurrentView('dashboard')}
          onCancel={businesses.length > 0 ? () => setCurrentView('dashboard') : undefined}
        />
      );
    }

    // Default authenticated view for users with accessible business(es)
    return <DashboardPage onOpenOnboarding={() => setCurrentView('onboarding')} />;
  }

  // 4. Unauthenticated routing
  if (currentView === 'login') {
    return (
      <LoginPage
        onNavigateRegister={() => setCurrentView('register')}
        onNavigateHome={() => setCurrentView('welcome')}
      />
    );
  }

  if (currentView === 'register') {
    return (
      <RegisterPage
        onNavigateLogin={() => setCurrentView('login')}
        onNavigateHome={() => setCurrentView('welcome')}
      />
    );
  }

  return (
    <WelcomePage
      onNavigateLogin={() => setCurrentView('login')}
      onNavigateRegister={() => setCurrentView('register')}
    />
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <BusinessProvider>
            <AppContent />
          </BusinessProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};
