'use client';

import { useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';

// ── Design tokens (single source of truth for the whole app) ──────────────
export const inputCls =
  'w-full rounded-lg border border-[#D5DCE5] bg-white px-3 py-2 text-sm text-[#0F1B2D] placeholder:text-[#9AA7B5] focus:border-[#0E7C8F] focus:outline-none focus:ring-2 focus:ring-[#0E7C8F]/20 disabled:bg-[#F1F4F7] disabled:text-[#6B7A8C]';
const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60 cursor-pointer';
export const btnPrimary = `${btnBase} bg-[#0E7C8F] text-white hover:bg-[#0A6474]`;
export const btnGhost = `${btnBase} border border-[#D5DCE5] bg-white text-[#0F1B2D] hover:bg-[#F1F4F7]`;
export const btnDanger = `${btnBase} bg-[#C8323A] text-white hover:bg-[#A82830]`;

export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const naira = (n: number) => `₦${n.toLocaleString()}`;

// ── Building blocks ───────────────────────────────────────────────────────
export function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-[#E3E8EF] bg-white p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-[#0F1B2D]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-[#5B6B7F]">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info';
const TONES: Record<Tone, string> = {
  neutral: 'bg-[#EEF2F6] text-[#3A4859]',
  good: 'bg-[#E3F6EC] text-[#0F7A55]',
  warn: 'bg-[#FEF3D7] text-[#8A5A00]',
  bad: 'bg-[#FDE8E8] text-[#B42323]',
  info: 'bg-[#E3F2F5] text-[#0A6474]',
};
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-[#3A4859]">{label}</span>
      {children}
    </label>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-[#E3E8EF] bg-white p-5">
      <div className="text-xs font-medium text-[#5B6B7F]">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${tone || 'text-[#0F1B2D]'}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-[#7A889A]">{hint}</div>}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-[#E3E8EF]">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
            value === t.id
              ? 'border-[#0E7C8F] text-[#0E7C8F]'
              : 'border-transparent text-[#5B6B7F] hover:text-[#0F1B2D]'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F1B2D]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#5B6B7F]">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-[#F6F8FA] px-4 py-6 text-center text-sm text-[#7A889A]">{children}</p>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'bad' | 'good'; children: ReactNode }) {
  const styles = {
    info: 'bg-[#E9F5F8] text-[#0A5563] border-[#CBE8EE]',
    warn: 'bg-[#FEF6E3] text-[#7A5200] border-[#F6E2AE]',
    bad: 'bg-[#FDECEC] text-[#9B1C1C] border-[#F6C8C8]',
    good: 'bg-[#E6F6EE] text-[#0F6B4A] border-[#BFE7D3]',
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[tone]}`}>{children}</div>;
}

// ── Toast ─────────────────────────────────────────────────────────────────
export function useToast(): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState('');
  const show = useCallback((m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 5000);
  }, []);
  const node = msg ? (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 flex max-w-lg -translate-x-1/2 items-start gap-2 rounded-xl bg-[#0F1B2D] px-4 py-3 text-sm text-white shadow-xl"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" />
      <span>{msg}</span>
    </div>
  ) : null;
  return [node, show];
}
