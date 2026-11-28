'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthService } from '../../lib/services';

const HOME: Record<string, string> = {
  Patient: '/dashboard/patient',
  Doctor: '/dashboard/doctor',
  Registrar: '/dashboard/hospital',
  Pharmacist: '/dashboard/pharmacy',
  Admin: '/dashboard/admin',
};

export default function DashboardIndex() {
  const router = useRouter();
  useEffect(() => {
    AuthService.getCurrentUser()
      .then((u: { role: string } | null) => router.replace((u && HOME[u.role]) || '/login'))
      .catch(() => router.replace('/login'));
  }, [router]);
  return <p className="py-20 text-center text-sm text-[#5B6B7F]">Opening your workspace…</p>;
}
