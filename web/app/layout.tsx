import type { Metadata } from 'next';
import './globals.css';
import { BrandingProvider } from '../lib/context/BrandingContext';

export const metadata: Metadata = {
  title: {
    default: 'ALL-Med Connect | Connected Healthcare',
    template: '%s | ALL-Med Connect',
  },
  description:
    'ALL-Med Connect connects patients, hospitals, doctors, and pharmacies across Nigeria with shared medical records, emergency hospital discovery, digital prescriptions, and traceable medicine dispensing.',
  keywords: [
    'ALL-Med Connect',
    'Healthcare Nigeria',
    'Longitudinal EMR Nigeria',
    'Biometric Emergency Patient Identification',
    'Hospital Discovery & Clinical Resource Matching',
    'Digital Prescriptions Nigeria',
    'Emergency Healthcare Reserve',
  ],
  openGraph: {
    siteName: 'ALL-Med Connect',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <BrandingProvider>{children}</BrandingProvider>
      </body>
    </html>
  );
}
