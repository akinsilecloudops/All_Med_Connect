import Link from 'next/link';
import {
  UserRound, Stethoscope, Building2, Pill, Fingerprint, FileText, Search, ArrowRight,
  ShieldCheck, Wallet, PhoneCall, Lock, CheckCircle2,
} from 'lucide-react';
import PublicNavbar from './components/PublicNavbar';
import PublicFooter from './components/PublicFooter';
import { SectionHead, CtaBand } from './components/PageSections';

const stats = [
  { v: '11', l: 'connected care modules' },
  { v: '5', l: 'role-based workspaces' },
  { v: '4', l: 'launch cities' },
  { v: '24/7', l: 'emergency lookup' },
];

const features = [
  { icon: FileText, title: 'One medical record', text: 'Visits, diagnoses, lab results and allergies from every hospital in a single timeline.' },
  { icon: Search, title: 'Find the right hospital', text: 'Filter by specialist, equipment and bed type, with live availability and freshness times.' },
  { icon: Fingerprint, title: 'Fingerprint emergency ID', text: 'Identify an unconscious patient in seconds. Treatment always starts first.' },
  { icon: Pill, title: 'Digital prescriptions', text: 'Doctors prescribe, pharmacies dispense, and every step is recorded.' },
  { icon: Pill, title: 'Medicine traceability', text: 'Pharmacies track stock by batch, check product identifiers, and connect dispensing to a patient’s medication history.' },
  { icon: Wallet, title: 'Emergency fund', text: 'Save for the unexpected with a licensed financial partner. Hospitals can request payment.' },
  { icon: PhoneCall, title: 'Family & consent', text: 'Notify the right people and record consent from someone legally able to give it.' },
];

const journeys = [
  {
    tag: 'Planned visit',
    title: 'A patient who can choose',
    steps: ['Search for a hospital with the specialist and equipment needed', 'Send a visit request', 'The doctor sees the full history and records the consultation', 'A prescription goes straight to the pharmacy'],
  },
  {
    tag: 'Emergency',
    title: 'A patient who cannot speak',
    steps: ['Emergency care starts immediately', 'A fingerprint scan finds the patient’s record', 'Allergies, blood group and contacts appear at once', 'Family is notified and consent is recorded where needed'],
  },
  {
    tag: 'Travelling',
    title: 'A patient in another city',
    steps: ['Registered at a hospital in Lagos', 'Visits a hospital in Abuja', 'The Abuja doctor opens the Lagos history, with the patient’s permission', 'The new visit is added to the same record'],
  },
];

const audiences = [
  { id: 'patients', icon: UserRound, title: 'Patients', text: 'Keep your records, prescriptions and emergency contacts in one place.' },
  { id: 'doctors', icon: Stethoscope, title: 'Doctors', text: 'See a patient’s full history and document care in minutes.' },
  { id: 'hospitals', icon: Building2, title: 'Hospitals', text: 'Share bed and equipment availability so patients reach you faster.' },
  { id: 'pharmacies', icon: Pill, title: 'Pharmacies', text: 'Look up digital prescriptions and record what you dispense.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />

      {/* Hero */}
      <section className="border-b border-[#E3E8EF] bg-gradient-to-b from-[#EAF5F8] to-[#F6F8FA]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0A6474] ring-1 ring-[#CBE8EE]">
              Connected care across Nigeria
            </span>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Your health records, wherever you need care.
            </h1>
            <p className="max-w-xl text-lg text-[#5B6B7F]">
              ALL-Med Connect connects patients, hospitals, doctors and pharmacies across Nigeria, so the right information is
              always there at the right moment.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-[#0E7C8F] px-5 py-3 font-semibold text-white hover:bg-[#0A6474]">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/features" className="rounded-lg border border-[#D5DCE5] bg-white px-5 py-3 font-semibold hover:bg-[#F1F4F7]">
                See features
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3A4859]">
              {['Free for patients', 'You control who sees your data', 'Emergency care is never delayed'].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#0F7A55]" />{t}</li>
              ))}
            </ul>
          </div>
          <img src="/images/hero-home.jpg" alt="Modern hospital reception" className="h-72 w-full rounded-3xl object-cover shadow-sm sm:h-96" />
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-[#E3E8EF] bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-3xl font-semibold text-[#0E7C8F]">{s.v}</div>
              <div className="mt-1 text-sm text-[#5B6B7F]">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <SectionHead title="Everything care teams and patients need" text="Seven core capabilities that work together in one system." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-[#E3E8EF] bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-[#5B6B7F]">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/features" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C8F] hover:underline">
            Explore all features <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Journeys */}
      <section className="border-y border-[#E3E8EF] bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <SectionHead title="How it works in real life" text="Three everyday situations, one connected record." />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {journeys.map((j) => (
              <div key={j.title} className="rounded-2xl border border-[#E3E8EF] bg-[#F6F8FA] p-6">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${j.tag === 'Emergency' ? 'bg-[#FDE8E8] text-[#B42323]' : 'bg-[#E3F2F5] text-[#0A6474]'}`}>{j.tag}</span>
                <h3 className="mt-3 text-lg font-semibold">{j.title}</h3>
                <ol className="mt-4 space-y-3">
                  {j.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 text-sm text-[#3A4859]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#0E7C8F] ring-1 ring-[#CBE8EE]">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audiences */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <SectionHead title="Built for everyone in care" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map(({ id, icon: Icon, title, text }) => (
            <Link href={`/solutions#${id}`} key={id} className="group rounded-2xl border border-[#E3E8EF] bg-white p-6 transition hover:border-[#0E7C8F]">
              <Icon className="h-6 w-6 text-[#0E7C8F]" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-[#5B6B7F]">{text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#0E7C8F]">Learn more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="bg-[#0B1E33] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Private by design</h2>
            <p className="mt-4 text-[#B7C6D6]">
              Patient records are never treated as a commercial asset. Access follows your consent, every view is logged,
              and platform administrators cannot read clinical notes.
            </p>
            <Link href="/about#governance" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0A6474]">
              How we protect data <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Lock, t: 'Encrypted', d: 'Data is protected in transit and at rest.' },
              { icon: ShieldCheck, t: 'Consent-based', d: 'You decide which hospitals can see your history.' },
              { icon: Fingerprint, t: 'Templates only', d: 'We never store fingerprint images.' },
              { icon: FileText, t: 'Fully audited', d: 'Every access leaves a record.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <Icon className="h-5 w-5 text-[#5EEAD4]" />
                <div className="mt-3 font-semibold">{t}</div>
                <div className="mt-1 text-sm text-[#B7C6D6]">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16">
        <CtaBand title="Ready to see it in action?" text="Open any workspace with sample data, or tell us about your hospital or pharmacy." secondary={{ href: '/contact', label: 'Partner with us' }} />
      </div>
      <PublicFooter />
    </div>
  );
}
