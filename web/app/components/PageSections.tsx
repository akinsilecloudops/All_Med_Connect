import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

export function PageHero({
  eyebrow,
  title,
  text,
  image,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-[#E3E8EF] bg-gradient-to-b from-[#EAF5F8] to-[#F6F8FA]">
      <div className={`mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:py-20 ${image ? 'lg:grid-cols-2' : ''}`}>
        <div className="space-y-5">
          <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0A6474] ring-1 ring-[#CBE8EE]">
            {eyebrow}
          </span>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-[#0F1B2D] sm:text-5xl">{title}</h1>
          <p className="max-w-xl text-lg text-[#5B6B7F]">{text}</p>
          {children}
        </div>
        {image && <img src={image} alt="" className="h-64 w-full rounded-3xl object-cover shadow-sm sm:h-80" />}
      </div>
    </section>
  );
}

export function SectionHead({ title, text, center = true }: { title: string; text?: string; center?: boolean }) {
  return (
    <div className={`${center ? 'mx-auto text-center' : ''} max-w-2xl`}>
      <h2 className="text-3xl font-semibold tracking-tight text-[#0F1B2D]">{title}</h2>
      {text && <p className="mt-3 text-[#5B6B7F]">{text}</p>}
    </div>
  );
}

export function CtaBand({ title, text, primary = { href: '/login', label: 'Get started' }, secondary }: {
  title: string;
  text: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="px-5 pb-16">
      <div className="mx-auto max-w-6xl rounded-3xl bg-[#0E7C8F] px-6 py-12 text-center text-white sm:px-12">
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">{text}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={primary.href} className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0A6474] hover:bg-[#F1F4F7]">
            {primary.label} <ArrowRight className="h-4 w-4" />
          </Link>
          {secondary && (
            <Link href={secondary.href} className="rounded-lg border border-white/50 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
