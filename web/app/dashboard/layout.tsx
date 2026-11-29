'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, UserRound, Stethoscope, Building2, Pill, ShieldCheck } from 'lucide-react';
import { AuthService } from '../../lib/services';
import { NIHMSService } from '../../lib/services/nihmsService';
import type { UserRole } from '../../lib/services/api';
import { ClinicalBrandMark } from '../components/PublicNavbar';

const AREAS: {
  role: UserRole;
  path: string;
  label: string;
  defaultEmail: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { role: 'Patient', path: '/dashboard/patient', label: 'Patient', defaultEmail: 'chinedu.okafor@example.ng', icon: UserRound },
  { role: 'Doctor', path: '/dashboard/doctor', label: 'Doctor', defaultEmail: 'a.okonkwo@lagoonspecialist.ng', icon: Stethoscope },
  { role: 'Registrar', path: '/dashboard/hospital', label: 'Hospital', defaultEmail: 'clinicaldesk@lagoonspecialist.ng', icon: Building2 },
  { role: 'Pharmacist', path: '/dashboard/pharmacy', label: 'Pharmacy', defaultEmail: 'dispensary@medplus.ng', icon: Pill },
  { role: 'Admin', path: '/dashboard/admin', label: 'Admin', defaultEmail: 'governance@nihms.ng', icon: ShieldCheck },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const current = AREAS.find((a) => pathname.startsWith(a.path));
  const [session, setSession] = useState<ReturnType<typeof NIHMSService.getActiveSession>>(null);

  useEffect(() => {
    const sync = () => setSession(NIHMSService.getActiveSession());
    sync();
    window.addEventListener('nihms_data_updated', sync);
    return () => window.removeEventListener('nihms_data_updated', sync);
  }, [pathname]);

  const switchArea = async (path: string) => {
    const target = AREAS.find((a) => a.path === path);
    if (!target) return;
    try {
      NIHMSService.authenticateCredentials(target.defaultEmail, 'Care@2026', false);
    } catch {}
    await AuthService.switchUser(target.role);
    router.push(target.path);
  };

  const handleSignOut = async () => {
    NIHMSService.clearSession();
    try {
      await AuthService.signOut();
    } catch {}
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <header className="sticky top-0 z-30 border-b border-[#E3E8EF] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <ClinicalBrandMark className="h-8 w-8" />
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-[#0F1B2D]">ALL-Med Connect</span>
                <span className="block text-[11px] text-[#5B6B7F]">Integrated Care Network</span>
              </span>
            </Link>

            {/* Primary Workspace Navigation Links */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Workspaces">
              {AREAS.map(({ path, label, icon: Icon }) => {
                const active = current?.path === path;
                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => switchArea(path)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#E3F2F5] text-[#0A6474]'
                        : 'text-[#3A4859] hover:bg-[#F1F4F7]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile workspace switcher */}
            <select
              value={current?.path || ''}
              onChange={(e) => switchArea(e.target.value)}
              aria-label="Switch workspace"
              className="rounded-lg border border-[#D5DCE5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F1B2D] md:hidden"
            >
              {AREAS.map((a) => (
                <option key={a.path} value={a.path}>
                  {a.label}
                </option>
              ))}
            </select>

            {session && (
              <div className="hidden text-right text-xs sm:block">
                <div className="font-semibold text-[#0F1B2D]">{session.name}</div>
                <div className="text-[#5B6B7F]">{session.email}</div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 rounded-lg border border-[#D5DCE5] bg-white px-3 py-1.5 text-xs font-semibold text-[#3A4859] hover:bg-[#F1F4F7] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">{children}</main>
    </div>
  );
}
