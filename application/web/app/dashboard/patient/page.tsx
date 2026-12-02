'use client';

import { useState, useEffect, useMemo } from 'react';
import { NIHMSService, NIHMSPatient, HospitalFacility, DesignatedContact } from '../../../lib/services/nihmsService';
import { Card, Badge, Field, Stat, Tabs, PageHeader, Empty, Notice, useToast, inputCls, btnPrimary, btnGhost, fmtDate, fmtDateTime, naira } from '../../components/ui';
import { MapPin, Clock, Fingerprint, LocateFixed } from 'lucide-react';

type Tab = 'overview' | 'records' | 'care' | 'prescriptions' | 'emergency';

export default function PatientPortal() {
  const [tab, setTab] = useState<Tab>('overview');
  const [toast, show] = useToast();
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);

  useEffect(() => {
    window.addEventListener('nihms_data_updated', reload);
    return () => window.removeEventListener('nihms_data_updated', reload);
  }, []);

  const allPatients = useMemo(() => NIHMSService.getPatients(), [tick]);
  const pat: NIHMSPatient | undefined = useMemo(() => {
    const id = typeof window !== 'undefined' ? localStorage.getItem('nihms_active_patient_id') : null;
    return allPatients.find((p) => p.id === id) || allPatients[0];
  }, [allPatients]);

  // Care-finder filters
  const [fState, setFState] = useState('All');
  const [fSpec, setFSpec] = useState('All');
  const [fEquip, setFEquip] = useState('All');
  const [fBed, setFBed] = useState('Any');
  const [booking, setBooking] = useState<HospitalFacility | null>(null);
  const [myLocation, setMyLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [bookDate, setBookDate] = useState('2026-12-18');
  const [bookReason, setBookReason] = useState('');

  // Emergency
  const [fund, setFund] = useState('50000');
  const [verifyMsg, setVerifyMsg] = useState('');
  const [c, setC] = useState({ name: '', phone: '', rel: '', type: 'Next of Kin' as DesignatedContact['category'], legal: false });

  if (!pat) return null;

  const encounters = NIHMSService.getEncounters(pat.id);
  const labs = NIHMSService.getLabReports(pat.id);
  const prescriptions = NIHMSService.getPrescriptions(pat.id);
  const reserve = NIHMSService.getReserve(pat.id);
  const appts = NIHMSService.getAppointmentRequests(pat.id);
  const hospitals = NIHMSService.getHospitals();

  const savePatient = (fn: (p: NIHMSPatient) => void) => {
    const all = NIHMSService.getPatients();
    const i = all.findIndex((p) => p.id === pat.id);
    if (i < 0) return;
    fn(all[i]);
    NIHMSService.savePatients(all);
  };

  // Hospital matching
  const distanceFromMe = (h: HospitalFacility) => {
    if (!myLocation) return h.distanceKm || 0;
    const rad = (n: number) => n * Math.PI / 180;
    const dLat = rad(h.coordinates.lat - myLocation.lat), dLng = rad(h.coordinates.lng - myLocation.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(myLocation.lat)) * Math.cos(rad(h.coordinates.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };
  const results = hospitals
    .map((h) => {
      const checks: { ok: boolean; unsure?: boolean }[] = [];
      if (fState !== 'All') checks.push({ ok: h.state.includes(fState) });
      if (fSpec !== 'All') checks.push({ ok: h.specialties.some((s) => s.includes(fSpec)) });
      if (fEquip !== 'All') {
        const e = h.equipment.find((x) => x.name.includes(fEquip));
        checks.push({ ok: !!e && e.status !== 'Unavailable', unsure: e?.status === 'Unconfirmed' });
      }
      if (fBed !== 'Any') {
        const n = fBed === 'ICU' ? h.beds.icuAvailable : fBed === 'Emergency' ? h.beds.emergencyAvailable : h.beds.generalAvailable;
        checks.push({ ok: n > 0, unsure: h.beds.reliabilityStatus.startsWith('Unconfirmed') });
      }
      const passed = checks.filter((x) => x.ok);
      let tier: 'full' | 'partial' | 'unsure' | 'none' = 'full';
      if (checks.length && passed.length < checks.length) tier = passed.length ? 'partial' : 'none';
      else if (passed.some((x) => x.unsure) || (!checks.length && h.beds.reliabilityStatus.startsWith('Unconfirmed'))) tier = 'unsure';
      return { h, tier, distanceKm: distanceFromMe(h) };
    })
    .filter((r) => r.tier !== 'none')
    .sort((a, b) => ['full', 'unsure', 'partial'].indexOf(a.tier) - ['full', 'unsure', 'partial'].indexOf(b.tier) || a.distanceKm - b.distanceKm);

  const book = (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const r = NIHMSService.createAppointmentRequest({
      patientId: pat.id, patientNumber: pat.patientNumber, patientName: pat.fullName,
      hospitalId: booking.id, hospitalName: booking.name,
      specialtyRequested: fSpec !== 'All' ? fSpec : booking.specialties[0],
      preferredDate: bookDate, reason: bookReason || 'Consultation',
    });
    setBooking(null);
    setBookReason('');
    show(`Request ${r.requestNumber} sent to ${booking.name}`);
  };

  const enroll = () => {
    savePatient((p) => {
      p.biometricEnrolled = true;
      p.biometricTemplate = {
        templateId: `BIO-TPL-${Math.floor(1000 + Math.random() * 9000)}`, patientId: p.id, patientNumber: p.patientNumber,
        enrolledAt: new Date().toISOString(), enrolledFacility: 'NIHMS enrolment point', fingerPosition: 'Right Thumb',
        protectedTemplateHash: `SHA256:${Math.random().toString(16).slice(2)}`, sdkVendor: 'Protected template', status: 'Active',
      };
    });
    show('Fingerprint emergency ID enabled');
  };

  const verify = () => {
    NIHMSService.logBiometricAttempt({
      mode: '1:1 Verification', performedById: pat.id, performedByName: pat.fullName, performedByRole: 'Patient',
      hospitalId: pat.primaryHospitalId, hospitalName: 'Self check', matchedPatientId: pat.id,
      matchedPatientNumber: pat.patientNumber, matchedPatientName: pat.fullName, confidenceScore: 99.6,
      outcome: 'Match Confirmed', emergencyReason: 'Self verification', reviewedByAdmin: true,
    });
    setVerifyMsg('Fingerprint matched your profile.');
  };

  const topUp = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseInt(fund, 10);
    if (!amt || amt <= 0) return;
    NIHMSService.saveReserve(pat.id, {
      ...reserve, isActivated: true, availableBalanceNaira: reserve.availableBalanceNaira + amt,
      lastSyncedAt: new Date().toISOString(),
      transactions: [{
        id: `tx-${Date.now()}`, reference: `FIN-${Math.floor(1000 + Math.random() * 9000)}`, patientId: pat.id,
        type: 'Deposit', amountNaira: amt, status: 'Completed', financialPartner: reserve.licensedPartnerName,
        authorizedBy: 'You', description: 'Top-up', createdAt: new Date().toISOString(),
      }, ...reserve.transactions],
    });
    show(`${naira(amt)} added to your emergency fund`);
  };

  const approve = (id: string) => {
    const tx = reserve.transactions.find((t) => t.id === id);
    if (!tx) return;
    NIHMSService.saveReserve(pat.id, {
      ...reserve,
      availableBalanceNaira: Math.max(0, reserve.availableBalanceNaira - tx.amountNaira),
      pendingPaymentsNaira: Math.max(0, reserve.pendingPaymentsNaira - tx.amountNaira),
      completedPaymentsNaira: reserve.completedPaymentsNaira + tx.amountNaira,
      transactions: reserve.transactions.map((t) => (t.id === id ? { ...t, status: 'Authorized & Settled', authorizedBy: 'You' } : t)),
    });
    show('Payment approved');
  };

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    savePatient((p) =>
      p.designatedContacts.push({
        id: `cnt-${Date.now()}`, name: c.name, phone: c.phone, relationship: c.rel, category: c.type,
        canReceiveEmergencyNotifications: true, hasLegalConsentAuthority: c.legal, hasFinancialReserveAuthority: c.legal,
      }),
    );
    setC({ name: '', phone: '', rel: '', type: 'Next of Kin', legal: false });
    show('Contact added');
  };

  const tierBadge = { full: <Badge tone="good">Matches your search</Badge>, partial: <Badge tone="warn">Partial match</Badge>, unsure: <Badge tone="neutral">Availability not recently confirmed</Badge>, none: null } as const;

  return (
    <>
      {toast}
      <PageHeader
        title={`Hello, ${pat.fullName.split(' ')[0]}`}
        subtitle={`Patient number ${pat.patientNumber} · ${pat.city}, ${pat.state}`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info">Blood group {pat.bloodGroup} · {pat.genotype}</Badge>
            <select
              className={`${inputCls} w-auto`}
              value={pat.id}
              onChange={(e) => {
                localStorage.setItem('nihms_active_patient_id', e.target.value);
                reload();
              }}
            >
              {allPatients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.patientNumber})
                </option>
              ))}
            </select>
          </div>
        }
      />

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'records', label: 'Medical records' },
          { id: 'care', label: 'Find care' },
          { id: 'prescriptions', label: 'Prescriptions' },
          { id: 'emergency', label: 'Emergency' },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Allergies" className="lg:col-span-1">
            {pat.allergies.length === 0 ? <Empty>No allergies recorded</Empty> : (
              <ul className="space-y-3">
                {pat.allergies.map((a, i) => (
                  <li key={i} className="rounded-xl bg-[#FDECEC] p-3 text-sm">
                    <div className="font-semibold text-[#9B1C1C]">{a.allergen}</div>
                    <div className="text-[#7F1D1D]">{a.reaction}</div>
                    <div className="mt-1"><Badge tone="bad">{a.severity}</Badge></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Health summary" className="lg:col-span-1">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-[#5B6B7F]">Conditions</dt><dd className="font-medium">{pat.chronicConditions.join(', ') || 'None recorded'}</dd></div>
              <div><dt className="text-[#5B6B7F]">Current medication</dt><dd className="font-medium">{pat.currentMedications.join(', ') || 'None'}</dd></div>
              <div><dt className="text-[#5B6B7F]">Blood group</dt><dd className="font-medium">{pat.bloodGroup} {pat.bloodGroupVerified ? <Badge tone="good">Lab verified</Badge> : <Badge tone="warn">Self-reported</Badge>}</dd></div>
            </dl>
          </Card>
          <Card title="Contact details" className="lg:col-span-1">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-[#5B6B7F]">Phone</dt><dd className="font-medium">{pat.phone}</dd></div>
              <div><dt className="text-[#5B6B7F]">Email</dt><dd className="font-medium">{pat.email}</dd></div>
              <div><dt className="text-[#5B6B7F]">Address</dt><dd className="font-medium">{pat.address}, {pat.city}</dd></div>
            </dl>
          </Card>

          <Card title="Who can see my records" subtitle="You stay in control of sharing." className="lg:col-span-3">
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                ['crossHospitalRecordSharing', 'Other hospitals I visit'],
                ['emergencyBiometricLookup', 'Emergency fingerprint lookup'],
                ['pharmacyPrescriptionAccess', 'Registered pharmacies'],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] p-4 text-sm">
                  <input
                    type="checkbox"
                    checked={pat.consentPreferences[key]}
                    onChange={(e) => { savePatient((p) => { p.consentPreferences[key] = e.target.checked; p.consentPreferences.lastUpdated = new Date().toISOString(); }); show('Sharing preference saved'); }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'records' && (
        <div className="space-y-5">
          <Card title="Visits" subtitle="From every participating hospital, newest first.">
            {encounters.length === 0 ? <Empty>No visits yet</Empty> : (
              <ol className="space-y-4">
                {encounters.map((e) => (
                  <li key={e.id} className="rounded-xl border border-[#E3E8EF] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold">{e.hospitalName}</div>
                      <span className="text-sm text-[#5B6B7F]">{fmtDate(e.createdAt)}</span>
                    </div>
                    <div className="text-sm text-[#5B6B7F]">{e.doctorName} · {e.specialty}</div>
                    <p className="mt-2 text-sm font-medium">{e.chiefComplaint}</p>
                    <p className="mt-1 text-sm text-[#3A4859]">{e.treatmentsProvided}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {e.diagnoses.map((d) => <Badge key={d.code} tone="info">{d.description}</Badge>)}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Card title="Lab results">
            {labs.length === 0 ? <Empty>No lab results</Empty> : (
              <div className="grid gap-4 sm:grid-cols-2">
                {labs.map((l) => (
                  <div key={l.id} className="rounded-xl border border-[#E3E8EF] p-4 text-sm">
                    <div className="flex items-center justify-between"><span className="font-semibold">{l.testName}</span><Badge tone={l.flag === 'Normal' ? 'good' : 'warn'}>{l.flag}</Badge></div>
                    <p className="mt-2">{l.resultSummary}</p>
                    <p className="mt-2 text-xs text-[#5B6B7F]">{l.hospitalName} · {fmtDate(l.recordedAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'care' && (
        <div className="space-y-5">
          <Notice tone="warn">In an emergency, go straight to the nearest emergency room. Do not wait to search.</Notice>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBE8EE] bg-[#EAF5F8] p-4">
            <div><div className="text-sm font-semibold">Sort care by your location</div><div className="text-xs text-[#5B6B7F]">Your location is used only in this session to calculate distance.</div></div>
            <button className={btnGhost} disabled={locating} onClick={() => { if (!navigator.geolocation) return; setLocating(true); navigator.geolocation.getCurrentPosition(({ coords }) => { setMyLocation({ lat: coords.latitude, lng: coords.longitude }); setLocating(false); }, () => setLocating(false), { enableHighAccuracy: true, timeout: 12000 }); }}>{locating ? 'Locating…' : <><LocateFixed className="mr-2 inline h-4 w-4"/>Use my location</>}</button>
            <a href="/emergency" className="text-sm font-semibold text-[#0A6474] hover:underline">Open public emergency directory →</a>
          </div>
          <Card title="What do you need?">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Location">
                <select className={inputCls} value={fState} onChange={(e) => setFState(e.target.value)}>
                  <option value="All">Anywhere</option><option value="Lagos">Lagos</option><option value="Abuja">Abuja</option><option value="Oyo">Ibadan (Oyo)</option><option value="Kano">Kano</option><option value="Enugu">Enugu</option><option value="Rivers">Port Harcourt (Rivers)</option>
                </select>
              </Field>
              <Field label="Specialist">
                <select className={inputCls} value={fSpec} onChange={(e) => setFSpec(e.target.value)}>
                  <option value="All">Any</option><option>Cardiology</option><option value="Emergency Medicine">Emergency</option><option>Neurosurgery</option><option>Nephrology</option><option value="Orthopedic">Orthopaedics</option><option value="Obstetrics">Maternity</option>
                </select>
              </Field>
              <Field label="Equipment">
                <select className={inputCls} value={fEquip} onChange={(e) => setFEquip(e.target.value)}>
                  <option value="All">Any</option><option value="MRI">MRI scanner</option><option value="CT Scanner">CT scanner</option><option value="Ventilator">Ventilator</option><option value="Hemodialysis">Dialysis</option>
                </select>
              </Field>
              <Field label="Bed type">
                <select className={inputCls} value={fBed} onChange={(e) => setFBed(e.target.value)}>
                  <option value="Any">Any</option><option>ICU</option><option>Emergency</option><option>General</option>
                </select>
              </Field>
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            {results.length === 0 && <Empty>No hospitals match. Try fewer filters.</Empty>}
            {results.map(({ h, tier, distanceKm }) => (
              <Card key={h.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{h.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-[#5B6B7F]"><MapPin className="h-3.5 w-3.5" />{h.city}, {h.state} · {distanceKm.toFixed(1)} km</p>
                  </div>
                  {tierBadge[tier]}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-[#F6F8FA] p-3"><div className="text-lg font-semibold">{h.beds.icuAvailable}</div><div className="text-xs text-[#5B6B7F]">ICU beds</div></div>
                  <div className="rounded-xl bg-[#F6F8FA] p-3"><div className="text-lg font-semibold">{h.beds.emergencyAvailable}</div><div className="text-xs text-[#5B6B7F]">Emergency</div></div>
                  <div className="rounded-xl bg-[#F6F8FA] p-3"><div className="text-lg font-semibold">{h.beds.generalAvailable}</div><div className="text-xs text-[#5B6B7F]">General</div></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {h.equipment.map((e) => (
                    <Badge key={e.id} tone={e.status === 'Operational' ? 'good' : e.status === 'Unavailable' ? 'bad' : 'warn'}>{e.name}</Badge>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#EEF2F6] pt-4">
                  <span className="flex items-center gap-1 text-xs text-[#7A889A]"><Clock className="h-3.5 w-3.5" />Updated {fmtDateTime(h.lastResourceUpdate)}</span>
                  <div className="flex gap-2">
                    <a href={`tel:${h.phone}`} className={btnGhost}>Call</a>
                    <button className={btnPrimary} onClick={() => setBooking(h)}>Request visit</button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {booking && (
            <Card title={`Request a visit at ${booking.name}`} action={<button className="text-sm text-[#5B6B7F] cursor-pointer" onClick={() => setBooking(null)}>Cancel</button>}>
              <form onSubmit={book} className="grid gap-4 sm:grid-cols-3">
                <Field label="Preferred date"><input type="date" className={inputCls} value={bookDate} onChange={(e) => setBookDate(e.target.value)} required /></Field>
                <Field label="Reason" className="sm:col-span-2"><input className={inputCls} value={bookReason} onChange={(e) => setBookReason(e.target.value)} placeholder="What is the visit for?" required /></Field>
                <div className="sm:col-span-3"><button className={btnPrimary}>Send request</button></div>
              </form>
            </Card>
          )}

          {appts.length > 0 && (
            <Card title="My requests">
              <ul className="divide-y divide-[#EEF2F6]">
                {appts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                    <span><span className="font-medium">{a.hospitalName}</span> · {a.specialtyRequested} · {fmtDate(a.preferredDate)}</span>
                    <Badge tone="good">{a.status}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {tab === 'prescriptions' && (
        <Card title="My prescriptions" subtitle="Show your patient number or prescription code at any registered pharmacy.">
          {prescriptions.length === 0 ? <Empty>No prescriptions</Empty> : (
            <div className="space-y-4">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="rounded-xl border border-[#E3E8EF] p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><span className="font-mono font-semibold text-[#0E7C8F]">{rx.prescriptionCode}</span> <span className="text-[#5B6B7F]">· {rx.doctorName}, {fmtDate(rx.issuedAt)}</span></div>
                    <Badge tone={rx.status === 'Dispensed' ? 'good' : rx.status === 'Partially Dispensed' ? 'warn' : 'info'}>{rx.status}</Badge>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {rx.items.map((i, k) => (
                      <li key={k} className="flex justify-between gap-3 rounded-lg bg-[#F6F8FA] px-3 py-2">
                        <span><span className="font-medium">{i.medicationName}</span> · {i.dosage}, {i.frequency}, {i.duration}</span>
                        <span className="text-[#5B6B7F]">{i.quantityDispensed}/{i.quantityPrescribed}</span>
                      </li>
                    ))}
                  </ul>
                  {rx.dispensingHistory.length > 0 && <div className="mt-3 border-t border-[#EEF2F6] pt-3"><div className="text-xs font-semibold text-[#3A4859]">Dispensing and batch history</div><ul className="mt-1 space-y-1 text-xs text-[#5B6B7F]">{rx.dispensingHistory.map((entry) => <li key={entry.id}>{entry.quantityDispensed} × {entry.medicationName} · {entry.pharmacyName} · {entry.notes} · {fmtDateTime(entry.dispensedAt)}</li>)}</ul></div>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'emergency' && (
        <div className="space-y-5">
          <Card title="Fingerprint emergency ID" subtitle="Lets doctors identify you if you cannot speak. Treatment never waits for it.">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]"><Fingerprint className="h-5 w-5" /></span>
                <div>
                  <div className="font-medium">{pat.biometricEnrolled ? 'Enabled' : 'Not set up'}</div>
                  {pat.biometricTemplate && <div className="text-sm text-[#5B6B7F]">{pat.biometricTemplate.fingerPosition} · set up {fmtDate(pat.biometricTemplate.enrolledAt)}</div>}
                </div>
              </div>
              <div className="flex gap-2">
                <button className={btnPrimary} onClick={enroll}>{pat.biometricEnrolled ? 'Re-enrol' : 'Set up'}</button>
                {pat.biometricEnrolled && <button className={btnGhost} onClick={verify}>Test</button>}
              </div>
            </div>
            {verifyMsg && <div className="mt-3"><Notice tone="good">{verifyMsg}</Notice></div>}
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Emergency fund" value={naira(reserve.availableBalanceNaira)} tone="text-[#0F7A55]" hint={`Goal ${naira(reserve.savingsTargetNaira)}`} />
            <Stat label="Waiting for your approval" value={naira(reserve.pendingPaymentsNaira)} />
            <Stat label="Paid to hospitals" value={naira(reserve.completedPaymentsNaira)} />
          </div>

          <Card title="Emergency fund" subtitle={`Held by ${reserve.licensedPartnerName}. ALL-Med Connect never holds your money.`}>
            <form onSubmit={topUp} className="flex flex-wrap items-end gap-3">
              <Field label="Add money (₦)"><input type="number" className={inputCls} value={fund} onChange={(e) => setFund(e.target.value)} /></Field>
              <button className={btnPrimary}>Add to fund</button>
            </form>
            <ul className="mt-5 divide-y divide-[#EEF2F6]">
              {reserve.transactions.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="font-medium">{t.type === 'Deposit' ? 'Deposit' : t.hospitalName || 'Hospital payment'}</div>
                    <div className="text-[#5B6B7F]">{t.description} · {fmtDate(t.createdAt)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{naira(t.amountNaira)}</span>
                    {t.status === 'Pending Authorization'
                      ? <button className={btnPrimary} onClick={() => approve(t.id)}>Approve</button>
                      : <Badge tone="good">{t.status === 'Completed' ? 'Done' : 'Paid'}</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Emergency contacts" subtitle="Only people marked as having legal authority can consent to procedures on your behalf.">
            <ul className="divide-y divide-[#EEF2F6]">
              {pat.designatedContacts.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div><div className="font-medium">{x.name} <span className="font-normal text-[#5B6B7F]">· {x.relationship}</span></div><div className="text-[#5B6B7F]">{x.phone}</div></div>
                  <div className="flex gap-2"><Badge tone="info">{x.category}</Badge>{x.hasLegalConsentAuthority && <Badge tone="good">Can consent</Badge>}</div>
                </li>
              ))}
            </ul>
            <form onSubmit={addContact} className="mt-5 grid gap-3 border-t border-[#EEF2F6] pt-5 sm:grid-cols-4">
              <Field label="Name"><input className={inputCls} required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
              <Field label="Phone"><input className={inputCls} required value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></Field>
              <Field label="Relationship"><input className={inputCls} required value={c.rel} onChange={(e) => setC({ ...c, rel: e.target.value })} /></Field>
              <Field label="Role">
                <select className={inputCls} value={c.type} onChange={(e) => setC({ ...c, type: e.target.value as DesignatedContact['category'] })}>
                  <option>Next of Kin</option><option>Emergency Contact</option><option>Parent or Guardian</option><option>Legally Authorized Representative</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" checked={c.legal} onChange={(e) => setC({ ...c, legal: e.target.checked })} /> Has legal authority to consent for me</label>
              <div><button className={btnPrimary}>Add contact</button></div>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
