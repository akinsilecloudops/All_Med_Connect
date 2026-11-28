'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserRound, Stethoscope, Building2, Pill, ShieldCheck, ArrowLeft, ChevronRight } from 'lucide-react';
import { MockAuthService } from '../../lib/services';
import { NIHMSService } from '../../lib/services/nihmsService';
import type { UserRole } from '../../lib/services/api';
import { ClinicalBrandMark } from '../components/PublicNavbar';
import { Field, inputCls, btnPrimary, Notice } from '../components/ui';

const ROLES: { role: UserRole; path: string; title: string; text: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'Patient', path: '/dashboard/patient', title: 'Patient', text: 'My records, prescriptions and emergency details', icon: UserRound },
  { role: 'Doctor', path: '/dashboard/doctor', title: 'Doctor', text: 'Patient history, consultations and emergency lookup', icon: Stethoscope },
  { role: 'Registrar', path: '/dashboard/hospital', title: 'Hospital', text: 'Beds, equipment and team availability', icon: Building2 },
  { role: 'Pharmacist', path: '/dashboard/pharmacy', title: 'Pharmacy', text: 'Look up and dispense prescriptions', icon: Pill },
  { role: 'Admin', path: '/dashboard/admin', title: 'Platform admin', text: 'Verify institutions and review access logs', icon: ShieldCheck },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'choose' | 'register'>('choose');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [f, setF] = useState({
    fullName: '', email: '', phone: '', dob: '1990-01-01', gender: 'Male', address: '',
    bloodGroup: 'O+', contactName: '', contactPhone: '', contactRel: 'Spouse', biometric: true,
  });
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  const enter = async (role: UserRole, path: string) => {
    localStorage.setItem('modinsclinic_datasource', 'mock');
    await MockAuthService.switchUser(role);
    router.push(path);
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const p = NIHMSService.registerPatient({
        fullName: f.fullName, dob: f.dob, gender: f.gender as 'Male' | 'Female' | 'Other',
        phone: f.phone, email: f.email, address: f.address, city: 'Lagos', state: 'Lagos',
        bloodGroup: f.bloodGroup as 'O+', genotype: 'AA', allergiesText: '',
        emergencyContactName: f.contactName, emergencyContactPhone: f.contactPhone,
        emergencyContactRelationship: f.contactRel,
        emergencyContactCategory: 'Next of Kin', hasLegalConsentAuthority: false,
        enrollBiometricNow: f.biometric,
      });
      localStorage.setItem('nihms_active_patient_id', p.id);
      await enter('Patient', '/dashboard/patient');
    } catch (err: any) {
      setError(err.message || 'Could not register');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-semibold">
          <ClinicalBrandMark /> NIHMS
        </Link>
        <Link href="/" className="flex items-center gap-1 text-sm text-[#5B6B7F] hover:text-[#0F1B2D]">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16 pt-6">
        {mode === 'choose' ? (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Welcome</h1>
            <p className="mt-2 text-[#5B6B7F]">Choose how you’d like to continue.</p>

            <div className="mt-8 space-y-3">
              {ROLES.map(({ role, path, title, text, icon: Icon }) => (
                <button
                  key={role}
                  onClick={() => enter(role, path)}
                  className="flex w-full items-center gap-4 rounded-2xl border border-[#E3E8EF] bg-white p-4 text-left transition hover:border-[#0E7C8F] cursor-pointer"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-sm text-[#5B6B7F]">{text}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-[#9AA7B5]" />
                </button>
              ))}
            </div>

            <p className="mt-8 text-center text-sm text-[#5B6B7F]">
              New patient?{' '}
              <button onClick={() => setMode('register')} className="font-semibold text-[#0E7C8F] hover:underline cursor-pointer">
                Create your health ID
              </button>
            </p>
            <p className="mt-6 text-center text-xs text-[#9AA7B5]">Demo environment with sample data.</p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Create your health ID</h1>
            <p className="mt-2 text-[#5B6B7F]">It takes about a minute. You’ll get a unique patient number.</p>

            <form onSubmit={register} className="mt-8 space-y-5 rounded-2xl border border-[#E3E8EF] bg-white p-6">
              {error && <Notice tone="bad">{error}</Notice>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input className={inputCls} required value={f.fullName} onChange={(e) => set('fullName', e.target.value)} /></Field>
                <Field label="Email"><input type="email" className={inputCls} required value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
                <Field label="Phone"><input type="tel" className={inputCls} required value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
                <Field label="Date of birth"><input type="date" className={inputCls} required value={f.dob} onChange={(e) => set('dob', e.target.value)} /></Field>
                <Field label="Gender">
                  <select className={inputCls} value={f.gender} onChange={(e) => set('gender', e.target.value)}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </Field>
                <Field label="Blood group">
                  <select className={inputCls} value={f.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => <option key={b}>{b}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Home address"><input className={inputCls} required value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>

              <div className="space-y-3 border-t border-[#EEF2F6] pt-5">
                <h2 className="text-sm font-semibold">Who should we call in an emergency?</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Name"><input className={inputCls} required value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
                  <Field label="Phone"><input type="tel" className={inputCls} required value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field>
                  <Field label="Relationship"><input className={inputCls} required value={f.contactRel} onChange={(e) => set('contactRel', e.target.value)} /></Field>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-[#F6F8FA] p-4 text-sm">
                <input type="checkbox" className="mt-1" checked={f.biometric} onChange={(e) => set('biometric', e.target.checked)} />
                <span>
                  <span className="block font-medium">Enable fingerprint emergency ID</span>
                  <span className="text-[#5B6B7F]">Only a protected template is stored, never your fingerprint image.</span>
                </span>
              </label>

              <div className="flex items-center justify-between">
                <button type="button" onClick={() => setMode('choose')} className="text-sm text-[#5B6B7F] hover:text-[#0F1B2D] cursor-pointer">Back</button>
                <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Creating…' : 'Create health ID'}</button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
