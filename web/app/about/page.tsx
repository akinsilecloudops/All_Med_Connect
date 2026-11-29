import type { Metadata } from 'next';
import { Heart, ShieldCheck, Globe, Zap, Users, Stethoscope, Building2, Pill, Landmark } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { PageHero, SectionHead, CtaBand } from '../components/PageSections';

export const metadata: Metadata = { title: 'About' };

const values = [
  { icon: Heart, title: 'Patients first', text: 'Every design choice starts with patient safety and dignity.' },
  { icon: ShieldCheck, title: 'Privacy by default', text: 'Records are used for care, never treated as a commercial asset.' },
  { icon: Globe, title: 'Built for Nigeria', text: 'Designed around local hospitals, regulators, languages and realities.' },
  { icon: Zap, title: 'Fast when it counts', text: 'Emergency lookup is designed to take seconds, not minutes.' },
  { icon: Users, title: 'Simple for everyone', text: 'Clear workspaces for patients, doctors, hospitals and pharmacies.' },
  { icon: Stethoscope, title: 'Clinician-guided', text: 'Final medical decisions always remain with licensed professionals.' },
];

const phases = [
  ['Foundation', 'Accounts, patient identity and secure access.'],
  ['Medical records', 'Longitudinal records and the doctor workspace.'],
  ['Hospitals', 'Verified hospitals, staff, equipment and beds.'],
  ['Discovery', 'Search and matching by specialist, equipment and capacity.'],
  ['Emergency support', 'Fingerprint identification and emergency contacts.'],
  ['Pharmacy', 'Digital prescriptions, batch-level inventory, medicine checks and dispensing records.'],
  ['Financial & consent', 'Emergency fund integration and consent coordination.'],
  ['Integration & testing', 'End-to-end testing and readiness for launch.'],
];

const regulators = [
  { icon: ShieldCheck, name: 'NDPA 2023', text: 'Patient information is processed lawfully, for defined purposes only.' },
  { icon: Stethoscope, name: 'MDCN', text: 'Doctors are verified against Medical and Dental Council credentials.' },
  { icon: Pill, name: 'PCN', text: 'Pharmacies and pharmacists are verified with the Pharmacy Council.' },
  { icon: Building2, name: 'HEFAMAA & State health regulators', text: 'Hospital licences are checked before joining.' },
  { icon: Landmark, name: 'CBN-licensed partners', text: 'Emergency funds are held and processed by licensed institutions.' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />
      <PageHero
        eyebrow="About ALL-Med Connect"
        title="Connecting Nigeria’s healthcare, one record at a time"
        text="ALL-Med Connect links accredited hospitals, doctors, pharmacies and licensed financial partners, so care continues wherever a patient goes."
        image="/images/hero-about.jpg"
      />

      <section className="mx-auto max-w-6xl px-5 py-20">
        <SectionHead title="Why we exist" text="Today, a patient’s history is scattered across paper files and separate systems. In an emergency, that costs time. ALL-Med Connect brings it together so the right information reaches the right person fast." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-[#E3E8EF] bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-[#5B6B7F]">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="governance" className="scroll-mt-20 border-y border-[#E3E8EF] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <SectionHead title="Governance & compliance" text="We work within Nigeria’s regulatory framework, and verify every institution before it joins." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {regulators.map(({ icon: Icon, name, text }) => (
              <div key={name} className="rounded-2xl bg-[#F6F8FA] p-6">
                <Icon className="h-5 w-5 text-[#0E7C8F]" />
                <h3 className="mt-3 font-semibold">{name}</h3>
                <p className="mt-1 text-sm text-[#5B6B7F]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-20">
        <SectionHead title="Our roadmap" text="Delivered in eight steps, from foundation to launch." />
        <ol className="mt-10 space-y-3">
          {phases.map(([t, d], i) => (
            <li key={t} className="flex items-center gap-4 rounded-2xl border border-[#E3E8EF] bg-white p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E3F2F5] text-sm font-semibold text-[#0A6474]">{i + 1}</span>
              <div><div className="font-semibold">{t}</div><div className="text-sm text-[#5B6B7F]">{d}</div></div>
            </li>
          ))}
        </ol>
      </section>

      <CtaBand title="Join the network" text="Hospitals, pharmacies and clinicians are welcome." primary={{ href: '/contact', label: 'Partner with us' }} secondary={{ href: '/features', label: 'See features' }} />
      <PublicFooter />
    </div>
  );
}
