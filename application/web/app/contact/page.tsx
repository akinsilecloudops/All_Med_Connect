'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { Field, inputCls, btnPrimary, btnGhost } from '../components/ui';
import { NIHMSService } from '../../lib/services/nihmsService';

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [org, setOrg] = useState('');
  const [license, setLicense] = useState('');
  const [city, setCity] = useState('Lagos');
  const [phone, setPhone] = useState('+234 803 000 0000');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locationError, setLocationError] = useState('');
  const [kind, setKind] = useState<'Hospital' | 'Pharmacy' | 'Doctor' | 'Financial partner'>('Hospital');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (kind === 'Hospital') {
      NIHMSService.registerHospitalApplication({
        name: org.trim(),
        ownershipType: 'Private Specialist',
        licenseNumber: license.trim(),
        state: city,
        city,
        address: city,
        phone,
        emergencyPhone: phone,
        email: email.trim(),
        specialties: ['General Medicine', 'Emergency Medicine'],
        coordinates: { lat: Number(latitude), lng: Number(longitude) },
      });
    } else if (kind === 'Pharmacy') {
      const list = NIHMSService.getPharmacies();
      list.push({
        id: `pharm-${Date.now()}`,
        pharmacyCode: `NIHMS-PHARM-${list.length + 1}`,
        name: org.trim(),
        pcnRegistrationNumber: license.trim(),
        superintendentPharmacist: name.trim(),
        pharmacistLicense: license.trim(),
        verificationStatus: 'Pending Verification',
        city,
        state: city,
        address: city,
        phone,
      });
      NIHMSService.savePharmacies(list);
    } else if (kind === 'Doctor') {
      const list = NIHMSService.getProfessionals();
      list.push({
        id: `doc-${Date.now()}`,
        fullName: name.trim(),
        email: email.trim(),
        phone,
        role: 'Doctor',
        specialty: 'General Medicine',
        mdcnLicenseNumber: license.trim(),
        verificationStatus: 'Pending Verification',
        hospitalId: 'hosp-lag-01',
        hospitalName: org.trim(),
        mfaEnabled: true,
      });
      NIHMSService.saveProfessionals(list);
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
      <PublicNavbar />
      <main className="mx-auto max-w-xl px-5 py-14">
        <h1 className="text-3xl font-semibold tracking-tight">Partner with us</h1>
        <p className="mt-2 text-[#5B6B7F]">
          Hospitals, pharmacies and clinicians can join the network. Tell us about your organisation and we will verify
          your licence and get you set up.
        </p>

        <div className="mt-8 rounded-2xl border border-[#E3E8EF] bg-white p-6">
          {sent ? (
            <div className="space-y-4 py-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F7A55]" />
              <h2 className="text-lg font-semibold">Thank you{name ? `, ${name.split(' ')[0]}` : ''}</h2>
              <p className="text-sm text-[#5B6B7F]">
                Your registration for <strong>{org}</strong> is now pending verification in the Platform Admin workspace.
              </p>
              <div className="flex justify-center gap-3">
                <Link href="/dashboard/admin" className={btnPrimary}>View in Platform Admin</Link>
                <button className={btnGhost} onClick={() => setSent(false)}>Send another</button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Field label="I am registering a">
                <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as any)}>
                  <option value="Hospital">Hospital</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Financial partner">Financial partner</option>
                </select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Your name">
                  <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
                </Field>
                <Field label="Work email">
                  <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
                </Field>
              </div>
              <Field label="Organisation / Facility name">
                <input
                  className={inputCls}
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  placeholder="Hospital, pharmacy or clinic name"
                  required
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Licence number">
                  <input
                    className={inputCls}
                    value={license}
                    onChange={(e) => setLicense(e.target.value)}
                    placeholder="HEFAMAA, MDCN or PCN number"
                    required
                  />
                </Field>
                <Field label="City / State">
                  <input className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} required />
                </Field>
              </div>
              <Field label="Phone">
                <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </Field>
              {kind === 'Hospital' && <div className="rounded-xl border border-[#CBE8EE] bg-[#EAF5F8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><div className="text-sm font-semibold">Hospital location</div><div className="text-xs text-[#5B6B7F]">Pin the facility location so nearby patients can find it.</div></div>
                  <button type="button" className={btnGhost} onClick={() => { setLocationError(''); if (!navigator.geolocation) { setLocationError('Location is not supported by this browser. Enter coordinates below.'); return; } navigator.geolocation.getCurrentPosition(({ coords }) => { setLatitude(coords.latitude.toFixed(6)); setLongitude(coords.longitude.toFixed(6)); }, () => setLocationError('Could not access your location. Enter the facility coordinates manually.'), { enableHighAccuracy: true, timeout: 12000 }); }}><span className="mr-2">⌖</span>Use current location</button>
                </div>
                {locationError && <p className="mt-2 text-xs text-[#A9222B]">{locationError}</p>}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Latitude"><input type="number" step="any" min="-90" max="90" className={inputCls} value={latitude} onChange={(e) => setLatitude(e.target.value)} required={kind === 'Hospital'} placeholder="e.g. 6.5244" /></Field>
                  <Field label="Longitude"><input type="number" step="any" min="-180" max="180" className={inputCls} value={longitude} onChange={(e) => setLongitude(e.target.value)} required={kind === 'Hospital'} placeholder="e.g. 3.3792" /></Field>
                </div>
              </div>}
              <button type="submit" className={`${btnPrimary} w-full`}>Submit registration</button>
            </form>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
