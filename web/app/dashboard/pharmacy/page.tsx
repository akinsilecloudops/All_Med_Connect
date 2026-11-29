'use client';

import { useState, useEffect, useMemo } from 'react';
import { NIHMSService, RegisteredPharmacy, PharmacyMedicineProduct, MedicineVerificationStatus } from '../../../lib/services/nihmsService';
import { Card, Badge, Field, PageHeader, Empty, Notice, useToast, inputCls, btnPrimary, btnGhost, fmtDateTime } from '../../components/ui';
import { Search, PackagePlus, ScanBarcode, ClipboardList, Pill, X, ShieldCheck, AlertTriangle } from 'lucide-react';

type Tab = 'prescriptions' | 'inventory' | 'verify' | 'history';
const badgeTone = (status: MedicineVerificationStatus): 'good' | 'warn' | 'bad' | 'neutral' =>
  status === 'Verified' ? 'good' : status === 'Unverified' ? 'warn' : status === 'Expired' || status === 'Recalled' || status === 'Flagged' ? 'bad' : 'neutral';

export default function PharmacyPortal() {
  const [tick, setTick] = useState(0);
  const [toast, show] = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [tab, setTab] = useState<Tab>('prescriptions');
  const [pharmId, setPharmId] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('nihms_active_pharmacy_id') || 'pharm-01' : 'pharm-01'));
  const [scanCode, setScanCode] = useState('');
  const [scanResult, setScanResult] = useState<ReturnType<typeof NIHMSService.verifyPharmacyMedicineIdentifier> | null>(null);
  const [receiving, setReceiving] = useState(false);
  const [dispensing, setDispensing] = useState<{ rxId: string; medication: string; quantity: number; patient: string } | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [dispenseCode, setDispenseCode] = useState('');
  const [dispenseCheck, setDispenseCheck] = useState<ReturnType<typeof NIHMSService.verifyPharmacyMedicineIdentifier> | null>(null);
  const [form, setForm] = useState({ name: '', brandName: '', genericName: '', strength: '', dosageForm: 'Tablet', productIdentifier: '', barcode: '', registrationNumber: '', manufacturer: '', manufacturerAddress: '', country: 'Nigeria', manufacturerRegistration: '', authorisedContact: '', importerName: '', importCountry: '', importerAuthorisation: '', importDocuments: '', supplier: '', batchNumber: '', manufacturingDate: '', expiryDate: '', productionLocation: '', qcReference: '', quantity: '1', unitCost: '0', reorderThreshold: '10' });

  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener('nihms_data_updated', f);
    return () => window.removeEventListener('nihms_data_updated', f);
  }, []);

  const pharmacies = useMemo(() => NIHMSService.getPharmacies().filter((p) => p.verificationStatus === 'Verified'), [tick]);
  const pharmacy: RegisteredPharmacy | undefined = pharmacies.find((p) => p.id === pharmId) || pharmacies[0];
  const list = useMemo(() => NIHMSService.getPrescriptions().filter((rx) => {
    if (status !== 'All' && rx.status !== status) return false;
    const s = q.toLowerCase();
    return !s || [rx.prescriptionCode, rx.patientNumber, rx.patientName].some((v) => v.toLowerCase().includes(s));
  }), [tick, q, status]);
  const products = pharmacy ? NIHMSService.getPharmacyMedicineProducts(pharmacy.id) : [];
  const batches = pharmacy ? NIHMSService.getPharmacyMedicineBatches(pharmacy.id) : [];
  const events = pharmacy ? NIHMSService.getPharmacyMedicineEvents(pharmacy.id) : [];
  const stockFor = (productId: string) => batches.filter((batch) => batch.productId === productId && batch.status === 'Verified' && new Date(`${batch.expiryDate}T23:59:59`) >= new Date()).reduce((total, batch) => total + batch.quantityRemaining, 0);
  const activeBatch = batches.find((batch) => batch.id === selectedBatchId);
  const activeProduct = activeBatch && products.find((product) => product.id === activeBatch.productId);
  const canCompleteDispense = Boolean(dispenseCheck && dispenseCheck.status === 'Verified' && activeBatch && activeProduct && dispenseCheck.batches.some((batch) => batch.id === activeBatch.id) && dispenseCheck.product?.id === activeProduct.id && activeBatch.quantityRemaining >= (dispensing?.quantity || 0));

  if (!pharmacy) return null;

  const runScan = () => {
    setScanResult(NIHMSService.verifyPharmacyMedicineIdentifier(pharmacy.id, scanCode, pharmacy.superintendentPharmacist));
    setTick((t) => t + 1);
  };

  const openDispensing = (rxId: string, medication: string, quantity: number, patient: string) => {
    const match = products.find((product) => product.name.toLowerCase() === medication.toLowerCase());
    const batch = match && batches.find((row) => row.productId === match.id && row.quantityRemaining > 0);
    setDispensing({ rxId, medication, quantity: Math.min(quantity, batch?.quantityRemaining || 0), patient });
    setSelectedBatchId(batch?.id || '');
    setDispenseCode('');
    setDispenseCheck(null);
  };

  const verifyDispensingBatch = () => {
    const result = NIHMSService.verifyPharmacyMedicineIdentifier(pharmacy.id, dispenseCode, pharmacy.superintendentPharmacist);
    setDispenseCheck(result);
    setTick((t) => t + 1);
  };

  const dispense = () => {
    if (!dispensing || !activeBatch) return;
    try {
      NIHMSService.dispensePrescriptionItem({
        prescriptionId: dispensing.rxId, medicationName: dispensing.medication, quantityToDispense: dispensing.quantity,
        pharmacyId: pharmacy.id, pharmacyName: pharmacy.name, pharmacistName: pharmacy.superintendentPharmacist,
        pcnLicense: pharmacy.pharmacistLicense, batchId: activeBatch.id,
        notes: 'Patient identity and prescription checked.',
      });
      show(`Dispensed ${dispensing.quantity} × ${dispensing.medication} to ${dispensing.patient} from batch ${activeBatch.batchNumber}`);
      setDispensing(null);
      setTick((t) => t + 1);
    } catch (error) {
      show(error instanceof Error ? error.message : 'Dispensing was blocked.');
    }
  };

  const batchAction = (batchId: string, action: 'Returned' | 'Quarantined' | 'Expired' | 'Recalled') => {
    const batch = batches.find((row) => row.id === batchId);
    if (!batch) return;
    let quantityChange = 0;
    if (action === 'Returned') {
      const count = Number(window.prompt(`Units returned to supplier from batch ${batch.batchNumber} (available ${batch.quantityRemaining})`, '1'));
      if (!Number.isInteger(count) || count < 1 || count > batch.quantityRemaining) return;
      quantityChange = -count;
    }
    const details = window.prompt(`Reason for ${action.toLowerCase()} batch ${batch.batchNumber}:`, action === 'Returned' ? 'Returned to supplier' : `${action} recorded by pharmacy`);
    if (!details) return;
    try {
      NIHMSService.recordPharmacyBatchAction({ pharmacyId: pharmacy.id, batchId, actor: pharmacy.superintendentPharmacist, action, quantityChange, details });
      setTick((t) => t + 1);
      show(`Batch ${batch.batchNumber} updated: ${action.toLowerCase()}.`);
    } catch (error) { show(error instanceof Error ? error.message : 'Could not update batch.'); }
  };

  const receiveStock = (e: React.FormEvent) => {
    e.preventDefault();
    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost);
    if (!Number.isInteger(quantity) || quantity < 1) { show('Enter a valid received quantity.'); return; }
    const product: Omit<PharmacyMedicineProduct, 'id' | 'pharmacyId'> = {
      name: form.name.trim(), brandName: form.brandName.trim(), genericName: form.genericName.trim(), strength: form.strength.trim(), dosageForm: form.dosageForm,
      productIdentifier: form.productIdentifier.trim(), barcode: form.barcode.trim(), regulatoryRegistrationNumber: form.registrationNumber.trim(),
      manufacturer: form.manufacturer.trim(), manufacturerAddress: form.manufacturerAddress.trim(), countryOfManufacture: form.country.trim(),
      manufacturingRegistration: form.manufacturerRegistration.trim(), authorisedContact: form.authorisedContact.trim(), importerName: form.importerName.trim(), importCountry: form.importCountry.trim(), importerAuthorisation: form.importerAuthorisation.trim(), importDocuments: form.importDocuments.trim(), supplierName: form.supplier.trim(),
      unitOfMeasure: form.dosageForm.toLowerCase(), reorderThreshold: Number(form.reorderThreshold) || 10, unitCostNaira: unitCost, sellingPriceNaira: unitCost,
    };
    if (new Date(form.expiryDate) <= new Date(form.manufacturingDate)) { show('Expiry date must be after the manufacturing date.'); return; }
    try {
      NIHMSService.receivePharmacyMedicineStock({ pharmacyId: pharmacy.id, product, actor: pharmacy.superintendentPharmacist, batch: {
        batchNumber: form.batchNumber.trim(), manufacturingDate: form.manufacturingDate, expiryDate: form.expiryDate,
        productionLocation: form.productionLocation.trim(), qualityControlReference: form.qcReference.trim(), quantityReceived: quantity,
        supplierName: form.supplier.trim(), unitCostNaira: unitCost,
      } });
    } catch (error) { show(error instanceof Error ? error.message : 'Could not save this stock receipt.'); return; }
    setReceiving(false);
    setForm({ name: '', brandName: '', genericName: '', strength: '', dosageForm: 'Tablet', productIdentifier: '', barcode: '', registrationNumber: '', manufacturer: '', manufacturerAddress: '', country: 'Nigeria', manufacturerRegistration: '', authorisedContact: '', importerName: '', importCountry: '', importerAuthorisation: '', importDocuments: '', supplier: '', batchNumber: '', manufacturingDate: '', expiryDate: '', productionLocation: '', qcReference: '', quantity: '1', unitCost: '0', reorderThreshold: '10' });
    setTick((t) => t + 1);
    show('Stock receipt saved. This new batch is unverified and cannot be dispensed until an authoritative check is available.');
  };

  return <>
    {toast}
    <PageHeader title="Pharmacy & medicine traceability" subtitle={`${pharmacy.name} · ${pharmacy.superintendentPharmacist}`} right={<select className={`${inputCls} w-auto`} value={pharmacy.id} onChange={(e) => setPharmId(e.target.value)}>{pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>} />

    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <Summary label="Products on file" value={products.length} icon={<Pill className="h-5 w-5" />} />
      <Summary label="Verified, in-date units" value={batches.reduce((total, batch) => total + (batch.status === 'Verified' && new Date(`${batch.expiryDate}T23:59:59`) >= new Date() ? batch.quantityRemaining : 0), 0)} icon={<PackagePlus className="h-5 w-5" />} />
      <Summary label="Low stock alerts" value={products.filter((product) => stockFor(product.id) <= product.reorderThreshold).length} icon={<AlertTriangle className="h-5 w-5" />} />
    </div>

    <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Pharmacy workflow">
      {([['prescriptions', 'Prescriptions', ClipboardList], ['inventory', 'Inventory & batches', Pill], ['verify', 'Scan & verify', ScanBarcode], ['history', 'Traceability log', ShieldCheck]] as const).map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold ${tab === id ? 'border-[#0E7C8F] bg-[#0E7C8F] text-white' : 'border-[#D5DCE5] bg-white text-[#3A4859] hover:bg-[#F6F8FA]'}`}><Icon className="h-4 w-4"/>{label}</button>)}
    </div>

    {tab === 'prescriptions' && <div className="space-y-4">
      <Notice tone="info">Dispensing requires a prescription match, patient identity check, barcode verification, and an in-date batch with enough stock. Verification records here use synthetic demo data.</Notice>
      <div className="flex flex-wrap gap-3"><div className="relative min-w-[16rem] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B5]"/><input className={`${inputCls} pl-9`} placeholder="Search patient, number, prescription code" value={q} onChange={(e) => setQ(e.target.value)}/></div><select className={`${inputCls} w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="All">All</option><option value="Active">Waiting</option><option value="Partially Dispensed">Partly dispensed</option><option value="Dispensed">Dispensed</option></select></div>
      {!list.length && <Empty>No prescriptions found</Empty>}
      {list.map((rx) => <Card key={rx.id}><div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-semibold">{rx.patientName} <span className="font-mono text-sm font-normal text-[#5B6B7F]">{rx.patientNumber}</span></div><div className="text-sm text-[#5B6B7F]">{rx.prescriptionCode} · {rx.doctorName} ({rx.doctorMDCN}) · {rx.hospitalName}</div></div><Badge tone={rx.status === 'Dispensed' ? 'good' : rx.status === 'Partially Dispensed' ? 'warn' : 'info'}>{rx.status === 'Active' ? 'Waiting' : rx.status}</Badge></div>
        <ul className="mt-4 space-y-2">{rx.items.map((item, index) => { const left = item.quantityPrescribed - item.quantityDispensed; const product = products.find((row) => row.name.toLowerCase() === item.medicationName.toLowerCase()); const stock = product ? stockFor(product.id) : 0; return <li key={`${item.medicationName}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F8FA] px-4 py-3 text-sm"><div><div className="font-medium">{item.medicationName}</div><div className="text-[#5B6B7F]">{item.dosage} · {item.frequency} · {item.duration} — {item.instructions}</div><div className="mt-1 text-xs text-[#5B6B7F]">Stock: {stock} {product?.unitOfMeasure || 'units'} {product && stock <= product.reorderThreshold ? '· Low stock' : ''}</div></div>{left > 0 ? <button className={btnPrimary} disabled={!product || stock < 1} onClick={() => openDispensing(rx.id, item.medicationName, left, rx.patientName)}>{product && stock ? `Verify batch & dispense ${Math.min(left, stock)}` : 'No stock recorded'}</button> : <Badge tone="good">Fully dispensed</Badge>}</li>; })}</ul>
        {rx.dispensingHistory.length > 0 && <div className="mt-4 space-y-1 border-t border-[#EEF2F6] pt-3 text-xs text-[#5B6B7F]">{rx.dispensingHistory.map((d) => <div key={d.id}>{d.quantityDispensed} × {d.medicationName} · {d.notes} · {d.pharmacistName} at {d.pharmacyName} · {fmtDateTime(d.dispensedAt)}</div>)}</div>}
      </Card>)}
    </div>}

    {tab === 'inventory' && <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Products and batch stock</h2><p className="text-sm text-[#5B6B7F]">Stock stays separate by pharmacy and batch. Expired, flagged, and recalled batches cannot be dispensed.</p></div><button className={btnPrimary} onClick={() => setReceiving((value) => !value)}><PackagePlus className="h-4 w-4"/>Receive stock</button></div>
      {batches.some((batch) => batch.status === 'Unverified' || batch.status === 'Flagged' || batch.status === 'Recalled' || new Date(`${batch.expiryDate}T23:59:59`) < new Date() || new Date(batch.expiryDate).getTime() - Date.now() < 60 * 86400000) && <Notice tone="warn">Inventory needs review: unverified, flagged, recalled, expired, or soon-to-expire batches are listed below. Never dispense a batch with an unresolved warning.</Notice>}
      {receiving && <Card title="Receive medicine batch" subtitle="New receipts enter as unverified. Do not dispense until an authoritative verification workflow confirms the batch."><form onSubmit={receiveStock} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Medicine / product name"><input className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></Field><Field label="Brand"><input className={inputCls} required value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })}/></Field><Field label="Generic name"><input className={inputCls} required value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })}/></Field>
        <Field label="Strength"><input className={inputCls} required value={form.strength} onChange={(e) => setForm({ ...form, strength: e.target.value })}/></Field><Field label="Dosage form"><select className={inputCls} value={form.dosageForm} onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}>{['Tablet', 'Capsule', 'Oral solution', 'Injection', 'Inhaler', 'Cream', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Product identifier"><input className={inputCls} required value={form.productIdentifier} onChange={(e) => setForm({ ...form, productIdentifier: e.target.value })}/></Field>
        <Field label="Barcode / scan code"><input className={inputCls} required value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })}/></Field><Field label="Regulatory registration no."><input className={inputCls} required value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}/></Field><Field label="Manufacturer"><input className={inputCls} required value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}/></Field>
        <Field label="Manufacturer address"><input className={inputCls} value={form.manufacturerAddress} onChange={(e) => setForm({ ...form, manufacturerAddress: e.target.value })}/></Field><Field label="Country of manufacture"><input className={inputCls} required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}/></Field><Field label="Manufacturer registration"><input className={inputCls} value={form.manufacturerRegistration} onChange={(e) => setForm({ ...form, manufacturerRegistration: e.target.value })}/></Field>
        <Field label="Authorised manufacturer contact"><input className={inputCls} value={form.authorisedContact} onChange={(e) => setForm({ ...form, authorisedContact: e.target.value })}/></Field><Field label="Importer"><input className={inputCls} value={form.importerName} onChange={(e) => setForm({ ...form, importerName: e.target.value })}/></Field><Field label="Import country"><input className={inputCls} value={form.importCountry} onChange={(e) => setForm({ ...form, importCountry: e.target.value })}/></Field>
        <Field label="Importer authorisation"><input className={inputCls} value={form.importerAuthorisation} onChange={(e) => setForm({ ...form, importerAuthorisation: e.target.value })}/></Field><Field label="Import documents / refs"><input className={inputCls} value={form.importDocuments} onChange={(e) => setForm({ ...form, importDocuments: e.target.value })}/></Field><Field label="Supplier"><input className={inputCls} required value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })}/></Field>
        <Field label="Batch / lot number"><input className={inputCls} required value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}/></Field><Field label="Manufactured on"><input type="date" className={inputCls} required value={form.manufacturingDate} onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })}/></Field><Field label="Expires on"><input type="date" className={inputCls} required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}/></Field>
        <Field label="Production location"><input className={inputCls} required value={form.productionLocation} onChange={(e) => setForm({ ...form, productionLocation: e.target.value })}/></Field><Field label="QC / production record ref."><input className={inputCls} value={form.qcReference} onChange={(e) => setForm({ ...form, qcReference: e.target.value })}/></Field><Field label="Quantity received"><input type="number" min="1" step="1" className={inputCls} required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })}/></Field>
        <Field label="Unit cost (NGN)"><input type="number" min="0" step="0.01" className={inputCls} value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })}/></Field><Field label="Low-stock threshold"><input type="number" min="0" step="1" className={inputCls} value={form.reorderThreshold} onChange={(e) => setForm({ ...form, reorderThreshold: e.target.value })}/></Field><div className="flex items-end gap-2"><button className={btnPrimary}>Save receipt</button><button type="button" className={btnGhost} onClick={() => setReceiving(false)}>Cancel</button></div>
      </form></Card>}
      {!products.length && <Empty>No medicine products recorded for this pharmacy.</Empty>}
      {products.map((product) => { const productBatches = batches.filter((batch) => batch.productId === product.id); const stock = stockFor(product.id); return <Card key={product.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{product.name}</h3><p className="text-sm text-[#5B6B7F]">{product.brandName} · {product.genericName} · {product.strength} {product.dosageForm}</p><p className="mt-1 text-xs text-[#5B6B7F]">Barcode {product.barcode} · {product.regulatoryRegistrationNumber} · Manufacturer {product.manufacturer}</p></div><div className="text-right"><div className="text-lg font-semibold">{stock} {product.unitOfMeasure}</div><Badge tone={stock <= product.reorderThreshold ? 'warn' : 'good'}>{stock <= product.reorderThreshold ? 'Low stock' : 'In stock'}</Badge></div></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="text-[#5B6B7F]"><tr><th className="py-2">Batch / lot</th><th>Manufactured</th><th>Expires</th><th>Available</th><th>Supplier</th><th>Status</th><th>Actions</th></tr></thead><tbody>{productBatches.map((batch) => { const autoExpired = new Date(`${batch.expiryDate}T23:59:59`) < new Date(); const expiringSoon = !autoExpired && new Date(batch.expiryDate).getTime() - Date.now() < 60 * 86400000; const displayStatus = autoExpired ? 'Expired' : batch.status; return <tr key={batch.id} className="border-t border-[#EEF2F6]"><td className="py-2 font-mono">{batch.batchNumber}</td><td>{batch.manufacturingDate}</td><td>{batch.expiryDate}{expiringSoon && <span className="ml-1 text-[#A16207]">· soon</span>}</td><td>{batch.quantityRemaining}</td><td>{batch.supplierName}</td><td><Badge tone={badgeTone(displayStatus)}>{displayStatus}</Badge></td><td><div className="flex gap-1.5"><button className="rounded-md border border-[#D5DCE5] px-2 py-1 hover:bg-[#F6F8FA]" onClick={() => batchAction(batch.id, 'Returned')}>Return</button><button className="rounded-md border border-[#D5DCE5] px-2 py-1 hover:bg-[#F6F8FA]" onClick={() => batchAction(batch.id, 'Quarantined')}>Quarantine</button><button className="rounded-md border border-[#F3C7C7] px-2 py-1 text-[#A9222B] hover:bg-[#FDECEC]" onClick={() => batchAction(batch.id, autoExpired ? 'Expired' : 'Recalled')}>{autoExpired ? 'Record expired' : 'Recall'}</button></div></td></tr>; })}</tbody></table></div>
      </Card>; })}
    </div>}

    {tab === 'verify' && <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Scan or look up a medicine" subtitle="Barcode scanners that type into the focused field are supported. You can also enter a product ID, barcode, or batch number."><div className="flex gap-2"><input className={inputCls} autoFocus value={scanCode} onChange={(e) => setScanCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runScan(); } }} placeholder="Scan barcode or enter batch number"/><button className={btnPrimary} onClick={runScan}><ScanBarcode className="h-4 w-4"/>Check</button></div><p className="mt-3 text-xs text-[#5B6B7F]">Demo result only. Barcode presence is not proof of authenticity; external regulator and manufacturer checks are not connected.</p></Card>
      <VerificationCard result={scanResult} products={products}/>
    </div>}

    {tab === 'history' && <Card title="Medicine movement & verification log" subtitle="Every receipt, scan, blocked attempt, and completed dispense is recorded.">{!events.length ? <Empty>No inventory events recorded yet.</Empty> : <div className="space-y-2">{events.map((event) => <div key={event.id} className="rounded-xl border border-[#E3E8EF] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="text-sm font-semibold">{event.type} {event.batchNumber ? `· Batch ${event.batchNumber}` : ''}</div><Badge tone={event.result === 'Verified' || event.result === 'Stock updated' ? 'good' : event.result === 'Unverified' ? 'warn' : 'bad'}>{event.result}</Badge></div><div className="mt-1 text-xs text-[#5B6B7F]">{event.details}</div><div className="mt-1 text-[11px] text-[#7A889A]">{event.actor} · {event.quantity || '—'} units · {fmtDateTime(event.createdAt)}{event.patientNumber ? ` · ${event.patientNumber}` : ''}</div></div>)}</div>}</Card>}

    {dispensing && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#08111F]/60 p-4"><div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl sm:p-6"><div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-semibold">Verify batch before dispensing</h2><p className="mt-1 text-sm text-[#5B6B7F]">{dispensing.patient} · {dispensing.medication} · up to {dispensing.quantity} units</p></div><button aria-label="Close" className="rounded-lg p-2 hover:bg-[#F1F4F7]" onClick={() => setDispensing(null)}><X className="h-5 w-5"/></button></div>
      <div className="mt-5 space-y-4"><Field label="Select the exact batch"><select className={inputCls} value={selectedBatchId} onChange={(e) => { setSelectedBatchId(e.target.value); setDispenseCheck(null); setDispenseCode(''); }}>{batches.filter((batch) => products.find((product) => product.id === batch.productId)?.name.toLowerCase() === dispensing.medication.toLowerCase()).map((batch) => <option key={batch.id} value={batch.id}>{batch.batchNumber} · {batch.quantityRemaining} units · Expires {batch.expiryDate} · {batch.status}</option>)}</select></Field>
      {activeBatch && activeProduct ? <div className="rounded-xl bg-[#F6F8FA] p-3 text-xs text-[#3A4859]"><div className="font-semibold">{activeProduct.brandName} / {activeProduct.genericName} · {activeProduct.strength}</div><div className="mt-1">Manufacturer: {activeProduct.manufacturer} · Product ID: {activeProduct.productIdentifier}</div><div>Batch {activeBatch.batchNumber} · {activeBatch.quantityRemaining} available · Expires {activeBatch.expiryDate}</div></div> : <Notice tone="warn">No matching batch is recorded for this pharmacy. Receive and verify stock before dispensing.</Notice>}
      <Field label="Scan the selected batch barcode or enter the batch number"><div className="flex gap-2"><input className={inputCls} value={dispenseCode} onChange={(e) => { setDispenseCode(e.target.value); setDispenseCheck(null); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); verifyDispensingBatch(); } }} placeholder="Scan barcode or batch number"/><button type="button" className={btnGhost} onClick={verifyDispensingBatch}><ScanBarcode className="h-4 w-4"/>Verify</button></div></Field>
      <VerificationCard result={dispenseCheck} products={products}/>
      <div className="flex justify-end gap-2 border-t border-[#EEF2F6] pt-4"><button className={btnGhost} onClick={() => setDispensing(null)}>Cancel</button><button className={btnPrimary} disabled={!canCompleteDispense} onClick={dispense}>Complete verified dispense</button></div></div></div></div>}
  </>;
}

function Summary({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) { return <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2F5] text-[#0E7C8F]">{icon}</span><div><div className="text-xl font-semibold">{value}</div><div className="text-xs text-[#5B6B7F]">{label}</div></div></div>; }

function VerificationCard({ result, products }: { result: ReturnType<typeof NIHMSService.verifyPharmacyMedicineIdentifier> | null; products: PharmacyMedicineProduct[] }) {
  if (!result) return <Card title="Verification result"><Empty>Scan a barcode or batch number to see product and batch checks.</Empty></Card>;
  const product = result.product;
  return <Card title="Verification result" subtitle="Prototype check against synthetic records; no live regulator connection."><div className="flex items-center gap-2"><Badge tone={badgeTone(result.status)}>{result.status}</Badge><span className="text-sm font-semibold">{product?.name || 'Product not found'}</span></div>
    {product && <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2"><Pair label="Brand / generic" value={`${product.brandName} / ${product.genericName}`}/><Pair label="Product ID" value={product.productIdentifier}/><Pair label="Registration reference" value={product.regulatoryRegistrationNumber}/><Pair label="Manufacturer" value={product.manufacturer}/><Pair label="Country" value={product.countryOfManufacture}/>{result.batches.map((batch) => <Pair key={batch.id} label={`Batch ${batch.batchNumber}`} value={`Expires ${batch.expiryDate} · ${batch.quantityRemaining} remaining · ${batch.status}`}/>)}</dl>}
    <ul className="mt-4 space-y-1 text-xs text-[#3A4859]">{result.checks.map((check, index) => <li key={index} className="flex gap-2"><span className="text-[#0E7C8F]">•</span>{check}</li>)}</ul>
    {(result.status !== 'Verified' || !product || products.length === 0) && <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#FEF3C7] p-3 text-xs text-[#854D0E]"><AlertTriangle className="h-4 w-4 shrink-0"/>Do not dispense this medicine while verification is unresolved.</div>}
  </Card>;
}

function Pair({ label, value }: { label: string; value: string }) { return <div className="rounded-lg bg-[#F6F8FA] p-2"><dt className="text-[#7A889A]">{label}</dt><dd className="mt-0.5 font-medium text-[#25364A]">{value}</dd></div>; }
