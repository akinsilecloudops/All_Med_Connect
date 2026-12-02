'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/pricing', label: 'Plans' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/emergency', label: 'Emergency hospitals' },
];

export function ClinicalBrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#0E7C8F" />
      <path d="M20 11v18M11 20h18" stroke="white" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

export default function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3E8EF] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <ClinicalBrandMark />
          <span className="leading-tight">
            <span className="block text-base font-semibold text-[#0F1B2D]">ALL-Med Connect</span>
            <span className="block text-[11px] text-[#5B6B7F]">Connected healthcare network</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active ? 'bg-[#E3F2F5] text-[#0A6474]' : 'text-[#3A4859] hover:bg-[#F1F4F7]'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-[#0F1B2D] hover:bg-[#F1F4F7]">
            Sign in
          </Link>
          <Link href="/login" className="rounded-lg bg-[#0E7C8F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A6474]">
            Get started
          </Link>
        </div>

        <button
          className="rounded-lg p-2 text-[#0F1B2D] hover:bg-[#F1F4F7] lg:hidden cursor-pointer"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#E3E8EF] bg-white px-5 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  pathname === l.href ? 'bg-[#E3F2F5] text-[#0A6474]' : 'text-[#3A4859] hover:bg-[#F1F4F7]'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/login" onClick={() => setOpen(false)} className="rounded-lg border border-[#D5DCE5] px-4 py-2.5 text-center text-sm font-semibold">
              Sign in
            </Link>
            <Link href="/login" onClick={() => setOpen(false)} className="rounded-lg bg-[#0E7C8F] px-4 py-2.5 text-center text-sm font-semibold text-white">
              Get started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
