import type { Metadata } from 'next';
import './globals.css';
import { BrandingProvider } from '../lib/context/BrandingContext';

export const metadata: Metadata = {
  title: {
    default: 'National Integrated Healthcare Management System (NIHMS) — MVP v1.0',
    template: '%s | NIHMS Nigeria',
  },
  description:
    'National Integrated Healthcare Management System (NIHMS) connects patients, hospitals, doctors, pharmacies, and licensed financial partners across Nigeria with longitudinal EMR, 1:N biometric emergency identification, hospital resource matching, digital prescriptions, and emergency healthcare reserves.',
  keywords: [
    'National Integrated Healthcare Management System',
    'NIHMS Nigeria',
    'Longitudinal EMR Nigeria',
    'Biometric Emergency Patient Identification',
    'Hospital Discovery & Clinical Resource Matching',
    'Digital Prescriptions Nigeria',
    'Emergency Healthcare Reserve',
  ],
  openGraph: {
    siteName: 'National Integrated Healthcare Management System (NIHMS)',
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
