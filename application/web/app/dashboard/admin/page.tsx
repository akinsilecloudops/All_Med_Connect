'use client';

import { useState, useEffect } from 'react';
import { NIHMSService, HospitalFacility, HealthcareProfessional, RegisteredPharmacy } from '../../../lib/services/nihmsService';
import { Card, Badge, PageHeader, Tabs, Empty, Notice, useToast, btnPrimary, btnGhost, fmtDateTime } from '../../components/ui';

type Tab = 'verify' | 'audit';

export default function AdminPortal() {
  const [tab, setTab] = useState<Tab>('verify');
  const [tick, setTick] = useState(0);
  const [toast, show] = useToast();

  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener('nihms_data_updated', f);
    return () => window.removeEventListener('nihms_data_updated', f);
  }, []);

  const hospitals = NIHMSService.getHospitals();
  const doctors = NIHMSService.getProfessionals();
  const pharmacies = NIHMSService.getPharmacies();
  const bio = NIHMSService.getBiometricLogs();
  const audits = NIHMSService.getSecurityAudits();
  void tick;

  const setHospital = (id: string, s: HospitalFacility['verificationStatus']) => {
    const l = NIHMSService.getHospitals();
    const h = l.find((x) => x.id === id);
    if (!h) return;
    h.verificationStatus = s;
    NIHMSService.saveHospitals(l);
    NIHMSService.logAudit({ actorId: 'admin', actorName: 'Platform admin', actorRole: 'PlatformAdmin', institutionName: 'NIHMS', actionType: 'INSTITUTION_VERIFIED', targetResource: h.name, lawfulBasis: 'Platform Governance', isEmergencyOverride: false, summary: `${h.name} set to ${s}` });
    show(`${h.name}: ${s}`);
  };
  const setDoctor = (id: string, s: HealthcareProfessional['verificationStatus']) => {
    const l = NIHMSService.getProfessionals();
    const d = l.find((x) => x.id === id);
    if (!d) return;
    d.verificationStatus = s;
    NIHMSService.saveProfessionals(l);
    show(`${d.fullName}: ${s}`);
  };
  const setPharmacy = (id: string, s: RegisteredPharmacy['verificationStatus']) => {
    const l = NIHMSService.getPharmacies();
    const p = l.find((x) => x.id === id);
    if (!p) return;
    p.verificationStatus = s;
    NIHMSService.savePharmacies(l);
    show(`${p.name}: ${s}`);
  };
  const review = (id: string) => {
    const l = NIHMSService.getBiometricLogs();
    const x = l.find((b) => b.id === id);
    if (!x) return;
    x.reviewedByAdmin = true;
    localStorage.setItem('nihms_biometric_logs', JSON.stringify(l));
    window.dispatchEvent(new Event('nihms_data_updated'));
    show('Marked as reviewed');
  };

  const Row = ({ title, sub, ok, onApprove, onHold }: { title: string; sub: string; ok: boolean; onApprove: () => void; onHold?: () => void }) => (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
      <div><div className="font-medium">{title}</div><div className="text-[#5B6B7F]">{sub}</div></div>
      <div className="flex items-center gap-2">
        <Badge tone={ok ? 'good' : 'warn'}>{ok ? 'Verified' : 'Pending'}</Badge>
        {!ok && <button className={btnPrimary} onClick={onApprove}>Verify</button>}
        {ok && onHold && <button className={btnGhost} onClick={onHold}>Put on hold</button>}
      </div>
    </li>
  );

  return (
    <>
      {toast}
      <PageHeader title="Platform administration" subtitle="Verify institutions and review sensitive access." />
      <Notice>Admins see verification details and access logs only. Patient clinical notes are never shown here.</Notice>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'verify', label: 'Verification' }, { id: 'audit', label: 'Access review' }]} />

      {tab === 'verify' && (
        <div className="space-y-5">
          <Card title="Hospitals">
            <ul className="divide-y divide-[#EEF2F6]">
              {hospitals.map((h) => (
                <Row key={h.id} title={h.name} sub={`${h.licenseNumber} · ${h.city}, ${h.state}`} ok={h.verificationStatus === 'Verified'}
                  onApprove={() => setHospital(h.id, 'Verified')} onHold={() => setHospital(h.id, 'Under Review')} />
              ))}
            </ul>
          </Card>
          <Card title="Doctors">
            <ul className="divide-y divide-[#EEF2F6]">
              {doctors.map((d) => (
                <Row key={d.id} title={d.fullName} sub={`${d.specialty} · ${d.mdcnLicenseNumber} · ${d.hospitalName}`} ok={d.verificationStatus === 'Verified'} onApprove={() => setDoctor(d.id, 'Verified')} />
              ))}
            </ul>
          </Card>
          <Card title="Pharmacies">
            <ul className="divide-y divide-[#EEF2F6]">
              {pharmacies.map((p) => (
                <Row key={p.id} title={p.name} sub={`${p.pcnRegistrationNumber} · ${p.superintendentPharmacist}`} ok={p.verificationStatus === 'Verified'} onApprove={() => setPharmacy(p.id, 'Verified')} />
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-5">
          <Card title="Emergency fingerprint lookups" subtitle="Each lookup should be reviewed.">
            {bio.length === 0 ? <Empty>Nothing to review</Empty> : (
              <ul className="divide-y divide-[#EEF2F6]">
                {bio.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="font-medium">{b.performedByName} · {b.hospitalName}</div>
                      <div className="text-[#5B6B7F]">{b.mode} · {b.outcome}{b.matchedPatientNumber ? ` · ${b.matchedPatientNumber}` : ''} · {fmtDateTime(b.timestamp)}</div>
                      <div className="text-[#7A889A]">Reason: {b.emergencyReason}</div>
                    </div>
                    {b.reviewedByAdmin ? <Badge tone="good">Reviewed</Badge> : <button className={btnPrimary} onClick={() => review(b.id)}>Mark reviewed</button>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Activity log">
            <ul className="divide-y divide-[#EEF2F6]">
              {audits.slice(0, 15).map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{a.actorName} <span className="font-normal text-[#5B6B7F]">· {a.institutionName}</span></span>
                    <span className="text-xs text-[#7A889A]">{fmtDateTime(a.timestamp)}</span>
                  </div>
                  <div className="text-[#3A4859]">{a.summary}</div>
                  <div className="mt-1"><Badge tone={a.isEmergencyOverride ? 'bad' : 'neutral'}>{a.lawfulBasis}</Badge></div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
