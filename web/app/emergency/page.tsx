'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, LocateFixed, MapPin, Phone, Navigation, Clock3, Siren } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import { NIHMSService, HospitalFacility } from '../../lib/services/nihmsService';

type Position = { lat: number; lng: number };
const distance = (a: Position, b: Position) => {
  const rad = (n: number) => (n * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

export default function EmergencyHospitalsPage() {
  const [position, setPosition] = useState<Position | null>(null);
  const [locationState, setLocationState] = useState<'idle' | 'loading' | 'denied'>('idle');
  const hospitals = useMemo(() => {
    const list = NIHMSService.getHospitals().filter((hospital) => hospital.verificationStatus === 'Verified');
    return list.map((hospital) => ({ ...hospital, distanceKm: position ? distance(position, hospital.coordinates) : undefined }))
      .sort((a, b) => position ? (a.distanceKm || 0) - (b.distanceKm || 0) : a.name.localeCompare(b.name));
  }, [position]);

  const locate = () => {
    if (!navigator.geolocation) { setLocationState('denied'); return; }
    setLocationState('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPosition({ lat: coords.latitude, lng: coords.longitude }); setLocationState('idle'); },
      () => setLocationState('denied'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  return <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D]">
    <PublicNavbar />
    <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
      <a href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#5B6B7F] hover:text-[#0E7C8F]"><ArrowLeft className="h-4 w-4"/> Home</a>
      <section className="overflow-hidden rounded-3xl bg-[#0B1E33] p-6 text-white sm:p-9">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#B7F3EA]"><Siren className="h-4 w-4"/> Public emergency directory</span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Find a nearby hospital</h1>
            <p className="mt-3 text-sm leading-6 text-[#C4D1DF]">See verified hospitals, call their emergency desk, or get directions. You can use this page without signing in.</p>
          </div>
          <button onClick={locate} disabled={locationState === 'loading'} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#5EEAD4] px-4 py-3 text-sm font-semibold text-[#082B31] hover:bg-[#99F6E4] disabled:opacity-60"><LocateFixed className="h-4 w-4"/>{locationState === 'loading' ? 'Finding location…' : position ? 'Refresh my location' : 'Use my location'}</button>
        </div>
        {locationState === 'denied' && <p className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-sm text-[#FDE68A]">Location was unavailable. Showing the verified hospital directory; allow location access to sort by distance.</p>}
        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[#B7C6D6]"><Clock3 className="mt-0.5 h-4 w-4 shrink-0"/> Call before travelling to confirm the hospital can receive you. In an immediate life-threatening emergency, contact local emergency services.</p>
      </section>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div><h2 className="text-xl font-semibold">{position ? 'Nearest verified hospitals' : 'Verified hospitals'}</h2><p className="mt-1 text-sm text-[#5B6B7F]">{position ? 'Sorted by straight-line distance from your current location.' : 'Enable location to sort this list by distance.'}</p></div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0A6474] ring-1 ring-[#CBE8EE]">{hospitals.length} facilities</span>
      </div>
      <div className="mt-4 grid gap-4">
        {hospitals.map((hospital) => <HospitalCard key={hospital.id} hospital={hospital} />)}
        {!hospitals.length && <p className="rounded-xl border border-[#E3E8EF] bg-white p-6 text-sm text-[#5B6B7F]">No verified hospitals are listed yet.</p>}
      </div>
    </main>
    <PublicFooter />
  </div>;
}

function HospitalCard({ hospital }: { hospital: HospitalFacility }) {
  const maps = `https://www.google.com/maps/dir/?api=1&destination=${hospital.coordinates.lat},${hospital.coordinates.lng}`;
  return <article className="rounded-2xl border border-[#E3E8EF] bg-white p-5 sm:p-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{hospital.name}</h3><span className="rounded-full bg-[#E6F5EF] px-2.5 py-1 text-[11px] font-semibold text-[#16734F]">Verified</span></div>
        <p className="mt-2 flex items-start gap-2 text-sm text-[#5B6B7F]"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0E7C8F]"/>{hospital.address}, {hospital.city}, {hospital.state}</p>
        {hospital.distanceKm != null && <p className="mt-2 text-sm font-semibold text-[#0A6474]">{hospital.distanceKm < 10 ? hospital.distanceKm.toFixed(1) : Math.round(hospital.distanceKm)} km away</p>}
        <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[#5B6B7F]">Emergency desk</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:self-start">
        <a href={`tel:${hospital.emergencyPhone || hospital.phone}`} className="inline-flex items-center gap-2 rounded-lg bg-[#C8323A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A9222B]"><Phone className="h-4 w-4"/>Call emergency</a>
        <a href={maps} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#D5DCE5] px-4 py-2.5 text-sm font-semibold text-[#25364A] hover:bg-[#F6F8FA]"><Navigation className="h-4 w-4"/>Directions</a>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#EEF2F6] pt-4 text-sm">
      <a href={`tel:${hospital.phone}`} className="text-[#0A6474] hover:underline">Main: {hospital.phone}</a>
      {hospital.email && <a href={`mailto:${hospital.email}`} className="text-[#0A6474] hover:underline">{hospital.email}</a>}
    </div>
  </article>;
}
