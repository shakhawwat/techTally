import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WelcomePage } from '../pages/WelcomePage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { LanguageProvider } from '../context/LanguageContext';
import { AuthProvider } from '../context/AuthContext';
import { BusinessProvider } from '../context/BusinessContext';

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <LanguageProvider>
      <AuthProvider>
        <BusinessProvider>{ui}</BusinessProvider>
      </AuthProvider>
    </LanguageProvider>
  );
};

describe('React Web Authentication & Onboarding Components', () => {
  it('renders WelcomePage with branding, Bengali text, and actions', () => {
    const onLogin = vi.fn();
    const onRegister = vi.fn();

    renderWithProviders(
      <WelcomePage onNavigateLogin={onLogin} onNavigateRegister={onRegister} />
    );

    expect(screen.getAllByText('techyTally').length).toBeGreaterThan(0);
    expect(screen.getByText('আপনার ব্যবসার হিসাব সহজে রাখুন')).toBeInTheDocument();
    expect(screen.getByText('নতুন একাউন্ট খুলুন')).toBeInTheDocument();
    expect(screen.getByText('লগইন করুন')).toBeInTheDocument();

    fireEvent.click(screen.getByText('লগইন করুন'));
    expect(onLogin).toHaveBeenCalled();
  });

  it('renders LoginPage and displays validation errors when submitted empty', () => {
    const onRegister = vi.fn();
    const onHome = vi.fn();

    renderWithProviders(
      <LoginPage onNavigateRegister={onRegister} onNavigateHome={onHome} />
    );

    expect(screen.getByText('স্বাগতম! লগইন করুন')).toBeInTheDocument();

    // Submit form without email
    const submitBtn = screen.getByRole('button', { name: 'লগইন করুন' });
    fireEvent.click(submitBtn);

    expect(screen.getByText('ইমেইল অ্যাড্রেস প্রদান করুন')).toBeInTheDocument();
  });

  it('renders RegisterPage and checks required fields', () => {
    const onLogin = vi.fn();
    const onHome = vi.fn();

    renderWithProviders(
      <RegisterPage onNavigateLogin={onLogin} onNavigateHome={onHome} />
    );

    expect(screen.getByText('techyTally একাউন্ট খুলুন')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'নতুন একাউন্ট তৈরি করুন' });
    fireEvent.click(submitBtn);

    expect(screen.getByText('পূর্ণ নাম প্রদান করুন')).toBeInTheDocument();
  });

  it('navigates through OnboardingPage stages properly', () => {
    const onComplete = vi.fn();

    renderWithProviders(<OnboardingPage onComplete={onComplete} />);

    // Stage 1
    expect(screen.getByText('ব্যবসা সেটআপ শুরু করুন')).toBeInTheDocument();
    const startBtn = screen.getByRole('button', { name: 'সেটআপ শুরু করুন' });
    fireEvent.click(startBtn);

    // Stage 2
    expect(screen.getByText('ব্যবসার নাম কী?')).toBeInTheDocument();
    const nextBtn = screen.getByRole('button', { name: 'পরবর্তী ধাপ' });

    // Trying next without name triggers validation
    fireEvent.click(nextBtn);
    expect(screen.getByText('ব্যবসার নাম আবশ্যক')).toBeInTheDocument();

    // Enter name
    const input = screen.getByPlaceholderText('যেমন: ঢাকা টেক ট্রেডার্স');
    fireEvent.change(input, { target: { value: 'টেস্ট ট্রেডার্স' } });
    fireEvent.click(nextBtn);

    // Stage 3
    expect(screen.getByText('ব্যবসার ধরণ ও ক্যাটাগরি')).toBeInTheDocument();
  });
});
