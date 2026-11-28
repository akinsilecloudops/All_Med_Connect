'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { AuthService } from '../../lib/services';
import type { UserRole } from '../../lib/services/api';
import { ClinicalBrandMark } from '../components/PublicNavbar';

const AREAS: { role: UserRole; path: string; label: string }[] = [
  { role: 'Patient', path: '/dashboard/patient', label: 'Patient' },
  { role: 'Doctor', path: '/dashboard/doctor', label: 'Doctor' },
  { role: 'Registrar', path: '/dashboard/hospital', label: 'Hospital' },
  { role: 'Pharmacist', path: '/dashboard/pharmacy', label: 'Pharmacy' },
  { role: 'Admin', path: '/dashboard/admin', label: 'Platform admin' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const current = AREAS.find((a) => pathname.startsWith(a.path));

  const switchArea = async (path: string) => {
    const target = AREAS.find((a) => a.path === path);
    if (!target) return;
    await AuthService.switchUser(target.role);
    router.push(target.path);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <header className="sticky top-0 z-30 border-b border-[#E3E8EF] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <ClinicalBrandMark className="h-8 w-8" /> NIHMS
          </Link>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-[#5B6B7F]">
              <span className="hidden sm:inline">Viewing as</span>
              <select
                value={current?.path || ''}
                onChange={(e) => switchArea(e.target.value)}
                className="rounded-lg border border-[#D5DCE5] bg-white px-3 py-1.5 text-sm font-medium text-[#0F1B2D] focus:border-[#0E7C8F] focus:outline-none"
              >
                {AREAS.map((a) => (
                  <option key={a.path} value={a.path}>{a.label}</option>
                ))}
              </select>
            </label>
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-[#5B6B7F] hover:bg-[#F1F4F7]"
            >
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">{children}</main>
    </div>
  );
}
