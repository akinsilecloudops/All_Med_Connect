'use client';

import { useState, useEffect, useMemo } from 'react';
import { NIHMSService, RegisteredPharmacy } from '../../../lib/services/nihmsService';
import { Card, Badge, PageHeader, Empty, useToast, inputCls, btnPrimary, fmtDateTime } from '../../components/ui';
import { Search } from 'lucide-react';

export default function PharmacyPortal() {
  const [tick, setTick] = useState(0);
  const [toast, show] = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [pharmId, setPharmId] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('nihms_active_pharmacy_id') || 'pharm-01' : 'pharm-01'));

  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener('nihms_data_updated', f);
    return () => window.removeEventListener('nihms_data_updated', f);
  }, []);

  const pharmacies = useMemo(() => NIHMSService.getPharmacies().filter((p) => p.verificationStatus === 'Verified'), [tick]);
  const pharmacy: RegisteredPharmacy | undefined = pharmacies.find((p) => p.id === pharmId) || pharmacies[0];
  const list = useMemo(
    () =>
      NIHMSService.getPrescriptions().filter((rx) => {
        if (status !== 'All' && rx.status !== status) return false;
        const s = q.toLowerCase();
        return !s || [rx.prescriptionCode, rx.patientNumber, rx.patientName].some((v) => v.toLowerCase().includes(s));
      }),
    [tick, q, status],
  );

  if (!pharmacy) return null;

  const dispense = (rxId: string, med: string, qty: number, patient: string) => {
    NIHMSService.dispensePrescriptionItem({
      prescriptionId: rxId, medicationName: med, quantityToDispense: qty, pharmacyId: pharmacy.id,
      pharmacyName: pharmacy.name, pharmacistName: pharmacy.superintendentPharmacist, pcnLicense: pharmacy.pharmacistLicense,
      notes: 'Identity checked and patient counselled.',
    });
    show(`Dispensed ${qty} × ${med} to ${patient}`);
  };

  return (
    <>
      {toast}
      <PageHeader
        title="Prescriptions"
        subtitle={`${pharmacy.name} · ${pharmacy.superintendentPharmacist}`}
        right={
          <select className={`${inputCls} w-auto`} value={pharmacy.id} onChange={(e) => setPharmId(e.target.value)}>
            {pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[16rem] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B5]" />
          <input className={`${inputCls} pl-9`} placeholder="Search by patient name, patient number or prescription code" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={`${inputCls} w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All</option><option value="Active">Waiting</option><option value="Partially Dispensed">Partly dispensed</option><option value="Dispensed">Dispensed</option>
        </select>
      </div>

      {list.length === 0 && <Empty>No prescriptions found</Empty>}
      <div className="space-y-4">
        {list.map((rx) => (
          <Card key={rx.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-semibold">{rx.patientName} <span className="font-mono text-sm font-normal text-[#5B6B7F]">{rx.patientNumber}</span></div>
                <div className="text-sm text-[#5B6B7F]">{rx.prescriptionCode} · {rx.doctorName} ({rx.doctorMDCN}) · {rx.hospitalName}</div>
              </div>
              <Badge tone={rx.status === 'Dispensed' ? 'good' : rx.status === 'Partially Dispensed' ? 'warn' : 'info'}>{rx.status === 'Active' ? 'Waiting' : rx.status}</Badge>
            </div>

            <ul className="mt-4 space-y-2">
              {rx.items.map((i, k) => {
                const left = i.quantityPrescribed - i.quantityDispensed;
                return (
                  <li key={k} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F8FA] px-4 py-3 text-sm">
                    <div>
                      <div className="font-medium">{i.medicationName}</div>
                      <div className="text-[#5B6B7F]">{i.dosage} · {i.frequency} · {i.duration} — {i.instructions}</div>
                    </div>
                    {left > 0
                      ? <button className={btnPrimary} onClick={() => dispense(rx.id, i.medicationName, left, rx.patientName)}>Dispense {left}</button>
                      : <Badge tone="good">Fully dispensed</Badge>}
                  </li>
                );
              })}
            </ul>

            {rx.dispensingHistory.length > 0 && (
              <div className="mt-4 space-y-1 border-t border-[#EEF2F6] pt-3 text-xs text-[#5B6B7F]">
                {rx.dispensingHistory.map((d) => (
                  <div key={d.id}>{d.quantityDispensed} × {d.medicationName} · {d.pharmacistName} at {d.pharmacyName} · {fmtDateTime(d.dispensedAt)}</div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
