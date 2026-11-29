'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface BrandingConfig {
  appName: string;
  logoUrl: string; // Base64 data-URI or standard image URL
  faviconUrl: string; // Base64 data-URI or standard image URL for favicon
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  cardColor: string;
  fontFamily: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  pageContent: string;
  paymentGateway: string; // 'stripe' | 'paystack' | 'paypal' | 'flutterwave'
  gatewayPublicKey: string;
  gatewaySecretKey: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankRoutingCode: string;
  allowBankTransfer: boolean;
}

export const defaultBranding: BrandingConfig = {
  appName: 'ALL-Med Connect',
  logoUrl: '', // empty means use DefaultLogo SVG
  faviconUrl: '', // empty means default favicon
  primaryColor: '#0E7C8F', // Care Teal
  secondaryColor: '#0A5563', // Deep Teal
  accentColor: '#10B981', // Emerald-500
  backgroundColor: '#070a13', // Very dark slate
  cardColor: '#0c0f1e', // Dark slate
  fontFamily: 'Outfit',
  welcomeTitle: 'ALL-Med Connect',
  welcomeSubtitle: 'Connected care, verified providers, and medicine traceability',
  pageContent: 'Connect patients, hospitals, doctors, pharmacies, and licensed financial partners across Nigeria through a unified digital healthcare infrastructure.',
  paymentGateway: 'paystack',
  gatewayPublicKey: '',
  gatewaySecretKey: '',
  bankName: '',
  bankAccountName: '',
  bankAccountNumber: '',
  bankRoutingCode: '',
  allowBankTransfer: false,
};

interface BrandingContextType {
  branding: BrandingConfig;
  updateBranding: (newBranding: Partial<BrandingConfig>) => void;
  resetBranding: () => void;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [branding, setBranding] = useState<BrandingConfig>(defaultBranding);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('modins_branding');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          // Merge with default in case of missing keys
          setBranding({ ...defaultBranding, ...parsed, appName: parsed.appName === 'NIHMS Nigeria' ? defaultBranding.appName : parsed.appName });
        } catch (e) {
          console.error('Failed to parse branding config:', e);
        }
      }
    }
  }, []);

  // Apply CSS variables and load fonts whenever branding changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;

    // Apply colors
    root.style.setProperty('--color-primary', branding.primaryColor);
    root.style.setProperty('--color-secondary', branding.secondaryColor);
    root.style.setProperty('--color-accent', branding.accentColor);
    root.style.setProperty('--color-background', branding.backgroundColor);
    root.style.setProperty('--color-card', branding.cardColor);

    // Dynamic Google Fonts loading
    if (branding.fontFamily) {
      const fontId = 'dynamic-google-font';
      let fontLink = document.getElementById(fontId) as HTMLLinkElement;
      const formattedFontName = branding.fontFamily.replace(' ', '+');
      const href = `https://fonts.googleapis.com/css2?family=${formattedFontName}:wght@300;400;500;600;700;800&display=swap`;

      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = fontId;
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      fontLink.href = href;

      // Update tailwind typography variable
      root.style.setProperty('--font-sans', `'${branding.fontFamily}', sans-serif`);
    }

    // Dynamic Favicon updates
    const faviconId = 'dynamic-favicon';
    let faviconLink = document.getElementById(faviconId) as HTMLLinkElement;

    if (branding.faviconUrl) {
      // Temporarily rename or disable other standard icons to prevent conflict
      const existingIcons = document.querySelectorAll('link[rel*="icon"]:not(#' + faviconId + ')');
      existingIcons.forEach(el => el.setAttribute('rel', 'alternate-icon'));

      if (!faviconLink) {
        faviconLink = document.createElement('link');
        faviconLink.id = faviconId;
        faviconLink.rel = 'icon';
        document.head.appendChild(faviconLink);
      }
      faviconLink.href = branding.faviconUrl;
    } else {
      if (faviconLink) {
        faviconLink.remove();
      }
      // Restore standard icons
      const disabledIcons = document.querySelectorAll('link[rel="alternate-icon"]');
      disabledIcons.forEach(el => el.setAttribute('rel', 'icon'));
    }
  }, [branding]);

  const updateBranding = (newBranding: Partial<BrandingConfig>) => {
    setBranding(prev => {
      const updated = { ...prev, ...newBranding };
      if (typeof window !== 'undefined') {
        localStorage.setItem('modins_branding', JSON.stringify(updated));
        // Dispatch custom event to notify other windows/tabs
        window.dispatchEvent(new Event('modins_branding_changed'));
      }
      return updated;
    });
  };

  const resetBranding = () => {
    setBranding(defaultBranding);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('modins_branding');
      window.dispatchEvent(new Event('modins_branding_changed'));
    }
  };

  // Listen to cross-window changes
  useEffect(() => {
    const handleStorageChange = () => {
      const stored = localStorage.getItem('modins_branding');
      if (stored) {
        try {
          setBranding({ ...defaultBranding, ...JSON.parse(stored) });
        } catch (e) {
          console.error(e);
        }
      } else {
        setBranding(defaultBranding);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('modins_branding_changed', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('modins_branding_changed', handleStorageChange);
    };
  }, []);

  return (
    <BrandingContext.Provider value={{ branding, updateBranding, resetBranding }}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error('useBranding must be used within a BrandingProvider');
  }
  return context;
}

// Inline SVG Clinic Logo that adapts to theme variables
export function DefaultLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" rx="22" fill="url(#logo-gradient)" />
      <path d="M50 24V76M24 50H76" stroke="white" strokeWidth="12" strokeLinecap="round" />
      <circle cx="50" cy="50" r="14" fill="none" stroke="white" strokeWidth="4" strokeDasharray="4 4" />
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-primary, #6366f1)" />
          <stop offset="1" stopColor="var(--color-secondary, #a855f7)" />
        </linearGradient>
      </defs>
    </svg>
  );
}
