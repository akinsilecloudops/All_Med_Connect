import type { Metadata } from 'next';
import Link from 'next/link';
import { UserRound, Stethoscope, Building2, Pill, CheckCircle2, ArrowRight } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { PageHero, CtaBand } from '../components/PageSections';

export const metadata: Metadata = { title: 'Solutions' };

const rows = [
  {
    id: 'patients', icon: UserRound, title: 'For patients',
    text: 'Your health information belongs to you. Keep it organised, share it only when you choose, and be protected if something goes wrong.',
    points: ['One patient number and a complete medical history', 'Find hospitals by specialist, equipment and available beds', 'See prescriptions and what has been dispensed', 'Set up fingerprint emergency ID and an emergency fund', 'Choose who is allowed to see your records'],
    cta: 'Open patient workspace',
  },
  {
    id: 'doctors', icon: Stethoscope, title: 'For doctors',
    text: 'Stop chasing paper files. See the whole story before the patient sits down, and record care once for every hospital to see.',
    points: ['Search patients and open their history across hospitals', 'Write consultations with diagnoses and follow-ups', 'Issue digital prescriptions in seconds', 'Identify unconscious patients by fingerprint', 'Notify family and record consent'],
    cta: 'Open doctor workspace',
  },
  {
    id: 'hospitals', icon: Building2, title: 'For hospitals',
    text: 'Let patients and referrers know what you can do today. Accurate capacity means the right patients arrive at the right door.',
    points: ['Publish ICU, emergency and general bed counts', 'Mark equipment as working, unavailable or unconfirmed', 'Manage your specialists and departments', 'Receive visit requests from patients', 'Every update is timestamped'],
    cta: 'Open hospital workspace',
  },
  {
    id: 'pharmacies', icon: Pill, title: 'For pharmacies',
    text: 'Verify and dispense with confidence. Every prescription is digital, traceable and tied to a verified doctor.',
    points: ['Look up prescriptions by patient or code', 'See the prescribing doctor’s licence details', 'Record exactly what you dispense and when', 'Handle partial dispensing safely', 'Full dispensing history per prescription'],
    cta: 'Open pharmacy workspace',
  },
];

export default function SolutionsPage() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />
      <PageHero eyebrow="Solutions" title="A workspace for every role" text="Each person sees only what they need, with tools designed around their day." />

      <div className="mx-auto max-w-6xl space-y-6 px-5 py-16">
        {rows.map(({ id, icon: Icon, title, text, points, cta }, i) => (
          <section key={id} id={id} className="scroll-mt-24 grid items-center gap-8 rounded-3xl border border-[#E3E8EF] bg-white p-8 lg:grid-cols-2 lg:p-10">
            <div className={i % 2 ? 'lg:order-2' : ''}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3F2F5] text-[#0E7C8F]"><Icon className="h-6 w-6" /></span>
              <h2 className="mt-4 text-2xl font-semibold">{title}</h2>
              <p className="mt-2 text-[#5B6B7F]">{text}</p>
              <Link href="/login" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0E7C8F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A6474]">
                {cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ul className="space-y-3 rounded-2xl bg-[#F6F8FA] p-6">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-sm text-[#3A4859]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F7A55]" />{p}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <CtaBand title="Not sure where you fit?" text="Tell us about your organisation and we will help you get started." primary={{ href: '/contact', label: 'Talk to us' }} secondary={{ href: '/pricing', label: 'View plans' }} />
      <PublicFooter />
    </div>
  );
}
