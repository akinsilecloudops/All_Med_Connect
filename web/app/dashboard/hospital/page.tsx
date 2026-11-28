'use client';

import { useState, useEffect } from 'react';
import { NIHMSService, HospitalEquipment, ResourceOperationalStatus } from '../../../lib/services/nihmsService';
import { Card, Badge, Field, Stat, Tabs, PageHeader, Empty, useToast, inputCls, btnPrimary, btnGhost, fmtDate, fmtDateTime } from '../../components/ui';

type Tab = 'beds' | 'equipment' | 'team' | 'visits';

export default function HospitalPortal() {
  const [tab, setTab] = useState<Tab>('beds');
  const [hid, setHid] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('nihms_active_hospital_id') || 'hosp-lag-01' : 'hosp-lag-01'));
  const [tick, setTick] = useState(0);
  const [toast, show] = useToast();

  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener('nihms_data_updated', f);
    return () => window.removeEventListener('nihms_data_updated', f);
  }, []);

  const hospitals = NIHMSService.getHospitals();
  const h = hospitals.find((x) => x.id === hid) || hospitals[0];
  void tick;

  const [beds, setBeds] = useState(h?.beds);
  useEffect(() => { if (h) setBeds(h.beds); }, [hid, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const [eq, setEq] = useState({ name: '', category: 'Diagnostic Imaging' as HospitalEquipment['category'], qty: '1' });
  const [doc, setDoc] = useState({ name: '', specialty: '', mdcn: '' });

  if (!h || !beds) return null;
  const encounters = NIHMSService.getEncounters().filter((e) => e.hospitalId === h.id);
  const requests = NIHMSService.getAppointmentRequests().filter((r) => r.hospitalId === h.id);

  const saveBeds = (e: React.FormEvent) => {
    e.preventDefault();
    NIHMSService.updateHospitalResources(h.id, beds, h.equipment, `${h.name} staff`);
    show('Bed availability updated. Patients can see it now.');
  };

  const setStatus = (id: string, s: ResourceOperationalStatus) => {
    const next = h.equipment.map((x) => (x.id === id ? { ...x, status: s, quantityOperational: s === 'Operational' ? Math.max(1, x.quantityOperational) : 0, lastUpdated: new Date().toISOString() } : x));
    NIHMSService.updateHospitalResources(h.id, h.beds, next, `${h.name} staff`);
    show(`Marked ${s.toLowerCase()}`);
  };

  const addEq = (e: React.FormEvent) => {
    e.preventDefault();
    NIHMSService.updateHospitalResources(h.id, h.beds, [...h.equipment, { id: `eq-${Date.now()}`, name: eq.name, category: eq.category, status: 'Operational', quantityOperational: parseInt(eq.qty, 10) || 1, lastUpdated: new Date().toISOString() }], `${h.name} staff`);
    setEq({ ...eq, name: '' });
    show('Equipment added');
  };

  const addDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const l = NIHMSService.getHospitals();
    const t = l.find((x) => x.id === h.id);
    if (!t) return;
    t.registeredSpecialists.push({ id: `doc-${Date.now()}`, name: doc.name, specialty: doc.specialty, mdcnNumber: doc.mdcn, onCallStatus: 'Available On-Site' });
    if (!t.specialties.includes(doc.specialty)) t.specialties.push(doc.specialty);
    NIHMSService.saveHospitals(l);
    setDoc({ name: '', specialty: '', mdcn: '' });
    show('Specialist added');
  };

  const bedFields: [string, 'icu' | 'emergency' | 'general' | 'maternity'][] = [['ICU', 'icu'], ['Emergency', 'emergency'], ['General ward', 'general'], ['Maternity', 'maternity']];
  const get = (k: string, s: 'Available' | 'Total') => (beds as any)[`${k}${s}`] as number;
  const put = (k: string, s: 'Available' | 'Total', v: number) => setBeds({ ...beds, [`${k}${s}`]: v } as typeof beds);

  return (
    <>
      {toast}
      <PageHeader
        title={h.name}
        subtitle={`${h.city}, ${h.state} · Licence ${h.licenseNumber}`}
        right={
          <div className="flex items-center gap-2">
            <Badge tone={h.verificationStatus === 'Verified' ? 'good' : 'warn'}>{h.verificationStatus}</Badge>
            <select className={`${inputCls} w-auto`} value={h.id} onChange={(e) => setHid(e.target.value)}>
              {hospitals.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="ICU beds free" value={`${h.beds.icuAvailable}/${h.beds.icuTotal}`} />
        <Stat label="Emergency beds free" value={`${h.beds.emergencyAvailable}/${h.beds.emergencyTotal}`} />
        <Stat label="General beds free" value={`${h.beds.generalAvailable}/${h.beds.generalTotal}`} />
        <Stat label="Last updated" value={<span className="text-base">{fmtDateTime(h.lastResourceUpdate)}</span>} />
      </div>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'beds', label: 'Beds' }, { id: 'equipment', label: 'Equipment' }, { id: 'team', label: 'Specialists' }, { id: 'visits', label: 'Visits & requests' }]} />

      {tab === 'beds' && (
        <Card title="Update bed availability" subtitle="Keep this current so patients are sent to hospitals that can take them.">
          <form onSubmit={saveBeds} className="grid gap-4 sm:grid-cols-2">
            {bedFields.map(([label, k]) => (
              <div key={k} className="rounded-xl border border-[#E3E8EF] p-4">
                <div className="mb-3 text-sm font-semibold">{label}</div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Free now"><input type="number" min={0} className={inputCls} value={get(k, 'Available')} onChange={(e) => put(k, 'Available', parseInt(e.target.value, 10) || 0)} /></Field>
                  <Field label="Total"><input type="number" min={0} className={inputCls} value={get(k, 'Total')} onChange={(e) => put(k, 'Total', parseInt(e.target.value, 10) || 0)} /></Field>
                </div>
              </div>
            ))}
            <div className="sm:col-span-2"><button className={btnPrimary}>Publish update</button></div>
          </form>
        </Card>
      )}

      {tab === 'equipment' && (
        <div className="space-y-5">
          <Card title="Equipment status">
            {h.equipment.length === 0 ? <Empty>No equipment listed</Empty> : (
              <ul className="divide-y divide-[#EEF2F6]">
                {h.equipment.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div><div className="font-medium">{x.name}</div><div className="text-[#5B6B7F]">{x.category} · {x.quantityOperational} working</div></div>
                    <div className="inline-flex overflow-hidden rounded-lg border border-[#D5DCE5]">
                      {(['Operational', 'Unavailable', 'Unconfirmed'] as ResourceOperationalStatus[]).map((s) => (
                        <button key={s} onClick={() => setStatus(x.id, s)} className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${x.status === s ? (s === 'Operational' ? 'bg-[#0F7A55] text-white' : s === 'Unavailable' ? 'bg-[#C8323A] text-white' : 'bg-[#E3A008] text-white') : 'bg-white text-[#5B6B7F] hover:bg-[#F1F4F7]'}`}>{s === 'Operational' ? 'Working' : s}</button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Add equipment">
            <form onSubmit={addEq} className="grid gap-4 sm:grid-cols-4">
              <Field label="Name" className="sm:col-span-2"><input className={inputCls} required value={eq.name} onChange={(e) => setEq({ ...eq, name: e.target.value })} /></Field>
              <Field label="Type">
                <select className={inputCls} value={eq.category} onChange={(e) => setEq({ ...eq, category: e.target.value as HospitalEquipment['category'] })}>
                  {['Diagnostic Imaging', 'Critical Care', 'Surgical', 'Laboratory', 'Dialysis & Renal', 'Neonatal'].map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Quantity"><input type="number" min={1} className={inputCls} value={eq.qty} onChange={(e) => setEq({ ...eq, qty: e.target.value })} /></Field>
              <div><button className={btnPrimary}>Add</button></div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'team' && (
        <div className="space-y-5">
          <Card title="Specialists">
            <ul className="divide-y divide-[#EEF2F6]">
              {h.registeredSpecialists.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div><div className="font-medium">{s.name}</div><div className="text-[#5B6B7F]">{s.specialty} · {s.mdcnNumber}</div></div>
                  <Badge tone={s.onCallStatus === 'Off-Duty' ? 'neutral' : 'good'}>{s.onCallStatus}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Add a specialist">
            <form onSubmit={addDoc} className="grid gap-4 sm:grid-cols-4">
              <Field label="Name"><input className={inputCls} required value={doc.name} onChange={(e) => setDoc({ ...doc, name: e.target.value })} /></Field>
              <Field label="Specialty"><input className={inputCls} required value={doc.specialty} onChange={(e) => setDoc({ ...doc, specialty: e.target.value })} /></Field>
              <Field label="MDCN number"><input className={inputCls} required value={doc.mdcn} onChange={(e) => setDoc({ ...doc, mdcn: e.target.value })} /></Field>
              <div className="flex items-end"><button className={btnPrimary}>Add</button></div>
            </form>
          </Card>
        </div>
      )}

      {tab === 'visits' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Appointment requests" subtitle="Confirm or complete incoming patient visit requests.">
            {requests.length === 0 ? <Empty>No requests</Empty> : (
              <ul className="divide-y divide-[#EEF2F6]">
                {requests.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="font-medium">{r.patientName} <span className="font-mono text-xs text-[#5B6B7F]">{r.patientNumber}</span></div>
                      <div className="text-[#5B6B7F]">{r.specialtyRequested} · {fmtDate(r.preferredDate)} · {r.reason}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={r.status === 'Confirmed' || r.status === 'Completed' ? 'good' : 'warn'}>{r.status}</Badge>
                      {r.status === 'Submitted' && (
                        <button
                          className={btnPrimary}
                          onClick={() => {
                            NIHMSService.updateAppointmentRequestStatus(r.id, 'Confirmed', `${h.name} admissions`);
                            show(`Confirmed visit for ${r.patientName}`);
                          }}
                        >
                          Confirm
                        </button>
                      )}
                      {r.status === 'Confirmed' && (
                        <button
                          className={btnGhost}
                          onClick={() => {
                            NIHMSService.updateAppointmentRequestStatus(r.id, 'Completed', `${h.name} admissions`);
                            show(`Marked ${r.patientName} visit completed`);
                          }}
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Recent visits">
            {encounters.length === 0 ? <Empty>No visits recorded</Empty> : (
              <ul className="divide-y divide-[#EEF2F6]">
                {encounters.map((e) => (
                  <li key={e.id} className="py-3 text-sm">
                    <div className="font-medium">{e.patientName} · {e.encounterType}</div>
                    <div className="text-[#5B6B7F]">{e.doctorName} · {fmtDate(e.createdAt)}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
