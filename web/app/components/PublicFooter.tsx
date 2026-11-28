import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import { ClinicalBrandMark } from './PublicNavbar';

const COLS = [
  {
    title: 'Product',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/solutions', label: 'Solutions' },
      { href: '/pricing', label: 'Plans' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About NIHMS' },
      { href: '/about#governance', label: 'Privacy & governance' },
      { href: '/contact', label: 'Partner with us' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Workspaces',
    links: [
      { href: '/solutions#patients', label: 'For patients' },
      { href: '/solutions#doctors', label: 'For doctors' },
      { href: '/solutions#hospitals', label: 'For hospitals' },
      { href: '/solutions#pharmacies', label: 'For pharmacies' },
    ],
  },
];

export default function PublicFooter() {
  return (
    <footer className="bg-[#0B1E33] text-[#B7C6D6]">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-5">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 text-white">
              <ClinicalBrandMark />
              <span className="text-base font-semibold">NIHMS Nigeria</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              One connected health record for patients, hospitals, doctors and pharmacies across Nigeria.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-[#5EEAD4]" /> onboarding@nihms.ng</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#5EEAD4]" /> +234 800 000 0000</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#5EEAD4]" /> Lagos · Abuja · Ibadan · Port Harcourt</li>
            </ul>
          </div>

          {COLS.map((c) => (
            <div key={c.title}>
              <h3 className="text-sm font-semibold text-white">{c.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.links.map((l) => (
                  <li key={l.label}><Link href={l.href} className="hover:text-white">{l.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row">
          <span>© {new Date().getFullYear()} National Integrated Healthcare Management System. All rights reserved.</span>
          <span>Protected health information · Built to meet the Nigeria Data Protection Act</span>
        </div>
      </div>
    </footer>
  );
}
