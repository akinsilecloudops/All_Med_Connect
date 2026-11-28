'use client';

import { useState, useEffect, useMemo } from 'react';
import { NIHMSService, NIHMSPatient, EmergencyCommunicationLog, LongitudinalEncounter } from '../../../lib/services/nihmsService';
import { Card, Badge, Field, Tabs, PageHeader, Empty, Notice, useToast, inputCls, btnPrimary, btnGhost, btnDanger, fmtDate, fmtDateTime, naira } from '../../components/ui';
import { Search, Fingerprint } from 'lucide-react';

type Tab = 'patients' | 'consult' | 'emergency' | 'family';

export default function DoctorPortal() {
  const [tab, setTab] = useState<Tab>('patients');
  const [tick, setTick] = useState(0);
  const [toast, show] = useToast();
  const [docId, setDocId] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('nihms_active_doctor_id') || 'doc-1' : 'doc-1'));
  const [selId, setSelId] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('nihms_active_patient_id') || 'pat-001' : 'pat-001'));
  const [q, setQ] = useState('');

  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener('nihms_data_updated', f);
    return () => window.removeEventListener('nihms_data_updated', f);
  }, []);

  const doctors = useMemo(() => NIHMSService.getProfessionals().filter((d) => d.verificationStatus === 'Verified'), [tick]);
  const doc = doctors.find((d) => d.id === docId) || doctors[0];
  const patients = NIHMSService.getPatients();
  const pat: NIHMSPatient | undefined = patients.find((p) => p.id === selId) || patients[0];

  // Consultation
  const [enc, setEnc] = useState({ type: 'Outpatient Consultation' as LongitudinalEncounter['encounterType'], complaint: '', notes: '', code: '', diag: '', treatment: '', bp: '', hr: '', followUp: '' });
  const [rx, setRx] = useState({ drug: '', dosage: '', freq: 'Twice daily', duration: '7 days', qty: '14', instr: '' });

  // Emergency
  const [reason, setReason] = useState('Unconscious patient in emergency room. Treatment already started.');
  const [probe, setProbe] = useState('pat-001');
  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<NIHMSPatient | null>(null);
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState('');

  // Family
  const [contactId, setContactId] = useState('');
  const [comm, setComm] = useState({ purpose: 'Emergency Arrival Notification' as EmergencyCommunicationLog['purpose'], channel: 'SMS' as EmergencyCommunicationLog['channel'], msg: '' });
  const [pay, setPay] = useState({ amount: '', desc: '' });

  if (!doc || !pat) return null;
  const encounters = NIHMSService.getEncounters(pat.id);
  const crossHospital = pat.primaryHospitalId !== doc.hospitalId;
  const reserve = NIHMSService.getReserve(pat.id);
  const comms = NIHMSService.getEmergencyComms(pat.id);
  const contact = pat.designatedContacts.find((c) => c.id === contactId) || pat.designatedContacts[0];
  const filtered = patients.filter((p) => !q || [p.fullName, p.patientNumber, p.phone].some((v) => v.toLowerCase().includes(q.toLowerCase())));

  const openPatient = (p: NIHMSPatient) => {
    setSelId(p.id);
    setContactId('');
    NIHMSService.logAudit({
      actorId: doc.id, actorName: doc.fullName, actorRole: doc.role, institutionName: doc.hospitalName,
      actionType: p.primaryHospitalId !== doc.hospitalId ? 'CROSS_HOSPITAL_RETRIEVAL' : 'RECORD_VIEW',
      targetPatientNumber: p.patientNumber, targetResource: `Medical record of ${p.fullName}`,
      lawfulBasis: p.consentPreferences.crossHospitalRecordSharing ? 'Patient Consent' : 'Direct Clinical Care',
      isEmergencyOverride: false, summary: `${doc.fullName} opened the record of ${p.fullName}`,
    });
  };

  const saveEncounter = (e: React.FormEvent) => {
    e.preventDefault();
    NIHMSService.addEncounter({
      patientId: pat.id, patientNumber: pat.patientNumber, patientName: pat.fullName,
      hospitalId: doc.hospitalId, hospitalName: doc.hospitalName, doctorId: doc.id, doctorName: doc.fullName,
      doctorMDCN: doc.mdcnLicenseNumber, specialty: doc.specialty, encounterType: enc.type,
      chiefComplaint: enc.complaint, clinicalNotes: enc.notes,
      diagnoses: [{ code: enc.code || '—', description: enc.diag }], treatmentsProvided: enc.treatment,
      vitals: enc.bp ? { bp: enc.bp, heartRate: parseInt(enc.hr, 10) || 0, temperature: 36.7, spo2: 98, respiratoryRate: 16 } : undefined,
      followUpDate: enc.followUp || undefined, isEmergencyAccess: enc.type === 'Emergency Admission',
    });
    setEnc({ ...enc, complaint: '', notes: '', code: '', diag: '', treatment: '', bp: '', hr: '', followUp: '' });
    show(`Consultation saved to ${pat.fullName}’s record`);
  };

  const issueRx = (e: React.FormEvent) => {
    e.preventDefault();
    const r = NIHMSService.createPrescription({
      patientId: pat.id, patientNumber: pat.patientNumber, patientName: pat.fullName, hospitalId: doc.hospitalId,
      hospitalName: doc.hospitalName, doctorId: doc.id, doctorName: doc.fullName, doctorMDCN: doc.mdcnLicenseNumber,
      items: [{ medicationName: rx.drug, dosage: rx.dosage, frequency: rx.freq, duration: rx.duration, quantityPrescribed: parseInt(rx.qty, 10) || 1, quantityDispensed: 0, instructions: rx.instr }],
    });
    setRx({ ...rx, drug: '', dosage: '', instr: '' });
    show(`Prescription ${r.prescriptionCode} issued`);
  };

  const scan = () => {
    setScanning(true);
    setFound(null);
    setFailed(false);
    setTimeout(() => {
      setScanning(false);
      const base = { performedById: doc.id, performedByName: doc.fullName, performedByRole: doc.role, hospitalId: doc.hospitalId, hospitalName: doc.hospitalName, emergencyReason: reason, reviewedByAdmin: false };
      if (probe === 'NONE') {
        NIHMSService.logBiometricAttempt({ ...base, mode: '1:N Emergency Identification', outcome: 'No Match' });
        setFailed(true);
        return;
      }
      const m = patients.find((p) => p.id === probe)!;
      NIHMSService.logBiometricAttempt({ ...base, mode: '1:N Emergency Identification', matchedPatientId: m.id, matchedPatientNumber: m.patientNumber, matchedPatientName: m.fullName, confidenceScore: 99.4, outcome: 'Match Confirmed' });
      setFound(m);
      setSelId(m.id);
    }, 700);
  };

  const manualId = (e: React.FormEvent) => {
    e.preventDefault();
    const s = manual.toLowerCase();
    const m = patients.find((p) => [p.patientNumber, p.phone, p.fullName].some((v) => v.toLowerCase().includes(s)));
    if (!m) return show('No patient found');
    NIHMSService.logBiometricAttempt({ mode: 'Alternative Fallback ID', performedById: doc.id, performedByName: doc.fullName, performedByRole: doc.role, hospitalId: doc.hospitalId, hospitalName: doc.hospitalName, matchedPatientId: m.id, matchedPatientNumber: m.patientNumber, matchedPatientName: m.fullName, outcome: 'Fallback Used', emergencyReason: reason, reviewedByAdmin: false });
    setFound(m);
    setSelId(m.id);
    setFailed(false);
  };

  const sendComm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact) return;
    const needsLegal = comm.purpose === 'Legal Consent Request' && !contact.hasLegalConsentAuthority;
    NIHMSService.addEmergencyComm({
      patientId: pat.id, patientNumber: pat.patientNumber, patientName: pat.fullName, hospitalId: doc.hospitalId, hospitalName: doc.hospitalName,
      initiatedBy: doc.fullName, contactId: contact.id, contactName: contact.name, contactCategory: contact.category, contactPhone: contact.phone,
      channel: comm.channel, purpose: comm.purpose, messageSummary: comm.msg || comm.purpose, deliveryStatus: 'Delivered',
      responseStatus: needsLegal ? 'Proceeded Under Emergency Doctrine' : 'Awaiting Response',
      consentDecisionNotes: needsLegal ? 'This contact cannot legally consent. Necessary emergency care continued without delay.' : undefined,
    });
    setComm({ ...comm, msg: '' });
    show(`Message sent to ${contact.name}`);
  };

  const requestPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseInt(pay.amount, 10);
    if (!amt) return;
    const ref = `FIN-REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    NIHMSService.saveReserve(pat.id, {
      ...reserve, pendingPaymentsNaira: reserve.pendingPaymentsNaira + amt,
      transactions: [{ id: `tx-${Date.now()}`, reference: ref, patientId: pat.id, type: 'Hospital Payment Request', amountNaira: amt, status: 'Pending Authorization', financialPartner: reserve.licensedPartnerName, hospitalName: doc.hospitalName, authorizedBy: 'Awaiting patient or representative', description: pay.desc, createdAt: new Date().toISOString() }, ...reserve.transactions],
    });
    setPay({ amount: '', desc: '' });
    show(`Payment request ${ref} sent for approval`);
  };

  const PatientBar = () => (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E9F5F8] px-4 py-3 text-sm">
      <span>Patient: <b>{pat.fullName}</b> <span className="font-mono text-[#5B6B7F]">{pat.patientNumber}</span></span>
      {pat.allergies.length > 0 && <Badge tone="bad">Allergy: {pat.allergies.map((a) => a.allergen).join(', ')}</Badge>}
    </div>
  );

  return (
    <>
      {toast}
      <PageHeader
        title={doc.fullName}
        subtitle={`${doc.specialty} · ${doc.hospitalName} · ${doc.mdcnLicenseNumber}`}
        right={
          <select className={`${inputCls} w-auto`} value={doc.id} onChange={(e) => setDocId(e.target.value)}>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.fullName} — {d.hospitalName.split(',')[0]}</option>)}
          </select>
        }
      />

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'patients', label: 'Patients' }, { id: 'consult', label: 'Consultation' },
        { id: 'emergency', label: 'Emergency ID' }, { id: 'family', label: 'Family & payment' },
      ]} />

      {tab === 'patients' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Find a patient" className="lg:col-span-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B5]" />
              <input className={`${inputCls} pl-9`} placeholder="Name, number or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <ul className="mt-3 space-y-2">
              {filtered.map((p) => (
                <li key={p.id}>
                  <button onClick={() => openPatient(p)} className={`w-full rounded-xl border px-4 py-3 text-left text-sm cursor-pointer ${p.id === pat.id ? 'border-[#0E7C8F] bg-[#E9F5F8]' : 'border-[#E3E8EF] hover:bg-[#F6F8FA]'}`}>
                    <div className="font-medium">{p.fullName}</div>
                    <div className="font-mono text-xs text-[#5B6B7F]">{p.patientNumber}</div>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-5 lg:col-span-2">
            {crossHospital && <Notice>This patient’s record started at another hospital. You can see it because the patient allows sharing, and this access is logged.</Notice>}
            <Card title={pat.fullName} subtitle={`${pat.gender} · born ${fmtDate(pat.dob)} · blood group ${pat.bloodGroup} · genotype ${pat.genotype}`}
              action={<button className={btnPrimary} onClick={() => setTab('consult')}>New consultation</button>}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#FDECEC] p-4 text-sm">
                  <div className="mb-1 font-semibold text-[#9B1C1C]">Allergies</div>
                  {pat.allergies.length ? pat.allergies.map((a, i) => <div key={i} className="text-[#7F1D1D]">{a.allergen} — {a.severity}</div>) : 'None recorded'}
                </div>
                <div className="rounded-xl bg-[#F6F8FA] p-4 text-sm">
                  <div className="mb-1 font-semibold">Conditions & medicines</div>
                  <div>{pat.chronicConditions.join(', ') || 'None recorded'}</div>
                  <div className="text-[#5B6B7F]">{pat.currentMedications.join(', ')}</div>
                </div>
              </div>
            </Card>
            <Card title="History">
              {encounters.length === 0 ? <Empty>No visits recorded</Empty> : (
                <ol className="space-y-3">
                  {encounters.map((e) => (
                    <li key={e.id} className="rounded-xl border border-[#E3E8EF] p-4 text-sm">
                      <div className="flex flex-wrap justify-between gap-2"><b>{e.hospitalName}</b><span className="text-[#5B6B7F]">{fmtDate(e.createdAt)}</span></div>
                      <div className="text-[#5B6B7F]">{e.doctorName} · {e.specialty}</div>
                      <p className="mt-2 font-medium">{e.chiefComplaint}</p>
                      <p className="text-[#3A4859]">{e.clinicalNotes}</p>
                      <div className="mt-2 flex flex-wrap gap-2">{e.diagnoses.map((d) => <Badge key={d.code + d.description} tone="info">{d.code} {d.description}</Badge>)}</div>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'consult' && (
        <div className="space-y-5">
          <PatientBar />
          <div className="grid gap-5 lg:grid-cols-5">
            <Card title="Consultation note" className="lg:col-span-3">
              <form onSubmit={saveEncounter} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Type">
                    <select className={inputCls} value={enc.type} onChange={(e) => setEnc({ ...enc, type: e.target.value as LongitudinalEncounter['encounterType'] })}>
                      {['Outpatient Consultation', 'Emergency Admission', 'Inpatient Admission', 'Follow-up', 'Referral'].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="Follow-up date"><input type="date" className={inputCls} value={enc.followUp} onChange={(e) => setEnc({ ...enc, followUp: e.target.value })} /></Field>
                  <Field label="Blood pressure"><input className={inputCls} placeholder="120/80" value={enc.bp} onChange={(e) => setEnc({ ...enc, bp: e.target.value })} /></Field>
                  <Field label="Heart rate"><input className={inputCls} placeholder="72" value={enc.hr} onChange={(e) => setEnc({ ...enc, hr: e.target.value })} /></Field>
                </div>
                <Field label="Main complaint"><input className={inputCls} required value={enc.complaint} onChange={(e) => setEnc({ ...enc, complaint: e.target.value })} /></Field>
                <Field label="Examination notes"><textarea rows={3} className={inputCls} required value={enc.notes} onChange={(e) => setEnc({ ...enc, notes: e.target.value })} /></Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Diagnosis code"><input className={inputCls} placeholder="I10" value={enc.code} onChange={(e) => setEnc({ ...enc, code: e.target.value })} /></Field>
                  <Field label="Diagnosis" className="sm:col-span-2"><input className={inputCls} required value={enc.diag} onChange={(e) => setEnc({ ...enc, diag: e.target.value })} /></Field>
                </div>
                <Field label="Treatment plan"><input className={inputCls} required value={enc.treatment} onChange={(e) => setEnc({ ...enc, treatment: e.target.value })} /></Field>
                <button className={btnPrimary}>Save to record</button>
              </form>
            </Card>

            <Card title="Prescription" subtitle="Pharmacies can look this up straight away." className="lg:col-span-2">
              <form onSubmit={issueRx} className="space-y-4">
                <Field label="Medicine"><input className={inputCls} required value={rx.drug} onChange={(e) => setRx({ ...rx, drug: e.target.value })} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Dose"><input className={inputCls} required value={rx.dosage} onChange={(e) => setRx({ ...rx, dosage: e.target.value })} /></Field>
                  <Field label="How often"><input className={inputCls} required value={rx.freq} onChange={(e) => setRx({ ...rx, freq: e.target.value })} /></Field>
                  <Field label="For how long"><input className={inputCls} required value={rx.duration} onChange={(e) => setRx({ ...rx, duration: e.target.value })} /></Field>
                  <Field label="Quantity"><input type="number" min={1} className={inputCls} required value={rx.qty} onChange={(e) => setRx({ ...rx, qty: e.target.value })} /></Field>
                </div>
                <Field label="Instructions"><input className={inputCls} value={rx.instr} onChange={(e) => setRx({ ...rx, instr: e.target.value })} /></Field>
                <button className={btnPrimary}>Issue prescription</button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tab === 'emergency' && (
        <div className="space-y-5">
          <Notice tone="bad"><b>Start treatment first.</b> Never wait for fingerprint identification before giving emergency care.</Notice>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Identify an unconscious patient">
              <div className="space-y-4">
                <Field label="Why is this lookup needed?"><input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                <Field label="Simulated fingerprint">
                  <select className={inputCls} value={probe} onChange={(e) => setProbe(e.target.value)}>
                    {patients.filter((p) => p.biometricEnrolled).map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                    <option value="NONE">Unreadable fingerprint</option>
                  </select>
                </Field>
                <button className={btnDanger} onClick={scan} disabled={scanning}><Fingerprint className="h-4 w-4" />{scanning ? 'Searching…' : 'Scan fingerprint'}</button>
                {failed && (
                  <form onSubmit={manualId} className="space-y-3 rounded-xl bg-[#FEF6E3] p-4">
                    <div className="text-sm font-medium text-[#7A5200]">No match. Identify another way while care continues.</div>
                    <input className={inputCls} placeholder="Patient number, phone or name" value={manual} onChange={(e) => setManual(e.target.value)} required />
                    <button className={btnGhost}>Look up</button>
                  </form>
                )}
              </div>
            </Card>

            <Card title="Emergency summary">
              {found ? (
                <div className="space-y-4 text-sm">
                  <div className="rounded-xl bg-[#E6F6EE] p-4"><div className="font-semibold text-[#0F6B4A]">{found.fullName}</div><div className="font-mono text-xs text-[#0F6B4A]">{found.patientNumber}</div></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#FDECEC] p-3"><div className="text-xs font-medium text-[#9B1C1C]">Allergies</div>{found.allergies.map((a, i) => <div key={i} className="font-medium text-[#7F1D1D]">{a.allergen}</div>)}</div>
                    <div className="rounded-xl bg-[#F6F8FA] p-3"><div className="text-xs font-medium text-[#5B6B7F]">Blood group</div><div className="text-xl font-semibold">{found.bloodGroup}</div></div>
                  </div>
                  <div>
                    <div className="mb-1 font-medium">Contacts</div>
                    {found.designatedContacts.map((c) => <div key={c.id} className="flex justify-between py-1"><span>{c.name} · {c.phone}</span><Badge tone={c.hasLegalConsentAuthority ? 'good' : 'neutral'}>{c.category}</Badge></div>)}
                  </div>
                  <div className="flex gap-2"><button className={btnPrimary} onClick={() => setTab('family')}>Notify family</button><button className={btnGhost} onClick={() => { setEnc({ ...enc, type: 'Emergency Admission' }); setTab('consult'); }}>Document care</button></div>
                </div>
              ) : <Empty>Scan a fingerprint to see allergies, blood group and contacts.</Empty>}
            </Card>
          </div>
          <Card title="Recent lookups">
            <ul className="divide-y divide-[#EEF2F6]">
              {NIHMSService.getBiometricLogs().slice(0, 5).map((b) => (
                <li key={b.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{b.outcome}{b.matchedPatientName ? ` · ${b.matchedPatientName}` : ''} · {b.performedByName}</span><span className="text-[#5B6B7F]">{fmtDateTime(b.timestamp)}</span></li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'family' && (
        <div className="space-y-5">
          <PatientBar />
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Contact family" subtitle="Only a legal representative can consent to procedures. Care is never delayed waiting for a reply.">
              <form onSubmit={sendComm} className="space-y-4">
                <Field label="Who">
                  <select className={inputCls} value={contact?.id || ''} onChange={(e) => setContactId(e.target.value)}>
                    {pat.designatedContacts.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.category}</option>)}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Reason">
                    <select className={inputCls} value={comm.purpose} onChange={(e) => setComm({ ...comm, purpose: e.target.value as EmergencyCommunicationLog['purpose'] })}>
                      <option value="Emergency Arrival Notification">Patient has arrived</option><option value="Legal Consent Request">Need consent</option><option value="Medical History Request">Need medical history</option>
                    </select>
                  </Field>
                  <Field label="Send by">
                    <select className={inputCls} value={comm.channel} onChange={(e) => setComm({ ...comm, channel: e.target.value as EmergencyCommunicationLog['channel'] })}>
                      <option>SMS</option><option value="Voice Call">Phone call</option><option value="In-App Push">App message</option><option>Email</option>
                    </select>
                  </Field>
                </div>
                <Field label="Message"><textarea rows={3} className={inputCls} value={comm.msg} onChange={(e) => setComm({ ...comm, msg: e.target.value })} /></Field>
                <button className={btnPrimary}>Send</button>
              </form>
            </Card>

            <Card title="Request payment from emergency fund" subtitle={`Available: ${naira(reserve.availableBalanceNaira)}. Care is never conditional on this fund.`}>
              <form onSubmit={requestPayment} className="space-y-4">
                <Field label="Amount (₦)"><input type="number" className={inputCls} required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                <Field label="For"><input className={inputCls} required value={pay.desc} onChange={(e) => setPay({ ...pay, desc: e.target.value })} /></Field>
                <button className={btnPrimary}>Send for approval</button>
              </form>
            </Card>
          </div>

          <Card title="Messages sent">
            {comms.length === 0 ? <Empty>No messages yet</Empty> : (
              <ul className="divide-y divide-[#EEF2F6]">
                {comms.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="font-medium">{c.purpose} → {c.contactName}</div>
                      <div className="text-[#5B6B7F]">{c.channel} · {c.deliveryStatus} · {fmtDateTime(c.createdAt)}</div>
                      {c.consentDecisionNotes && <div className="mt-1 text-[#3A4859]">{c.consentDecisionNotes}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={c.responseStatus === 'Consent Granted' ? 'good' : 'neutral'}>{c.responseStatus}</Badge>
                      {c.responseStatus === 'Awaiting Response' && (
                        <button className={btnGhost} onClick={() => { NIHMSService.updateEmergencyCommStatus(c.id, 'Consent Granted', `Consent given by ${c.contactName}.`); show('Consent recorded'); }}>Record consent</button>
                      )}
                    </div>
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
