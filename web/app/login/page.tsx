'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  UserRound,
  Stethoscope,
  Building2,
  Pill,
  ShieldCheck,
  ArrowLeft,
  ChevronRight,
  Lock,
  Mail,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { MockAuthService, SupabaseAuthService } from '../../lib/services';
import { NIHMSService, DesignatedContact } from '../../lib/services/nihmsService';
import { supabase } from '../../lib/services/supabaseService';
import type { UserRole } from '../../lib/services/api';
import { ClinicalBrandMark } from '../components/PublicNavbar';
import { Field, inputCls, btnPrimary, btnGhost, Notice, Tabs, Badge } from '../components/ui';

type AuthTab = 'signin' | 'register' | 'demo';

const ROLES: {
  role: UserRole;
  nihmsRole: 'Patient' | 'Doctor' | 'HospitalAdmin' | 'Pharmacist' | 'PlatformAdmin';
  path: string;
  title: string;
  samplePerson: string;
  sampleEmail: string;
  text: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: 'Patient',
    nihmsRole: 'Patient',
    path: '/dashboard/patient',
    title: 'Patient Workspace',
    samplePerson: 'Chinedu Okafor (NIHMS-NG-2026-00142)',
    sampleEmail: 'chinedu.okafor@example.ng',
    text: 'Longitudinal medical records, hospital discovery, prescriptions, emergency fund & contacts',
    icon: UserRound,
  },
  {
    role: 'Doctor',
    nihmsRole: 'Doctor',
    path: '/dashboard/doctor',
    title: 'Doctor & Emergency Room Workspace',
    samplePerson: 'Dr. Adaeze Okonkwo (Lagoon Specialist, Lagos)',
    sampleEmail: 'a.okonkwo@lagoonspecialist.ng',
    text: 'Cross-hospital patient history, consultations, digital prescriptions & 1:N fingerprint ID',
    icon: Stethoscope,
  },
  {
    role: 'Registrar',
    nihmsRole: 'HospitalAdmin',
    path: '/dashboard/hospital',
    title: 'Hospital Administration Workspace',
    samplePerson: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    sampleEmail: 'clinicaldesk@lagoonspecialist.ng',
    text: 'Live ICU/Emergency/General bed availability, medical equipment status & visit requests',
    icon: Building2,
  },
  {
    role: 'Pharmacist',
    nihmsRole: 'Pharmacist',
    path: '/dashboard/pharmacy',
    title: 'Pharmacy & Dispensary Workspace',
    samplePerson: 'Pharm. Toluwalase Adekunle (MedPlus VI)',
    sampleEmail: 'dispensary@medplus.ng',
    text: 'Retrieve active digital prescriptions, verify doctor licences & record dispensed medicines',
    icon: Pill,
  },
  {
    role: 'Admin',
    nihmsRole: 'PlatformAdmin',
    path: '/dashboard/admin',
    title: 'Platform Governance Workspace',
    samplePerson: 'ALL-Med Connect Platform Governance Officer',
    sampleEmail: 'governance@nihms.ng',
    text: 'Verify hospitals, doctors and pharmacies, and review emergency fingerprint access logs',
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>('signin');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // Real Sign-In State
  const [email, setEmail] = useState('chinedu.okafor@example.ng');
  const [password, setPassword] = useState('Care@2026');
  const [requireMfa, setRequireMfa] = useState(false);
  const [mfaStep, setMfaStep] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [generatedMfaCode, setGeneratedMfaCode] = useState('');
  const [demoAccounts, setDemoAccounts] = useState<ReturnType<typeof NIHMSService.getDemoAccounts>>([]);

  // Patient Registration State
  const [f, setF] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '+234 803 ',
    dob: '1993-04-18',
    gender: 'Female',
    city: 'Lagos',
    state: 'Lagos',
    address: '',
    bloodGroup: 'O+',
    genotype: 'AA',
    allergies: '',
    contactName: '',
    contactPhone: '+234 803 ',
    contactRel: 'Spouse',
    contactCategory: 'Legally Authorized Representative' as DesignatedContact['category'],
    hasLegalConsent: true,
    biometric: true,
  });
  const set = (k: string, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    setDemoAccounts(NIHMSService.getDemoAccounts());
  }, []);

  // Real Email + Password Authentication (Supports NIHMS accounts + Live Supabase Auth)
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');

    try {
      // 1. Check NIHMS local/seeded accounts first
      const accounts = NIHMSService.getDemoAccounts();
      const matchedLocal = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());

      if (matchedLocal) {
        const res = NIHMSService.authenticateCredentials(email, password, requireMfa);
        if (res.mfaCode) {
          setGeneratedMfaCode(res.mfaCode);
          setMfaCode(res.mfaCode);
          setMfaStep(true);
          setBusy(false);
          return;
        }
        localStorage.setItem('modinsclinic_datasource', 'mock');
        await MockAuthService.switchUser(res.account.appRole);
        router.push(res.account.path);
        return;
      }

      // 2. Fallback to Live Supabase Auth if configured
      if (supabase) {
        const res = await SupabaseAuthService.signIn(email, password);
        if (res.mfaRequired) {
          const code = localStorage.getItem(`shms_mfa_code_${email.toLowerCase()}`) || '';
          setGeneratedMfaCode(code);
          setMfaStep(true);
          setBusy(false);
          return;
        }
        localStorage.setItem('modinsclinic_datasource', 'live');
        router.push('/dashboard');
        return;
      }

      throw new Error('No account found with that email. Select a quick-fill account below or register a new patient ID.');
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
      setBusy(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const account = NIHMSService.verifyMfaAndActivate(email, mfaCode);
      localStorage.setItem('modinsclinic_datasource', 'mock');
      await MockAuthService.switchUser(account.appRole);
      router.push(account.path);
    } catch (err: any) {
      setError(err.message || 'Invalid verification code');
      setBusy(false);
    }
  };

  const handleQuickFillAndSignIn = async (sampleEmail: string) => {
    setEmail(sampleEmail);
    setPassword('Care@2026');
    setError('');
    try {
      const res = NIHMSService.authenticateCredentials(sampleEmail, 'Care@2026', false);
      localStorage.setItem('modinsclinic_datasource', 'mock');
      await MockAuthService.switchUser(res.account.appRole);
      router.push(res.account.path);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (f.password.length < 6) {
        throw new Error('Please choose a password with at least 6 characters.');
      }
      const p = NIHMSService.registerPatient({
        fullName: f.fullName.trim(),
        dob: f.dob,
        gender: f.gender as 'Male' | 'Female' | 'Other',
        phone: f.phone.trim(),
        email: f.email.trim(),
        address: f.address.trim(),
        city: f.city.trim(),
        state: f.state.trim(),
        bloodGroup: f.bloodGroup as any,
        genotype: f.genotype as any,
        allergiesText: f.allergies.trim(),
        emergencyContactName: f.contactName.trim(),
        emergencyContactPhone: f.contactPhone.trim(),
        emergencyContactRelationship: f.contactRel.trim(),
        emergencyContactCategory: f.contactCategory,
        hasLegalConsentAuthority: f.hasLegalConsent,
        enrollBiometricNow: f.biometric,
      });

      NIHMSService.setAccountPassword(p.email, f.password);
      NIHMSService.activateSession({
        email: p.email,
        role: 'Patient',
        appRole: 'Patient',
        path: '/dashboard/patient',
        name: p.fullName,
        subtitle: `${p.patientNumber} · ${p.city}, ${p.state}`,
        entityId: p.id,
      });

      // If Supabase is configured, also register in Supabase in the background
      if (supabase) {
        SupabaseAuthService.signUp(p.email, f.password, {
          fullName: p.fullName,
          phone: p.phone,
          dob: p.dob,
          gender: p.gender,
          bloodGroup: p.bloodGroup,
          genotype: p.genotype,
          address: p.address,
          lga: p.city,
          emergencyContact: f.contactName,
          emergencyPhone: f.contactPhone,
          emergencyRelationship: f.contactRel,
        }).catch(() => {});
      }

      localStorage.setItem('modinsclinic_datasource', 'mock');
      await MockAuthService.switchUser('Patient');
      router.push('/dashboard/patient');
    } catch (err: any) {
      setError(err.message || 'Could not register');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <header className="border-b border-[#E3E8EF] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <ClinicalBrandMark />
            <span>ALL-Med Connect</span>
          </Link>
          <Link href="/" className="flex items-center gap-1.5 text-sm font-medium text-[#5B6B7F] hover:text-[#0F1B2D]">
            <ArrowLeft className="h-4 w-4" /> Back to website
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight">Sign in or create your health ID</h1>
          <p className="mt-1 text-sm text-[#5B6B7F]">
            Sign in with your email and password, create a new patient health ID, or launch any role workspace directly.
          </p>
        </div>

        <Tabs<AuthTab>
          value={tab}
          onChange={(t) => {
            setTab(t);
            setError('');
            setInfo('');
            setMfaStep(false);
          }}
          tabs={[
            { id: 'signin', label: 'Sign in with credentials' },
            { id: 'register', label: 'Create patient health ID' },
            { id: 'demo', label: 'Instant role switcher' },
          ]}
        />

        {/* ── TAB 1: REAL CREDENTIAL SIGN IN + MFA ── */}
        {tab === 'signin' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E3E8EF] bg-white p-6 lg:col-span-6">
              {!mfaStep ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Account sign in</h2>
                    <Badge tone="info">Encrypted session</Badge>
                  </div>

                  {error && <Notice tone="bad">{error}</Notice>}
                  {info && <Notice tone="good">{info}</Notice>}

                  <Field label="Email address">
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B5]" />
                      <input
                        type="email"
                        className={`${inputCls} pl-9`}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.ng"
                        required
                      />
                    </div>
                  </Field>

                  <Field label="Password">
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B5]" />
                      <input
                        type="password"
                        className={`${inputCls} pl-9`}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </Field>

                  <label className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FA] p-3 text-xs text-[#3A4859] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requireMfa}
                      onChange={(e) => setRequireMfa(e.target.checked)}
                    />
                    <span>Require 2-Step Verification code (MFA) on this sign-in</span>
                  </label>

                  <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-2.5`}>
                    {busy ? 'Signing in…' : 'Sign in to workspace'}
                  </button>

                  <div className="flex items-center justify-between border-t border-[#EEF2F6] pt-4 text-xs text-[#5B6B7F]">
                    <span>New patient without a health ID?</span>
                    <button
                      type="button"
                      onClick={() => setTab('register')}
                      className="font-semibold text-[#0E7C8F] hover:underline cursor-pointer"
                    >
                      Create your health ID →
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyMfa} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Two-step verification</h2>
                    <Badge tone="good">MFA active</Badge>
                  </div>
                  <p className="text-sm text-[#5B6B7F]">
                    Enter the 6-digit verification code sent to <strong>{email}</strong>.
                  </p>
                  {generatedMfaCode && (
                    <Notice tone="info">
                      Verification code for this session: <strong className="font-mono">{generatedMfaCode}</strong>
                    </Notice>
                  )}
                  {error && <Notice tone="bad">{error}</Notice>}

                  <Field label="6-digit verification code">
                    <input
                      className={`${inputCls} text-center font-mono text-base tracking-widest`}
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      required
                    />
                  </Field>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setMfaStep(false)}
                      className={`${btnGhost} flex-1`}
                    >
                      Back
                    </button>
                    <button type="submit" disabled={busy} className={`${btnPrimary} flex-1`}>
                      {busy ? 'Verifying…' : 'Verify & continue'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right: One-click Demo Account Credentials Directory */}
            <div className="rounded-2xl border border-[#E3E8EF] bg-white p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold">Pre-configured test accounts</h3>
                  <p className="text-xs text-[#5B6B7F]">
                    Click any account to fill credentials (default password: <code className="font-mono font-semibold text-[#0A6474]">Care@2026</code>) or sign in directly.
                  </p>
                </div>
              </div>

              <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
                {demoAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-[#F6F8FA] p-3 text-xs transition hover:border-[#0E7C8F] hover:bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold text-[#0F1B2D]">{acc.name}</span>
                        <Badge tone="info">{acc.role}</Badge>
                      </div>
                      <div className="truncate text-[#5B6B7F]">{acc.subtitle}</div>
                      <div className="font-mono text-[11px] text-[#0A6474]">{acc.email}</div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword('Care@2026');
                          setInfo(`Filled credentials for ${acc.name}. Click "Sign in to workspace".`);
                        }}
                        className="rounded-lg border border-[#D5DCE5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3A4859] hover:bg-[#F1F4F7] cursor-pointer"
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickFillAndSignIn(acc.email)}
                        className="rounded-lg bg-[#0E7C8F] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A6474] cursor-pointer"
                      >
                        Sign in
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: REAL PATIENT REGISTRATION ── */}
        {tab === 'register' && (
          <form onSubmit={register} className="mt-6 space-y-6 rounded-2xl border border-[#E3E8EF] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F6] pb-4">
              <div>
                <h2 className="text-lg font-semibold">Create your ALL-Med Connect patient health ID</h2>
                <p className="text-xs text-[#5B6B7F]">
                  Generates your unique <code className="font-mono">NIHMS-NG-2026-XXXXX</code> patient number and signs you in immediately.
                </p>
              </div>
              <Badge tone="good">Free citizen account</Badge>
            </div>

            {error && <Notice tone="bad">{error}</Notice>}

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Full name *">
                <input className={inputCls} required value={f.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="e.g. Adebayo Ogunlesi" />
              </Field>
              <Field label="Email address *">
                <input type="email" className={inputCls} required value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="adebayo@example.ng" />
              </Field>
              <Field label="Create password *">
                <input type="password" className={inputCls} required value={f.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 6 characters" />
              </Field>
              <Field label="Phone number *">
                <input type="tel" className={inputCls} required value={f.phone} onChange={(e) => set('phone', e.target.value)} />
              </Field>
              <Field label="Date of birth *">
                <input type="date" className={inputCls} required value={f.dob} onChange={(e) => set('dob', e.target.value)} />
              </Field>
              <Field label="Gender">
                <select className={inputCls} value={f.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Blood group">
                <select className={inputCls} value={f.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </Field>
              <Field label="Genotype">
                <select className={inputCls} value={f.genotype} onChange={(e) => set('genotype', e.target.value)}>
                  {['AA', 'AS', 'SS', 'AC'].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </Field>
              <Field label="Known allergies (optional)">
                <input className={inputCls} value={f.allergies} onChange={(e) => set('allergies', e.target.value)} placeholder="e.g. Penicillin, Latex" />
              </Field>
              <Field label="State *">
                <input className={inputCls} required value={f.state} onChange={(e) => set('state', e.target.value)} />
              </Field>
              <Field label="City / LGA *">
                <input className={inputCls} required value={f.city} onChange={(e) => set('city', e.target.value)} />
              </Field>
              <Field label="Home address *">
                <input className={inputCls} required value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Street address" />
              </Field>
            </div>

            <div className="space-y-4 border-t border-[#EEF2F6] pt-5">
              <h3 className="text-sm font-semibold">Emergency contact &amp; legal representative</h3>
              <div className="grid gap-4 sm:grid-cols-4">
                <Field label="Contact name *">
                  <input className={inputCls} required value={f.contactName} onChange={(e) => set('contactName', e.target.value)} />
                </Field>
                <Field label="Contact phone *">
                  <input type="tel" className={inputCls} required value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
                </Field>
                <Field label="Relationship *">
                  <input className={inputCls} required value={f.contactRel} onChange={(e) => set('contactRel', e.target.value)} />
                </Field>
                <Field label="Role">
                  <select className={inputCls} value={f.contactCategory} onChange={(e) => set('contactCategory', e.target.value)}>
                    <option value="Legally Authorized Representative">Legally Authorized Representative</option>
                    <option value="Next of Kin">Next of Kin</option>
                    <option value="Emergency Contact">Emergency Contact</option>
                    <option value="Parent or Guardian">Parent or Guardian</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#3A4859]">
                <input
                  type="checkbox"
                  checked={f.hasLegalConsent}
                  onChange={(e) => set('hasLegalConsent', e.target.checked)}
                />
                <span>This person holds legal authority to consent to medical procedures and emergency fund payments if I am unconscious</span>
              </label>
            </div>

            <label className="flex items-start gap-3 rounded-xl bg-[#F6F8FA] p-4 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="mt-1"
                checked={f.biometric}
                onChange={(e) => set('biometric', e.target.checked)}
              />
              <span>
                <span className="block font-medium">Enrol fingerprint emergency ID now</span>
                <span className="text-xs text-[#5B6B7F]">
                  Stores an encrypted mathematical template (never a raw fingerprint image) so emergency doctors can identify you if you cannot speak.
                </span>
              </span>
            </label>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setTab('signin')}
                className="text-sm text-[#5B6B7F] hover:text-[#0F1B2D] cursor-pointer"
              >
                Already have an account? Sign in
              </button>
              <button type="submit" disabled={busy} className={btnPrimary}>
                {busy ? 'Creating health ID…' : 'Create health ID & enter workspace'}
              </button>
            </div>
          </form>
        )}

        {/* ── TAB 3: INSTANT ROLE WORKSPACE SWITCHER ── */}
        {tab === 'demo' && (
          <div className="mt-6 space-y-3">
            {ROLES.map(({ role, path, title, samplePerson, sampleEmail, text, icon: Icon }) => (
              <button
                key={role}
                onClick={() => handleQuickFillAndSignIn(sampleEmail)}
                className="flex w-full items-center gap-4 rounded-2xl border border-[#E3E8EF] bg-white p-4 text-left transition hover:border-[#0E7C8F] cursor-pointer"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0F1B2D]">{title}</span>
                    <span className="rounded-full bg-[#F6F8FA] px-2.5 py-0.5 text-xs font-medium text-[#0A6474]">
                      {samplePerson}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm text-[#5B6B7F]">{text}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-[#9AA7B5]" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
