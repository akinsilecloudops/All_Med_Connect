import type { Metadata } from 'next';
import { Users, FileText, Fingerprint, Stethoscope, Building2, Search, Pill, ShieldCheck, Wallet, PhoneCall, CheckCircle2 } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { PageHero, SectionHead, CtaBand } from '../components/PageSections';

export const metadata: Metadata = { title: 'Features' };

const modules = [
  { icon: Users, title: 'Patient identity', text: 'Every patient gets one unique number and a verified profile.', points: ['Register in about a minute', 'No duplicate profiles', 'Change history kept for every update'] },
  { icon: FileText, title: 'Medical records', text: 'A single timeline across every hospital you visit.', points: ['Diagnoses, treatments and visits', 'Allergies and verified blood group', 'Lab results and discharge summaries'] },
  { icon: Fingerprint, title: 'Emergency fingerprint ID', text: 'Identify patients who cannot speak for themselves.', points: ['Protected templates, never images', 'Fallback lookup if a scan fails', 'Treatment is never delayed'] },
  { icon: Stethoscope, title: 'Doctor workspace', text: 'Verified doctors see history and document care.', points: ['Licence checked before access', 'Consultations, diagnoses, referrals', 'Every entry shows who wrote it'] },
  { icon: Building2, title: 'Hospital management', text: 'Hospitals manage their profile and live capacity.', points: ['ICU, emergency and general beds', 'Equipment: working, unavailable or unconfirmed', 'Specialist roster'] },
  { icon: Search, title: 'Hospital discovery', text: 'Patients find the hospital that can actually help.', points: ['Search by place, specialist, equipment, beds', 'See how recent the information is', 'Request a visit in one click'] },
  { icon: Pill, title: 'Digital prescriptions & medicine traceability', text: 'From the doctor to the pharmacy, with a batch-level trail.', points: ['Prescriptions linked to the patient record', 'Stock tracked by product, supplier, batch and expiry', 'Barcode checks, alerts, and batch-level dispense history'] },
  { icon: ShieldCheck, title: 'Security & privacy', text: 'Access matches role and consent.', points: ['Role-based permissions', 'Encryption and audit logs', 'Admins cannot read clinical notes'] },
  { icon: Wallet, title: 'Emergency fund', text: 'Financial readiness for unexpected care.', points: ['Held by a licensed partner, not ALL-Med Connect', 'Set a savings goal', 'Approve hospital payment requests'] },
  { icon: PhoneCall, title: 'Contacts & consent', text: 'Reach the right person when you cannot decide.', points: ['Emergency contacts, kin, guardians, representatives', 'SMS, call, app or email', 'Consent decisions recorded'] },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />
      <PageHero
        eyebrow="Features"
        title="Connected care, one shared system"
        text="Everything works together: a patient’s record, the hospital’s capacity, the doctor’s notes and the pharmacy’s dispensing."
        image="/images/hero-features.jpg"
      />

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-5 md:grid-cols-2">
          {modules.map(({ icon: Icon, title, text, points }) => (
            <div key={title} className="rounded-2xl border border-[#E3E8EF] bg-white p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]"><Icon className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-[#5B6B7F]">{text}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 border-t border-[#EEF2F6] pt-4">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm text-[#3A4859]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F7A55]" />{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-[#E3E8EF] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <SectionHead title="Safety rules built in" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ['Emergency care comes first', 'Treatment never waits for a fingerprint match, an internet connection, fund balance or a reply from family.'],
              ['Consent is respected', 'Contacts and legal representatives are kept distinct. Only someone with legal authority can consent for you.'],
      ['Your money stays with licensed partners', 'ALL-Med Connect never holds deposits. Emergency funds sit with a licensed financial institution.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-[#F6F8FA] p-6">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-[#5B6B7F]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16"><CtaBand title="Try every feature with sample data" text="Pick a role and explore a live workspace." secondary={{ href: '/pricing', label: 'View plans' }} /></div>
      <PublicFooter />
    </div>
  );
}
