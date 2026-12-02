import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, ChevronDown } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { PageHero, SectionHead, CtaBand } from '../components/PageSections';

export const metadata: Metadata = { title: 'Plans' };

const plans = [
  {
    name: 'Patients', price: 'Free', note: 'For every citizen', featured: false, cta: 'Create health ID', href: '/login',
    points: ['Unique patient number', 'Full medical history across hospitals', 'Hospital search and visit requests', 'Prescriptions and lab results', 'Fingerprint emergency ID', 'Emergency fund with a licensed partner'],
  },
  {
    name: 'Hospitals', price: 'Institutional agreement', note: 'Private, specialist and teaching hospitals', featured: true, cta: 'Register your hospital', href: '/contact',
    points: ['Verified hospital profile', 'Doctor accounts with licence checks', 'Cross-hospital record access with consent', 'Live bed and equipment publishing', 'Emergency fingerprint terminal support', 'Payment requests to emergency funds'],
  },
  {
    name: 'Pharmacies & partners', price: 'Partner access', note: 'Registered pharmacies and licensed financial partners', featured: false, cta: 'Become a partner', href: '/contact',
    points: ['Verified pharmacy account', 'Prescription lookup and dispensing', 'Dispensing history and audit trail', 'Financial partner integration', 'Reconciliation of approved payments', 'Dedicated onboarding support'],
  },
];

const faqs = [
  ['Is ALL-Med Connect free for patients?', 'Yes. Registering and using your health record is free. Institutions join through agreements.'],
  ['Does ALL-Med Connect hold my emergency fund?', 'No. Funds are held by a licensed financial partner. ALL-Med Connect only shows balances and coordinates approved payments.'],
  ['Will emergency treatment wait for the fund or a fingerprint?', 'Never. Emergency care starts immediately regardless of fingerprint results, connectivity, fund balance or family response.'],
  ['Can administrators read my medical notes?', 'No. Platform administrators verify institutions and review access logs, but do not get access to clinical records.'],
  ['Who can see my records at another hospital?', 'Only verified doctors, and only if you allow cross-hospital sharing. You can change this at any time.'],
  ['How are hospitals verified?', 'We check regulatory licences before a hospital, doctor or pharmacy can use the platform.'],
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />
      <PageHero eyebrow="Plans" title="Simple access for everyone in care" text="Free for patients. Straightforward agreements for hospitals, pharmacies and partners." image="/images/hero-pricing.jpg" />

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`flex flex-col rounded-3xl bg-white p-8 ${p.featured ? 'border-2 border-[#0E7C8F] shadow-md' : 'border border-[#E3E8EF]'}`}>
              {p.featured && <span className="mb-3 w-fit rounded-full bg-[#0E7C8F] px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
              <h2 className="text-xl font-semibold">{p.name}</h2>
              <div className="mt-2 text-2xl font-semibold text-[#0E7C8F]">{p.price}</div>
              <p className="mt-1 text-sm text-[#5B6B7F]">{p.note}</p>
              <ul className="mt-6 flex-1 space-y-3">
                {p.points.map((x) => (
                  <li key={x} className="flex items-start gap-2.5 text-sm text-[#3A4859]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F7A55]" />{x}</li>
                ))}
              </ul>
              <Link href={p.href} className={`mt-8 rounded-lg px-5 py-3 text-center text-sm font-semibold ${p.featured ? 'bg-[#0E7C8F] text-white hover:bg-[#0A6474]' : 'border border-[#D5DCE5] hover:bg-[#F1F4F7]'}`}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-[#E3E8EF] bg-white">
        <div className="mx-auto max-w-3xl px-5 py-16">
          <SectionHead title="Questions, answered" />
          <div className="mt-10 divide-y divide-[#E3E8EF] rounded-2xl border border-[#E3E8EF]">
            {faqs.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-[#5B6B7F] transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-[#5B6B7F]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16"><CtaBand title="Let’s get your organisation connected" text="We verify your licence and set you up with a dedicated onboarding contact." primary={{ href: '/contact', label: 'Partner with us' }} /></div>
      <PublicFooter />
    </div>
  );
}
