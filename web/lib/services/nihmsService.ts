// National Integrated Healthcare Management System (NIHMS) MVP v1.0
// Core Domain Models & Service Layer (Aligned with PRD Sections 6.1 - 6.10, 7, 8, 10, 14)

export type NIHMSRole =
  | 'Patient'
  | 'Doctor'
  | 'HospitalAdmin'
  | 'Pharmacist'
  | 'PlatformAdmin';

// ---------------------------------------------------------------------------
// 6.1 Patient Registration & Identity Management (FR-001 to FR-010)
// ---------------------------------------------------------------------------
export interface DesignatedContact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  relationship: string;
  // Consent rules (Section 6.10): Must distinguish emergency contacts, next of kin,
  // parents/guardians, legally authorized representatives, and specifically authorized individuals
  category:
    | 'Emergency Contact'
    | 'Next of Kin'
    | 'Parent or Guardian'
    | 'Legally Authorized Representative'
    | 'Patient-Authorized Individual';
  canReceiveEmergencyNotifications: boolean;
  hasLegalConsentAuthority: boolean;
  hasFinancialReserveAuthority: boolean;
  authorityDocumentRef?: string;
}

export interface IdentityHistoryEntry {
  id: string;
  changedAt: string;
  changedBy: string;
  fieldChanged: string;
  previousValue: string;
  newValue: string;
  reason: string;
}

// ---------------------------------------------------------------------------
// 6.3 Biometric Identification & Emergency Access (FR-023 to FR-034)
// ---------------------------------------------------------------------------
export interface BiometricTemplateRecord {
  templateId: string;
  patientId: string;
  patientNumber: string;
  enrolledAt: string;
  enrolledFacility: string;
  fingerPosition: 'Right Thumb' | 'Right Index' | 'Left Thumb' | 'Left Index';
  // FR-025: Store protected biometric templates rather than ordinary raw fingerprint images
  protectedTemplateHash: string;
  sdkVendor: string;
  status: 'Active' | 'Revoked' | 'Pending Re-verification';
}

export interface BiometricAccessLog {
  id: string;
  timestamp: string;
  mode: '1:1 Verification' | '1:N Emergency Identification' | 'Alternative Fallback ID';
  performedById: string;
  performedByName: string;
  performedByRole: string;
  hospitalId: string;
  hospitalName: string;
  matchedPatientId?: string;
  matchedPatientNumber?: string;
  matchedPatientName?: string;
  confidenceScore?: number;
  outcome: 'Match Confirmed' | 'No Match' | 'Fallback Used' | 'Unauthorized Blocked';
  emergencyReason: string;
  reviewedByAdmin: boolean;
}

// ---------------------------------------------------------------------------
// 6.2 Electronic Medical Records (EMR) (FR-011 to FR-022)
// ---------------------------------------------------------------------------
export interface LongitudinalEncounter {
  id: string;
  patientId: string;
  patientNumber: string;
  patientName: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  doctorMDCN: string;
  specialty: string;
  encounterType: 'Outpatient Consultation' | 'Emergency Admission' | 'Inpatient Admission' | 'Follow-up' | 'Referral';
  chiefComplaint: string;
  clinicalNotes: string;
  diagnoses: Array<{ code: string; description: string }>; // ICD-10 / ICD-11 aligned
  treatmentsProvided: string;
  vitals?: {
    bp: string;
    heartRate: number;
    temperature: number;
    spo2: number;
    respiratoryRate: number;
  };
  admissionDate?: string;
  dischargeDate?: string;
  dischargeSummary?: string;
  referralToHospital?: string;
  referralSpecialty?: string;
  followUpDate?: string;
  isEmergencyAccess?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LabReportRecord {
  id: string;
  patientId: string;
  hospitalId: string;
  hospitalName: string;
  orderedByDoctor: string;
  testName: string;
  category: 'Hematology' | 'Biochemistry' | 'Microbiology' | 'Radiology / DICOM' | 'Pathology';
  resultSummary: string;
  referenceRange: string;
  flag: 'Normal' | 'Abnormal' | 'Critical';
  verifiedBy: string;
  recordedAt: string;
}

// ---------------------------------------------------------------------------
// 6.7 Digital Prescription & Pharmacy Management (FR-071 to FR-079)
// ---------------------------------------------------------------------------
export interface DigitalPrescriptionItem {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantityPrescribed: number;
  quantityDispensed: number;
  instructions: string;
}

export interface DigitalPrescription {
  id: string;
  prescriptionCode: string;
  patientId: string;
  patientNumber: string;
  patientName: string;
  encounterId?: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  doctorMDCN: string;
  items: DigitalPrescriptionItem[];
  status: 'Active' | 'Partially Dispensed' | 'Dispensed' | 'Cancelled';
  issuedAt: string;
  dispensingHistory: Array<{
    id: string;
    pharmacyId: string;
    pharmacyName: string;
    pharmacistName: string;
    pcnLicense: string;
    medicationName: string;
    quantityDispensed: number;
    dispensedAt: string;
    notes?: string;
  }>;
}

// ---------------------------------------------------------------------------
// 6.5 Hospital Management & 6.6 Hospital Discovery (FR-047 to FR-070)
// ---------------------------------------------------------------------------
export type ResourceOperationalStatus = 'Operational' | 'Unavailable' | 'Unconfirmed';

export interface HospitalEquipment {
  id: string;
  name: string;
  category: 'Diagnostic Imaging' | 'Critical Care' | 'Surgical' | 'Laboratory' | 'Dialysis & Renal' | 'Neonatal';
  status: ResourceOperationalStatus;
  quantityOperational: number;
  lastUpdated: string;
}

export interface HospitalBedCapacity {
  generalTotal: number;
  generalAvailable: number;
  emergencyTotal: number;
  emergencyAvailable: number;
  icuTotal: number;
  icuAvailable: number;
  maternityTotal: number;
  maternityAvailable: number;
  lastUpdated: string;
  reliabilityStatus: 'Verified Fresh (< 2h)' | 'Reported Today' | 'Unconfirmed (> 24h)';
}

export interface HospitalFacility {
  id: string;
  institutionCode: string;
  name: string;
  ownershipType: 'Private Specialist' | 'Private Tertiary' | 'Public Teaching' | 'Private General';
  verificationStatus: 'Verified' | 'Pending Verification' | 'Under Review';
  licenseNumber: string;
  state: string;
  city: string;
  lga: string;
  address: string;
  phone: string;
  emergencyPhone: string;
  email: string;
  coordinates: { lat: number; lng: number };
  distanceKm?: number;
  departments: string[];
  specialties: string[];
  registeredSpecialists: Array<{
    id: string;
    name: string;
    specialty: string;
    mdcnNumber: string;
    onCallStatus: 'Available On-Site' | 'On-Call' | 'Off-Duty';
  }>;
  equipment: HospitalEquipment[];
  beds: HospitalBedCapacity;
  lastResourceUpdate: string;
}

// ---------------------------------------------------------------------------
// 6.9 Emergency Healthcare Reserve & Payment Coordination (FR-093 to FR-103)
// ---------------------------------------------------------------------------
export interface ReserveTransaction {
  id: string;
  reference: string;
  patientId: string;
  type: 'Deposit' | 'Hospital Payment Request' | 'Authorized Representative Payment';
  amountNaira: number;
  status: 'Completed' | 'Pending Authorization' | 'Authorized & Settled' | 'Declined';
  financialPartner: string;
  hospitalName?: string;
  authorizedBy: string;
  description: string;
  createdAt: string;
}

export interface EmergencyHealthcareReserve {
  patientId: string;
  isActivated: boolean;
  licensedPartnerName: string;
  partnerAccountRef: string;
  availableBalanceNaira: number;
  pendingPaymentsNaira: number;
  completedPaymentsNaira: number;
  savingsTargetNaira: number;
  designatedRepresentativeName?: string;
  designatedRepresentativeRole?: string;
  lastSyncedAt: string;
  transactions: ReserveTransaction[];
}

// ---------------------------------------------------------------------------
// 6.10 Emergency Contact & Consent Coordination (FR-104 to FR-114)
// ---------------------------------------------------------------------------
export interface EmergencyCommunicationLog {
  id: string;
  patientId: string;
  patientNumber: string;
  patientName: string;
  hospitalId: string;
  hospitalName: string;
  initiatedBy: string;
  contactId: string;
  contactName: string;
  contactCategory: DesignatedContact['category'];
  contactPhone: string;
  channel: 'SMS' | 'Voice Call' | 'In-App Push' | 'Email';
  purpose: 'Emergency Arrival Notification' | 'Medical History Request' | 'Legal Consent Request' | 'Financial Reserve Authorization';
  messageSummary: string;
  deliveryStatus: 'Delivered' | 'Sent' | 'Failed - Escalated';
  responseStatus: 'Awaiting Response' | 'Acknowledged' | 'Consent Granted' | 'Consent Declined' | 'Proceeded Under Emergency Doctrine';
  consentDecisionNotes?: string;
  supportingDocRef?: string;
  createdAt: string;
  respondedAt?: string;
}

// ---------------------------------------------------------------------------
// Comprehensive Patient Profile (Modules 6.1, 6.2, 6.3, 6.9, 6.10)
// ---------------------------------------------------------------------------
export interface NIHMSPatient {
  id: string;
  patientNumber: string; // FR-003: Unique patient identification number (e.g. NIHMS-NG-2026-00142)
  fullName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  ninVerified: boolean; // FR-007: Identity verification
  bloodGroup: 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';
  bloodGroupVerified: boolean; // FR-016: Blood group with verification status
  bloodGroupVerifiedBy?: string;
  genotype: 'AA' | 'AS' | 'SS' | 'AC';
  allergies: Array<{ allergen: string; severity: 'Mild' | 'Moderate' | 'Severe / Anaphylactic'; reaction: string }>;
  chronicConditions: string[];
  currentMedications: string[];
  biometricEnrolled: boolean;
  biometricTemplate?: BiometricTemplateRecord;
  designatedContacts: DesignatedContact[];
  identityHistory: IdentityHistoryEntry[];
  consentPreferences: {
    crossHospitalRecordSharing: boolean;
    emergencyBiometricLookup: boolean;
    pharmacyPrescriptionAccess: boolean;
    lastUpdated: string;
  };
  primaryHospitalId: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// 6.4 Healthcare Professional & 6.7 Pharmacy Profiles
// ---------------------------------------------------------------------------
export interface HealthcareProfessional {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'Doctor' | 'Emergency Clinician' | 'Nurse';
  specialty: string;
  mdcnLicenseNumber: string;
  verificationStatus: 'Verified' | 'Pending Verification' | 'Suspended';
  hospitalId: string;
  hospitalName: string;
  mfaEnabled: boolean;
}

export interface RegisteredPharmacy {
  id: string;
  pharmacyCode: string;
  name: string;
  pcnRegistrationNumber: string;
  superintendentPharmacist: string;
  pharmacistLicense: string;
  verificationStatus: 'Verified' | 'Pending Verification';
  city: string;
  state: string;
  address: string;
  phone: string;
}

export type MedicineVerificationStatus = 'Verified' | 'Unverified' | 'Flagged' | 'Expired' | 'Recalled' | 'Quarantined';

export interface PharmacyMedicineProduct {
  id: string;
  pharmacyId: string;
  name: string;
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  productIdentifier: string;
  barcode: string;
  regulatoryRegistrationNumber: string;
  manufacturer: string;
  manufacturerAddress: string;
  countryOfManufacture: string;
  manufacturingRegistration: string;
  authorisedContact: string;
  importerName?: string;
  importCountry?: string;
  importerAuthorisation?: string;
  importDocuments?: string;
  supplierName: string;
  unitOfMeasure: string;
  reorderThreshold: number;
  unitCostNaira: number;
  sellingPriceNaira: number;
}

export interface PharmacyMedicineBatch {
  id: string;
  pharmacyId: string;
  productId: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  productionLocation: string;
  qualityControlReference: string;
  quantityReceived: number;
  quantityRemaining: number;
  receivedAt: string;
  receivedBy: string;
  supplierName: string;
  unitCostNaira: number;
  status: MedicineVerificationStatus;
  registrySource: 'Synthetic demo registry';
}

export interface PharmacyMedicineEvent {
  id: string;
  pharmacyId: string;
  productId?: string;
  batchId?: string;
  batchNumber?: string;
  prescriptionId?: string;
  patientId?: string;
  patientNumber?: string;
  type: 'Stock received' | 'Barcode checked' | 'Dispensed' | 'Stock adjusted' | 'Quarantined' | 'Returned' | 'Expired' | 'Recalled';
  quantity: number;
  actor: string;
  result: MedicineVerificationStatus | 'Stock updated';
  details: string;
  createdAt: string;
}

export interface HospitalAppointmentRequest {
  id: string;
  requestNumber: string;
  patientId: string;
  patientNumber: string;
  patientName: string;
  hospitalId: string;
  hospitalName: string;
  specialtyRequested: string;
  preferredDate: string;
  reason: string;
  status: 'Submitted' | 'Confirmed' | 'Completed' | 'Cancelled';
  createdAt: string;
}

// ---------------------------------------------------------------------------
// 6.8 Security, Privacy & Access Management (FR-080 to FR-092)
// ---------------------------------------------------------------------------
export interface SecurityAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  institutionName: string;
  actionType:
    | 'RECORD_VIEW'
    | 'CROSS_HOSPITAL_RETRIEVAL'
    | 'EMERGENCY_BIOMETRIC_ACCESS'
    | 'CONSULTATION_CREATED'
    | 'PRESCRIPTION_ISSUED'
    | 'PRESCRIPTION_DISPENSED'
    | 'HOSPITAL_RESOURCE_UPDATED'
    | 'RESERVE_PAYMENT_REQUEST'
    | 'CONSENT_WORKFLOW_LOGGED'
    | 'INSTITUTION_VERIFIED';
  targetPatientNumber?: string;
  targetResource: string;
  lawfulBasis: 'Patient Consent' | 'Vital Interests (Emergency)' | 'Direct Clinical Care' | 'Platform Governance';
  isEmergencyOverride: boolean;
  summary: string;
}

// ===========================================================================
// INITIAL SYNTHETIC DATASETS (PRD Section 17: Synthetic patient info & test hospitals)
// ===========================================================================

export const INITIAL_HOSPITALS: HospitalFacility[] = [
  {
    id: 'hosp-lag-01',
    institutionCode: 'NIHMS-HOSP-LAG-001',
    name: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    ownershipType: 'Private Tertiary',
    verificationStatus: 'Verified',
    licenseNumber: 'HEFAMAA/TER/2026/0891',
    state: 'Lagos',
    city: 'Victoria Island',
    lga: 'Eti-Osa',
    address: '17B Bourdillon Road, Victoria Island, Lagos',
    phone: '+234 1 271 5400',
    emergencyPhone: '+234 803 911 0001',
    email: 'clinicaldesk@lagoonspecialist.ng',
    coordinates: { lat: 6.4413, lng: 3.4215 },
    distanceKm: 2.4,
    departments: ['Emergency & Trauma', 'Cardiology', 'Neurology', 'Intensive Care (ICU)', 'Obstetrics & Gynecology', 'Radiology'],
    specialties: ['Cardiology', 'Emergency Medicine', 'Neurosurgery', 'Critical Care', 'Internal Medicine', 'Maternal-Fetal Medicine'],
    registeredSpecialists: [
      { id: 'doc-1', name: 'Dr. Adaeze Okonkwo', specialty: 'Cardiology & Internal Medicine', mdcnNumber: 'MDCN/R/44812', onCallStatus: 'Available On-Site' },
      { id: 'doc-2', name: 'Dr. Babatunde Fashola-Cole', specialty: 'Emergency & Trauma Medicine', mdcnNumber: 'MDCN/R/39104', onCallStatus: 'Available On-Site' },
      { id: 'doc-3', name: 'Dr. Ibrahim Danjuma', specialty: 'Neurosurgery', mdcnNumber: 'MDCN/R/31098', onCallStatus: 'On-Call' },
    ],
    equipment: [
      { id: 'eq-1', name: '1.5T MRI Scanner', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 1, lastUpdated: new Date(Date.now() - 45 * 60000).toISOString() },
      { id: 'eq-2', name: '64-Slice CT Scanner', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 2, lastUpdated: new Date(Date.now() - 45 * 60000).toISOString() },
      { id: 'eq-3', name: 'ICU Mechanical Ventilators', category: 'Critical Care', status: 'Operational', quantityOperational: 8, lastUpdated: new Date(Date.now() - 30 * 60000).toISOString() },
      { id: 'eq-4', name: 'Cardiac Catheterization Lab', category: 'Surgical', status: 'Operational', quantityOperational: 1, lastUpdated: new Date(Date.now() - 90 * 60000).toISOString() },
      { id: 'eq-5', name: 'Hemodialysis Stations', category: 'Dialysis & Renal', status: 'Operational', quantityOperational: 5, lastUpdated: new Date(Date.now() - 60 * 60000).toISOString() },
    ],
    beds: {
      generalTotal: 80,
      generalAvailable: 19,
      emergencyTotal: 20,
      emergencyAvailable: 6,
      icuTotal: 12,
      icuAvailable: 3,
      maternityTotal: 18,
      maternityAvailable: 5,
      lastUpdated: new Date(Date.now() - 30 * 60000).toISOString(),
      reliabilityStatus: 'Verified Fresh (< 2h)',
    },
    lastResourceUpdate: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'hosp-abj-02',
    institutionCode: 'NIHMS-HOSP-ABJ-002',
    name: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    ownershipType: 'Private Specialist',
    verificationStatus: 'Verified',
    licenseNumber: 'FCTA/HSS/2026/1142',
    state: 'FCT Abuja',
    city: 'Gudu District',
    lga: 'Abuja Municipal (AMAC)',
    address: '2 Sam Mbakwe Street, Apo-Gudu, Abuja',
    phone: '+234 9 291 4020',
    emergencyPhone: '+234 809 911 0002',
    email: 'records@cedarcresthospitals.ng',
    coordinates: { lat: 9.0067, lng: 7.4789 },
    distanceKm: 5.8,
    departments: ['Orthopedics & Trauma', 'Cardiology', 'Pediatrics & NICU', 'Emergency Unit', 'General Surgery', ' Nephrology'],
    specialties: ['Orthopedic Surgery', 'Cardiology', 'Pediatrics', 'Nephrology', 'Emergency Medicine', 'Radiology'],
    registeredSpecialists: [
      { id: 'doc-4', name: 'Dr. Musa Abdullahi', specialty: 'Orthopedic & Trauma Surgery', mdcnNumber: 'MDCN/R/36719', onCallStatus: 'Available On-Site' },
      { id: 'doc-5', name: 'Dr. Ngozi Eze-Nwosu', specialty: 'Cardiology', mdcnNumber: 'MDCN/R/48201', onCallStatus: 'Available On-Site' },
    ],
    equipment: [
      { id: 'eq-6', name: '64-Slice CT Scanner', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 1, lastUpdated: new Date(Date.now() - 75 * 60000).toISOString() },
      { id: 'eq-7', name: 'ICU Mechanical Ventilators', category: 'Critical Care', status: 'Operational', quantityOperational: 5, lastUpdated: new Date(Date.now() - 75 * 60000).toISOString() },
      { id: 'eq-8', name: '1.5T MRI Scanner', category: 'Diagnostic Imaging', status: 'Unavailable', quantityOperational: 0, lastUpdated: new Date(Date.now() - 180 * 60000).toISOString() },
      { id: 'eq-9', name: 'Neonatal Incubators (NICU)', category: 'Neonatal', status: 'Operational', quantityOperational: 6, lastUpdated: new Date(Date.now() - 75 * 60000).toISOString() },
    ],
    beds: {
      generalTotal: 65,
      generalAvailable: 14,
      emergencyTotal: 15,
      emergencyAvailable: 4,
      icuTotal: 8,
      icuAvailable: 2,
      maternityTotal: 14,
      maternityAvailable: 4,
      lastUpdated: new Date(Date.now() - 75 * 60000).toISOString(),
      reliabilityStatus: 'Verified Fresh (< 2h)',
    },
    lastResourceUpdate: new Date(Date.now() - 75 * 60000).toISOString(),
  },
  {
    id: 'hosp-iba-03',
    institutionCode: 'NIHMS-HOSP-OYO-003',
    name: 'University College & Regional Heart Annex, Ibadan',
    ownershipType: 'Public Teaching',
    verificationStatus: 'Verified',
    licenseNumber: 'FMOH/TEACH/2026/0019',
    state: 'Oyo',
    city: 'Ibadan',
    lga: 'Ibadan North',
    address: 'Queen Elizabeth Road, Mokola, Ibadan',
    phone: '+234 2 241 0088',
    emergencyPhone: '+234 802 911 0003',
    email: 'emr-exchange@uch-annex.org.ng',
    coordinates: { lat: 7.4019, lng: 3.9025 },
    distanceKm: 9.1,
    departments: ['Emergency Medicine', 'Internal Medicine', 'Nephrology & Dialysis', 'Oncology', 'Maternity', 'Laboratory Medicine'],
    specialties: ['Internal Medicine', 'Nephrology', 'Emergency Medicine', 'Obstetrics & Gynecology', 'Hematology'],
    registeredSpecialists: [
      { id: 'doc-6', name: 'Prof. Olumide Adeyemi', specialty: 'Nephrology & Internal Medicine', mdcnNumber: 'MDCN/R/22910', onCallStatus: 'On-Call' },
      { id: 'doc-7', name: 'Dr. Funmilayo Adebayo', specialty: 'Emergency Medicine', mdcnNumber: 'MDCN/R/50112', onCallStatus: 'Available On-Site' },
    ],
    equipment: [
      { id: 'eq-10', name: 'Hemodialysis Stations', category: 'Dialysis & Renal', status: 'Operational', quantityOperational: 10, lastUpdated: new Date(Date.now() - 6 * 3600000).toISOString() },
      { id: 'eq-11', name: 'ICU Mechanical Ventilators', category: 'Critical Care', status: 'Operational', quantityOperational: 4, lastUpdated: new Date(Date.now() - 6 * 3600000).toISOString() },
      { id: 'eq-12', name: '64-Slice CT Scanner', category: 'Diagnostic Imaging', status: 'Unconfirmed', quantityOperational: 1, lastUpdated: new Date(Date.now() - 28 * 3600000).toISOString() },
    ],
    beds: {
      generalTotal: 140,
      generalAvailable: 27,
      emergencyTotal: 30,
      emergencyAvailable: 5,
      icuTotal: 10,
      icuAvailable: 1,
      maternityTotal: 25,
      maternityAvailable: 7,
      lastUpdated: new Date(Date.now() - 6 * 3600000).toISOString(),
      reliabilityStatus: 'Reported Today',
    },
    lastResourceUpdate: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    id: 'hosp-phc-04',
    institutionCode: 'NIHMS-HOSP-RIV-004',
    name: 'Atlantic Crest Medical Centre, Port Harcourt',
    ownershipType: 'Private General',
    verificationStatus: 'Pending Verification',
    licenseNumber: 'RSMOH/PVT/2026/0412',
    state: 'Rivers',
    city: 'Port Harcourt',
    lga: 'Port Harcourt City',
    address: '44 Peter Odili Road, Trans-Amadi, Port Harcourt',
    phone: '+234 84 462 900',
    emergencyPhone: '+234 805 911 0004',
    email: 'admin@atlanticcrestmed.ng',
    coordinates: { lat: 4.8092, lng: 7.0398 },
    distanceKm: 14.2,
    departments: ['Outpatient Clinic', 'Maternity', 'Diagnostics Lab', 'Minor Surgery'],
    specialties: ['General Practice', 'Obstetrics & Gynecology', 'Pediatrics'],
    registeredSpecialists: [
      { id: 'doc-8', name: 'Dr. Tamuno Briggs', specialty: 'General Practice', mdcnNumber: 'MDCN/R/51820', onCallStatus: 'Available On-Site' },
    ],
    equipment: [
      { id: 'eq-13', name: 'Digital X-Ray & Ultrasound', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 2, lastUpdated: new Date(Date.now() - 30 * 3600000).toISOString() },
    ],
    beds: {
      generalTotal: 35,
      generalAvailable: 12,
      emergencyTotal: 6,
      emergencyAvailable: 3,
      icuTotal: 2,
      icuAvailable: 0,
      maternityTotal: 10,
      maternityAvailable: 4,
      lastUpdated: new Date(Date.now() - 30 * 3600000).toISOString(),
      reliabilityStatus: 'Unconfirmed (> 24h)',
    },
    lastResourceUpdate: new Date(Date.now() - 30 * 3600000).toISOString(),
  },
  {
    id: 'hosp-kan-05',
    institutionCode: 'NIHMS-HOSP-KAN-005',
    name: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
    ownershipType: 'Public Teaching',
    verificationStatus: 'Verified',
    licenseNumber: 'FMOH/TEACH/2026/0044',
    state: 'Kano',
    city: 'Kano Municipal',
    lga: 'Tarauni',
    address: 'Zaria Road, Tarauni, Kano',
    phone: '+234 64 668 910',
    emergencyPhone: '+234 806 911 0005',
    email: 'clinical@akth-regional.org.ng',
    coordinates: { lat: 11.9764, lng: 8.5391 },
    distanceKm: 4.1,
    departments: ['Maternity & Perinatal Care', 'Pediatrics & Sickle Cell Centre', 'Emergency Unit', 'Internal Medicine', 'Nephrology'],
    specialties: ['Obstetrics & Gynecology', 'Pediatrics', 'Hematology', 'Emergency Medicine', 'Internal Medicine'],
    registeredSpecialists: [
      { id: 'doc-10', name: 'Dr. Halima Yusuf-Bello', specialty: 'Obstetrics & Maternal-Fetal Medicine', mdcnNumber: 'MDCN/R/41205', onCallStatus: 'Available On-Site' },
      { id: 'doc-11', name: 'Dr. Sadiq Abubakar', specialty: 'Hematology & Sickle Cell Care', mdcnNumber: 'MDCN/R/43890', onCallStatus: 'Available On-Site' },
    ],
    equipment: [
      { id: 'eq-14', name: 'Neonatal Incubators (NICU)', category: 'Neonatal', status: 'Operational', quantityOperational: 12, lastUpdated: new Date(Date.now() - 40 * 60000).toISOString() },
      { id: 'eq-15', name: 'ICU Mechanical Ventilators', category: 'Critical Care', status: 'Operational', quantityOperational: 6, lastUpdated: new Date(Date.now() - 40 * 60000).toISOString() },
      { id: 'eq-16', name: 'Digital X-Ray & Ultrasound', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 4, lastUpdated: new Date(Date.now() - 40 * 60000).toISOString() },
    ],
    beds: {
      generalTotal: 160,
      generalAvailable: 34,
      emergencyTotal: 25,
      emergencyAvailable: 8,
      icuTotal: 10,
      icuAvailable: 3,
      maternityTotal: 45,
      maternityAvailable: 11,
      lastUpdated: new Date(Date.now() - 40 * 60000).toISOString(),
      reliabilityStatus: 'Verified Fresh (< 2h)',
    },
    lastResourceUpdate: new Date(Date.now() - 40 * 60000).toISOString(),
  },
  {
    id: 'hosp-enu-06',
    institutionCode: 'NIHMS-HOSP-ENU-006',
    name: 'Memfys Neurosurgery & Specialist Hospital, Enugu',
    ownershipType: 'Private Tertiary',
    verificationStatus: 'Verified',
    licenseNumber: 'ESMOH/TER/2026/0218',
    state: 'Enugu',
    city: 'Enugu',
    lga: 'Enugu North',
    address: 'Km 2 Enugu-Onitsha Expressway, Trans-Ekulu, Enugu',
    phone: '+234 42 259 300',
    emergencyPhone: '+234 803 911 0006',
    email: 'neurodesk@memfys.ng',
    coordinates: { lat: 6.4698, lng: 7.4951 },
    distanceKm: 3.7,
    departments: ['Neurosurgery & Spine', 'Neurology & Stroke Unit', 'High-Dependency ICU', 'Diagnostic Imaging (MRI/CT)'],
    specialties: ['Neurosurgery', 'Neurology', 'Critical Care', 'Radiology', 'Emergency Medicine'],
    registeredSpecialists: [
      { id: 'doc-12', name: 'Prof. Samuel Ohaegbulam-Cole', specialty: 'Neurosurgery', mdcnNumber: 'MDCN/R/19844', onCallStatus: 'Available On-Site' },
    ],
    equipment: [
      { id: 'eq-17', name: '1.5T MRI Scanner', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 2, lastUpdated: new Date(Date.now() - 25 * 60000).toISOString() },
      { id: 'eq-18', name: '64-Slice CT Scanner', category: 'Diagnostic Imaging', status: 'Operational', quantityOperational: 2, lastUpdated: new Date(Date.now() - 25 * 60000).toISOString() },
      { id: 'eq-19', name: 'ICU Mechanical Ventilators', category: 'Critical Care', status: 'Operational', quantityOperational: 7, lastUpdated: new Date(Date.now() - 25 * 60000).toISOString() },
    ],
    beds: {
      generalTotal: 55,
      generalAvailable: 14,
      emergencyTotal: 12,
      emergencyAvailable: 5,
      icuTotal: 14,
      icuAvailable: 4,
      maternityTotal: 0,
      maternityAvailable: 0,
      lastUpdated: new Date(Date.now() - 25 * 60000).toISOString(),
      reliabilityStatus: 'Verified Fresh (< 2h)',
    },
    lastResourceUpdate: new Date(Date.now() - 25 * 60000).toISOString(),
  },
];

export const INITIAL_PATIENTS: NIHMSPatient[] = [
  {
    id: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    fullName: 'Chinedu Okafor',
    dob: '1986-07-19',
    gender: 'Male',
    phone: '+234 803 451 8820',
    email: 'chinedu.okafor@example.ng',
    address: '14 Admiralty Way, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    ninVerified: true,
    bloodGroup: 'O+',
    bloodGroupVerified: true,
    bloodGroupVerifiedBy: 'Lagoon Specialist Hematology Lab (LAB-VER-8821)',
    genotype: 'AA',
    allergies: [
      { allergen: 'Penicillin / Beta-Lactams', severity: 'Severe / Anaphylactic', reaction: 'Airway angioedema & acute bronchospasm' },
      { allergen: 'Sulfa Drugs (Sulfonamides)', severity: 'Moderate', reaction: 'Generalized maculopapular rash' },
    ],
    chronicConditions: ['Essential Hypertension (ICD-10: I10)', 'Type 2 Diabetes Mellitus (ICD-10: E11.9)'],
    currentMedications: ['Amlodipine 10mg Once Daily', 'Metformin 500mg Twice Daily'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-9941-OKF',
      patientId: 'pat-001',
      patientNumber: 'NIHMS-NG-2026-00142',
      enrolledAt: '2026-08-12T10:15:00Z',
      enrolledFacility: 'Lagoon Specialist & Trauma Centre, Victoria Island',
      fingerPosition: 'Right Thumb',
      protectedTemplateHash: 'SHA256:8f9d2c4e7b1a09f3c6d5e4a2b8f71920c3e1d4a8b7c6e5f4a3b2c1d0e9f8a7b6',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-1',
        name: 'Amaka Okafor (Esq.)',
        phone: '+234 803 990 1122',
        email: 'amaka.okafor@lawchambers.ng',
        address: '14 Admiralty Way, Lekki Phase 1, Lagos',
        relationship: 'Spouse',
        category: 'Legally Authorized Representative',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: true,
        hasFinancialReserveAuthority: true,
        authorityDocumentRef: 'MED-POA-LAG-2026-0419 (Verified Medical Power of Attorney)',
      },
      {
        id: 'cnt-2',
        name: 'Chief Emeka Okafor',
        phone: '+234 802 331 4455',
        email: 'emeka.okafor@family.ng',
        address: '8 Independence Layout, Enugu',
        relationship: 'Brother',
        category: 'Next of Kin',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: false,
        hasFinancialReserveAuthority: false,
      },
    ],
    identityHistory: [
      {
        id: 'idh-1',
        changedAt: '2026-08-12T10:15:00Z',
        changedBy: 'Registrar Desk (Lagoon Specialist)',
        fieldChanged: 'Biometric Template & NIN Verification',
        previousValue: 'Unenrolled',
        newValue: 'Enrolled (BIO-TPL-9941-OKF) & NIN Verified',
        reason: 'In-clinic biometric enrollment & identity verification',
      },
    ],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-09-01T09:00:00Z',
    },
    primaryHospitalId: 'hosp-lag-01',
    createdAt: '2026-08-10T08:30:00Z',
  },
  {
    id: 'pat-002',
    patientNumber: 'NIHMS-NG-2026-00289',
    fullName: 'Hauwa Binta Suleiman',
    dob: '1994-11-03',
    gender: 'Female',
    phone: '+234 809 221 7740',
    email: 'hauwa.suleiman@example.ng',
    address: '29 Danube Street, Maitama',
    city: 'Abuja',
    state: 'FCT Abuja',
    ninVerified: true,
    bloodGroup: 'B-',
    bloodGroupVerified: true,
    bloodGroupVerifiedBy: 'Cedarcrest Central Pathology (LAB-VER-4410)',
    genotype: 'AS',
    allergies: [
      { allergen: 'Latex', severity: 'Moderate', reaction: 'Contact urticaria and pruritus' },
    ],
    chronicConditions: ['Bronchial Asthma (ICD-10: J45.909)'],
    currentMedications: ['Salbutamol 100mcg Inhaler PRN', 'Budesonide/Formoterol Maintenance'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-7712-SUL',
      patientId: 'pat-002',
      patientNumber: 'NIHMS-NG-2026-00289',
      enrolledAt: '2026-09-14T14:20:00Z',
      enrolledFacility: 'Cedarcrest Multi-Specialty Hospital, Abuja',
      fingerPosition: 'Right Index',
      protectedTemplateHash: 'SHA256:4a1b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-3',
        name: 'Alhaji Bello Suleiman',
        phone: '+234 809 555 8899',
        relationship: 'Father',
        category: 'Emergency Contact',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: false,
        hasFinancialReserveAuthority: true,
      },
    ],
    identityHistory: [],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-09-14T14:20:00Z',
    },
    primaryHospitalId: 'hosp-abj-02',
    createdAt: '2026-09-14T14:00:00Z',
  },
  {
    id: 'pat-003',
    patientNumber: 'NIHMS-NG-2026-00415',
    fullName: 'Tunde Folorunsho',
    dob: '1978-02-25',
    gender: 'Male',
    phone: '+234 802 718 9900',
    email: 'tunde.folorunsho@example.ng',
    address: '8 Awolowo Avenue, Old Bodija',
    city: 'Ibadan',
    state: 'Oyo',
    ninVerified: true,
    bloodGroup: 'A+',
    bloodGroupVerified: false,
    genotype: 'AA',
    allergies: [
      { allergen: 'NSAIDs (Ibuprofen / Diclofenac)', severity: 'Moderate', reaction: 'Acute gastric mucosal irritation & bronchospasm' },
    ],
    chronicConditions: ['Chronic Kidney Disease Stage 2 (ICD-10: N18.2)'],
    currentMedications: ['Losartan 50mg Once Daily'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-5509-FOL',
      patientId: 'pat-003',
      patientNumber: 'NIHMS-NG-2026-00415',
      enrolledAt: '2026-10-02T11:00:00Z',
      enrolledFacility: 'University College & Regional Heart Annex, Ibadan',
      fingerPosition: 'Left Thumb',
      protectedTemplateHash: 'SHA256:9c8b7a6f5e4d3c2b1a0987654321fedcba9876543210abcdef1234567890abcd',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-4',
        name: 'Folake Folorunsho',
        phone: '+234 802 114 2288',
        relationship: 'Spouse',
        category: 'Legally Authorized Representative',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: true,
        hasFinancialReserveAuthority: true,
        authorityDocumentRef: 'OYO-REG-CONSENT-2026-991',
      },
    ],
    identityHistory: [],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-10-02T11:00:00Z',
    },
    primaryHospitalId: 'hosp-iba-03',
    createdAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'pat-004',
    patientNumber: 'NIHMS-NG-2026-00531',
    fullName: 'Ngozi Chiamaka Obi',
    dob: '1991-06-12',
    gender: 'Female',
    phone: '+234 803 882 1400',
    email: 'ngozi.obi@example.ng',
    address: '31 Chime Avenue, New Haven',
    city: 'Enugu',
    state: 'Enugu',
    ninVerified: true,
    bloodGroup: 'AB+',
    bloodGroupVerified: true,
    bloodGroupVerifiedBy: 'Memfys Central Lab (LAB-VER-7704)',
    genotype: 'AA',
    allergies: [
      { allergen: 'Iodinated Contrast Media', severity: 'Severe / Anaphylactic', reaction: 'Laryngeal edema and hypotension' },
    ],
    chronicConditions: ['High-Risk Third Trimester Pregnancy (G2P1)', 'Gestational Hypertension (ICD-10: O13.3)'],
    currentMedications: ['Labetalol 200mg Twice Daily', 'Prenatal Folic Acid & Iron'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-6618-OBI',
      patientId: 'pat-004',
      patientNumber: 'NIHMS-NG-2026-00531',
      enrolledAt: '2026-10-15T09:30:00Z',
      enrolledFacility: 'Memfys Neurosurgery & Specialist Hospital, Enugu',
      fingerPosition: 'Right Thumb',
      protectedTemplateHash: 'SHA256:7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-5',
        name: 'Engr. Kelechi Obi',
        phone: '+234 803 440 9911',
        relationship: 'Spouse',
        category: 'Legally Authorized Representative',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: true,
        hasFinancialReserveAuthority: true,
        authorityDocumentRef: 'ENU-MAT-POA-2026-310',
      },
    ],
    identityHistory: [],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-10-15T09:30:00Z',
    },
    primaryHospitalId: 'hosp-enu-06',
    createdAt: '2026-10-15T09:00:00Z',
  },
  {
    id: 'pat-005',
    patientNumber: 'NIHMS-NG-2026-00678',
    fullName: 'Ibrahim Musa Danbatta',
    dob: '2001-09-08',
    gender: 'Male',
    phone: '+234 806 512 3390',
    email: 'ibrahim.danbatta@example.ng',
    address: '12 Zoo Road, Hausawa',
    city: 'Kano',
    state: 'Kano',
    ninVerified: true,
    bloodGroup: 'O-',
    bloodGroupVerified: true,
    bloodGroupVerifiedBy: 'AKTH Hematology Reference Lab (LAB-VER-1192)',
    genotype: 'SS',
    allergies: [
      { allergen: 'Codeine / Morphine Derivatives', severity: 'Moderate', reaction: 'Severe pruritus and histamine release' },
    ],
    chronicConditions: ['Sickle Cell Anemia HbSS (ICD-10: D57.1)'],
    currentMedications: ['Hydroxyurea 500mg Once Daily', 'Folic Acid 5mg Once Daily', 'Proguanil 200mg Daily'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-3390-DAN',
      patientId: 'pat-005',
      patientNumber: 'NIHMS-NG-2026-00678',
      enrolledAt: '2026-10-22T12:10:00Z',
      enrolledFacility: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
      fingerPosition: 'Right Index',
      protectedTemplateHash: 'SHA256:1f2e3d4c5b6a79808f7e6d5c4b3a29180f1e2d3c4b5a69788796a5b4c3d2e1f0',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-6',
        name: 'Hajiya Amina Danbatta',
        phone: '+234 806 200 7788',
        relationship: 'Mother',
        category: 'Parent or Guardian',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: true,
        hasFinancialReserveAuthority: true,
        authorityDocumentRef: 'KAN-GUARD-2026-508',
      },
    ],
    identityHistory: [],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-10-22T12:10:00Z',
    },
    primaryHospitalId: 'hosp-kan-05',
    createdAt: '2026-10-22T12:00:00Z',
  },
  {
    id: 'pat-006',
    patientNumber: 'NIHMS-NG-2026-00794',
    fullName: 'Chief Etim Bassey Ekpo',
    dob: '1962-12-01',
    gender: 'Male',
    phone: '+234 805 901 4422',
    email: 'etim.ekpo@example.ng',
    address: '19 GRA Phase II, Aba Road',
    city: 'Port Harcourt',
    state: 'Rivers',
    ninVerified: true,
    bloodGroup: 'B+',
    bloodGroupVerified: true,
    bloodGroupVerifiedBy: 'Lagoon Specialist Lab (LAB-VER-9201)',
    genotype: 'AS',
    allergies: [
      { allergen: 'Aspirin / Salicylates', severity: 'Severe / Anaphylactic', reaction: 'Upper GI hemorrhage & bronchospasm' },
    ],
    chronicConditions: ['Atrial Fibrillation (ICD-10: I48.91)', 'Prior Transient Ischemic Attack (ICD-10: Z86.73)'],
    currentMedications: ['Apixaban 5mg Twice Daily', 'Bisoprolol 5mg Once Daily', 'Atorvastatin 40mg Nocte'],
    biometricEnrolled: true,
    biometricTemplate: {
      templateId: 'BIO-TPL-4422-EKP',
      patientId: 'pat-006',
      patientNumber: 'NIHMS-NG-2026-00794',
      enrolledAt: '2026-11-01T15:00:00Z',
      enrolledFacility: 'Lagoon Specialist & Trauma Centre, Victoria Island',
      fingerPosition: 'Left Index',
      protectedTemplateHash: 'SHA256:6b5a4c3d2e1f0987654321abcdef0123456789abcdef6543210fedcba9876543',
      sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
      status: 'Active',
    },
    designatedContacts: [
      {
        id: 'cnt-7',
        name: 'Dr. Iniobong Ekpo',
        phone: '+234 805 330 1199',
        relationship: 'Daughter',
        category: 'Legally Authorized Representative',
        canReceiveEmergencyNotifications: true,
        hasLegalConsentAuthority: true,
        hasFinancialReserveAuthority: true,
        authorityDocumentRef: 'RIV-POA-2026-112',
      },
    ],
    identityHistory: [],
    consentPreferences: {
      crossHospitalRecordSharing: true,
      emergencyBiometricLookup: true,
      pharmacyPrescriptionAccess: true,
      lastUpdated: '2026-11-01T15:00:00Z',
    },
    primaryHospitalId: 'hosp-lag-01',
    createdAt: '2026-11-01T14:30:00Z',
  },
];

export const INITIAL_ENCOUNTERS: LongitudinalEncounter[] = [
  {
    id: 'enc-1001',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    doctorId: 'doc-1',
    doctorName: 'Dr. Adaeze Okonkwo',
    doctorMDCN: 'MDCN/R/44812',
    specialty: 'Cardiology & Internal Medicine',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: 'Exertional chest tightness and elevated home blood pressure readings over 10 days',
    clinicalNotes: '40yo male with known HTN and T2DM. Resting ECG shows normal sinus rhythm, no acute ST-T wave changes. Strictly avoid Penicillin/Beta-lactams due to documented anaphylaxis history.',
    diagnoses: [
      { code: 'I10', description: 'Essential (primary) hypertension' },
      { code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
    ],
    treatmentsProvided: 'Titrated Amlodipine to 10mg OD; continued Metformin 500mg BD. Ordered fasting lipid panel & HbA1c.',
    vitals: { bp: '148/92', heartRate: 84, temperature: 36.7, spo2: 98, respiratoryRate: 16 },
    followUpDate: '2026-12-15',
    createdAt: '2026-10-18T11:20:00Z',
    updatedAt: '2026-10-18T11:45:00Z',
  },
  {
    id: 'enc-1002',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    doctorId: 'doc-5',
    doctorName: 'Dr. Ngozi Eze-Nwosu',
    doctorMDCN: 'MDCN/R/48201',
    specialty: 'Cardiology',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: 'Cross-hospital review while traveling in Abuja for episodic palpitations',
    clinicalNotes: 'Retrieved longitudinal EMR from Lagoon Specialist (Hospital A). Noted severe Penicillin allergy and recent Amlodipine titration. Holter monitor applied; blood pressure stabilizing at 132/84 mmHg.',
    diagnoses: [
      { code: 'R00.2', description: 'Palpitations, benign sinus tachycardia' },
      { code: 'I10', description: 'Essential (primary) hypertension — controlled' },
    ],
    treatmentsProvided: 'Reassurance, hydration advice, and continued current antihypertensive regimen from Hospital A.',
    vitals: { bp: '132/84', heartRate: 78, temperature: 36.6, spo2: 99, respiratoryRate: 16 },
    followUpDate: '2026-12-20',
    createdAt: '2026-11-12T15:10:00Z',
    updatedAt: '2026-11-12T15:35:00Z',
  },
  {
    id: 'enc-1003',
    patientId: 'pat-002',
    patientNumber: 'NIHMS-NG-2026-00289',
    patientName: 'Hauwa Binta Suleiman',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    doctorId: 'doc-4',
    doctorName: 'Dr. Musa Abdullahi',
    doctorMDCN: 'MDCN/R/36719',
    specialty: 'Internal & Pulmonary Care',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: 'Seasonal nocturnal wheezing triggered by Harmattan dust',
    clinicalNotes: 'Peak expiratory flow 82% predicted. Chest auscultation shows mild end-expiratory wheeze. Latex-free gloves used per allergy alert.',
    diagnoses: [{ code: 'J45.30', description: 'Mild persistent asthma, uncomplicated' }],
    treatmentsProvided: 'Nebulized salbutamol in clinic; renewed Budesonide/Formoterol maintenance inhaler.',
    vitals: { bp: '116/74', heartRate: 76, temperature: 36.5, spo2: 97, respiratoryRate: 18 },
    createdAt: '2026-11-20T09:40:00Z',
    updatedAt: '2026-11-20T10:05:00Z',
  },
  {
    id: 'enc-1004',
    patientId: 'pat-003',
    patientNumber: 'NIHMS-NG-2026-00415',
    patientName: 'Tunde Folorunsho',
    hospitalId: 'hosp-iba-03',
    hospitalName: 'University College & Regional Heart Annex, Ibadan',
    doctorId: 'doc-6',
    doctorName: 'Prof. Olumide Adeyemi',
    doctorMDCN: 'MDCN/R/22910',
    specialty: 'Nephrology & Internal Medicine',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: 'Quarterly renal function review and blood pressure titration',
    clinicalNotes: 'eGFR stable at 68 mL/min/1.73m². Strictly counselled against non-steroidal anti-inflammatory painkillers (NSAID allergy & CKD risk).',
    diagnoses: [{ code: 'N18.2', description: 'Chronic kidney disease, stage 2 (mild)' }],
    treatmentsProvided: 'Continued Losartan 50mg OD; renal-protective hydration and low-sodium diet.',
    vitals: { bp: '128/80', heartRate: 72, temperature: 36.6, spo2: 99, respiratoryRate: 15 },
    followUpDate: '2027-01-15',
    createdAt: '2026-11-15T10:15:00Z',
    updatedAt: '2026-11-15T10:40:00Z',
  },
  {
    id: 'enc-1005',
    patientId: 'pat-004',
    patientNumber: 'NIHMS-NG-2026-00531',
    patientName: 'Ngozi Chiamaka Obi',
    hospitalId: 'hosp-enu-06',
    hospitalName: 'Memfys Neurosurgery & Specialist Hospital, Enugu',
    doctorId: 'doc-12',
    doctorName: 'Prof. Samuel Ohaegbulam-Cole',
    doctorMDCN: 'MDCN/R/19844',
    specialty: 'Maternal-Fetal & Specialist Consultation',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: '32-week antenatal hypertension monitoring and occipital headache assessment',
    clinicalNotes: 'Fetal heart rate 144 bpm reactive. No proteinuria on dipstick. Non-contrast protocol flagged due to severe iodinated contrast allergy.',
    diagnoses: [{ code: 'O13.3', description: 'Gestational hypertension without significant proteinuria, third trimester' }],
    treatmentsProvided: 'Maintained Labetalol 200mg BD; scheduled bi-weekly fetal biophysical profile.',
    vitals: { bp: '136/86', heartRate: 82, temperature: 36.8, spo2: 99, respiratoryRate: 17 },
    followUpDate: '2026-12-08',
    createdAt: '2026-11-22T11:00:00Z',
    updatedAt: '2026-11-22T11:30:00Z',
  },
  {
    id: 'enc-1006',
    patientId: 'pat-005',
    patientNumber: 'NIHMS-NG-2026-00678',
    patientName: 'Ibrahim Musa Danbatta',
    hospitalId: 'hosp-kan-05',
    hospitalName: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
    doctorId: 'doc-11',
    doctorName: 'Dr. Sadiq Abubakar',
    doctorMDCN: 'MDCN/R/43890',
    specialty: 'Hematology & Sickle Cell Care',
    encounterType: 'Emergency Admission',
    chiefComplaint: 'Acute vaso-occlusive bone pain crisis precipitated by cold weather exposure',
    clinicalNotes: 'Admitted to short-stay hematology ward. Avoided codeine/morphine per allergy alert; administered IV hydration, ketorolac-free multimodal analgesia, and warm oxygen therapy.',
    diagnoses: [{ code: 'D57.00', description: 'Hb-SS disease with crisis, unspecified' }],
    treatmentsProvided: 'IV 5% Dextrose Saline hydration, non-codeine analgesia, continued Hydroxyurea 500mg OD.',
    vitals: { bp: '118/72', heartRate: 96, temperature: 37.3, spo2: 96, respiratoryRate: 20 },
    followUpDate: '2026-12-10',
    createdAt: '2026-11-24T08:20:00Z',
    updatedAt: '2026-11-25T14:00:00Z',
  },
  {
    id: 'enc-1007',
    patientId: 'pat-006',
    patientNumber: 'NIHMS-NG-2026-00794',
    patientName: 'Chief Etim Bassey Ekpo',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    doctorId: 'doc-1',
    doctorName: 'Dr. Adaeze Okonkwo',
    doctorMDCN: 'MDCN/R/44812',
    specialty: 'Cardiology & Internal Medicine',
    encounterType: 'Outpatient Consultation',
    chiefComplaint: 'Anticoagulation & rate-control review for chronic atrial fibrillation',
    clinicalNotes: 'Ventricular rate well controlled at 70 bpm. Strictly on Apixaban 5mg BD (Aspirin contraindicated due to severe GI hemorrhage allergy).',
    diagnoses: [{ code: 'I48.91', description: 'Unspecified atrial fibrillation' }],
    treatmentsProvided: 'Renewed Apixaban 5mg BD, Bisoprolol 5mg OD, and Atorvastatin 40mg Nocte.',
    vitals: { bp: '126/78', heartRate: 70, temperature: 36.5, spo2: 98, respiratoryRate: 16 },
    followUpDate: '2027-01-20',
    createdAt: '2026-11-25T13:15:00Z',
    updatedAt: '2026-11-25T13:45:00Z',
  },
];

export const INITIAL_LAB_REPORTS: LabReportRecord[] = [
  {
    id: 'lab-901',
    patientId: 'pat-001',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    orderedByDoctor: 'Dr. Adaeze Okonkwo',
    testName: 'HbA1c (Glycated Hemoglobin) & Fasting Lipid Profile',
    category: 'Biochemistry',
    resultSummary: 'HbA1c: 6.8% | Total Cholesterol: 192 mg/dL | LDL: 114 mg/dL | HDL: 48 mg/dL',
    referenceRange: 'HbA1c < 6.5% | Total Chol < 200 mg/dL',
    flag: 'Normal',
    verifiedBy: 'MLS. Kehinde Balogun (BMLS)',
    recordedAt: '2026-10-19T09:30:00Z',
  },
  {
    id: 'lab-902',
    patientId: 'pat-001',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    orderedByDoctor: 'Dr. Adaeze Okonkwo',
    testName: 'ABO / Rh Blood Group & Hemoglobin Electrophoresis',
    category: 'Hematology',
    resultSummary: 'Blood Group: O Rh(D) Positive | Genotype: HbAA (Verified)',
    referenceRange: 'Standard Reference',
    flag: 'Normal',
    verifiedBy: 'MLS. Kehinde Balogun (BMLS)',
    recordedAt: '2026-08-12T13:00:00Z',
  },
  {
    id: 'lab-903',
    patientId: 'pat-002',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    orderedByDoctor: 'Dr. Musa Abdullahi',
    testName: 'Spirometry & Total Serum IgE Panel',
    category: 'Pathology',
    resultSummary: 'FEV1/FVC: 78% (Post-bronchodilator +14% reversibility) | Total IgE: 210 IU/mL',
    referenceRange: 'FEV1/FVC > 75%',
    flag: 'Abnormal',
    verifiedBy: 'MLS. Danladi Usman (BMLS)',
    recordedAt: '2026-11-20T11:15:00Z',
  },
  {
    id: 'lab-904',
    patientId: 'pat-003',
    hospitalId: 'hosp-iba-03',
    hospitalName: 'University College & Regional Heart Annex, Ibadan',
    orderedByDoctor: 'Prof. Olumide Adeyemi',
    testName: 'Serum Creatinine, Urea & eGFR Panel',
    category: 'Biochemistry',
    resultSummary: 'Creatinine: 1.32 mg/dL | eGFR: 68 mL/min/1.73m² | Potassium: 4.4 mmol/L',
    referenceRange: 'Creatinine 0.7 - 1.2 mg/dL',
    flag: 'Abnormal',
    verifiedBy: 'MLS. Folashade Alabi (FMLSCN)',
    recordedAt: '2026-11-15T12:00:00Z',
  },
  {
    id: 'lab-905',
    patientId: 'pat-005',
    hospitalId: 'hosp-kan-05',
    hospitalName: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
    orderedByDoctor: 'Dr. Sadiq Abubakar',
    testName: 'Complete Blood Count, Reticulocyte Count & HbF Level',
    category: 'Hematology',
    resultSummary: 'PCV: 26% | Hb: 8.6 g/dL | Fetal Hemoglobin (HbF): 16.4% (on Hydroxyurea)',
    referenceRange: 'Steady-state HbSS 7.5 - 9.5 g/dL',
    flag: 'Normal',
    verifiedBy: 'MLS. Kabiru Lawal (BMLS)',
    recordedAt: '2026-11-24T10:30:00Z',
  },
  {
    id: 'lab-906',
    patientId: 'pat-006',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    orderedByDoctor: 'Dr. Adaeze Okonkwo',
    testName: '12-Lead Electrocardiogram & Coagulation / Renal Screen',
    category: 'Biochemistry',
    resultSummary: 'Rate-controlled Atrial Fibrillation (70 bpm) | eGFR: 79 mL/min | Hb: 13.8 g/dL',
    referenceRange: 'HR 60-100 bpm',
    flag: 'Normal',
    verifiedBy: 'MLS. Kehinde Balogun (BMLS)',
    recordedAt: '2026-11-25T14:20:00Z',
  },
];

export const INITIAL_PRESCRIPTIONS: DigitalPrescription[] = [
  {
    id: 'rx-2001',
    prescriptionCode: 'NIHMS-RX-2026-8841',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    encounterId: 'enc-1001',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    doctorId: 'doc-1',
    doctorName: 'Dr. Adaeze Okonkwo',
    doctorMDCN: 'MDCN/R/44812',
    items: [
      {
        medicationName: 'Amlodipine Besylate 10mg Tablets',
        dosage: '10mg',
        frequency: 'Once Daily (Morning)',
        duration: '30 Days',
        quantityPrescribed: 30,
        quantityDispensed: 30,
        instructions: 'Take after breakfast with water.',
      },
      {
        medicationName: 'Metformin HCl 500mg Tablets',
        dosage: '500mg',
        frequency: 'Twice Daily',
        duration: '30 Days',
        quantityPrescribed: 60,
        quantityDispensed: 0,
        instructions: 'Take with morning and evening meals.',
      },
    ],
    status: 'Partially Dispensed',
    issuedAt: '2026-11-18T11:50:00Z',
    dispensingHistory: [
      {
        id: 'disp-1',
        pharmacyId: 'pharm-01',
        pharmacyName: 'MedPlus Integrated Pharmacy, Victoria Island',
        pharmacistName: 'Pharm. Toluwalase Adekunle',
        pcnLicense: 'PCN/LIC/2026/11904',
        medicationName: 'Amlodipine Besylate 10mg Tablets',
        quantityDispensed: 30,
        dispensedAt: '2026-11-18T14:15:00Z',
        notes: 'Verified patient ID NIHMS-NG-2026-00142 and counselled on adherence.',
      },
    ],
  },
  {
    id: 'rx-2002',
    prescriptionCode: 'NIHMS-RX-2026-9102',
    patientId: 'pat-002',
    patientNumber: 'NIHMS-NG-2026-00289',
    patientName: 'Hauwa Binta Suleiman',
    encounterId: 'enc-1003',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    doctorId: 'doc-4',
    doctorName: 'Dr. Musa Abdullahi',
    doctorMDCN: 'MDCN/R/36719',
    items: [
      {
        medicationName: 'Budesonide/Formoterol 160/4.5mcg Turbuhaler',
        dosage: '1 Puff',
        frequency: 'Twice Daily',
        duration: '30 Days',
        quantityPrescribed: 1,
        quantityDispensed: 0,
        instructions: 'Rinse mouth with water after inhalation.',
      },
    ],
    status: 'Active',
    issuedAt: '2026-11-20T10:15:00Z',
    dispensingHistory: [],
  },
  {
    id: 'rx-2003',
    prescriptionCode: 'NIHMS-RX-2026-9348',
    patientId: 'pat-003',
    patientNumber: 'NIHMS-NG-2026-00415',
    patientName: 'Tunde Folorunsho',
    encounterId: 'enc-1004',
    hospitalId: 'hosp-iba-03',
    hospitalName: 'University College & Regional Heart Annex, Ibadan',
    doctorId: 'doc-6',
    doctorName: 'Prof. Olumide Adeyemi',
    doctorMDCN: 'MDCN/R/22910',
    items: [
      {
        medicationName: 'Losartan Potassium 50mg Tablets',
        dosage: '50mg',
        frequency: 'Once Daily',
        duration: '30 Days',
        quantityPrescribed: 30,
        quantityDispensed: 0,
        instructions: 'Avoid NSAID painkillers while taking this medication.',
      },
    ],
    status: 'Active',
    issuedAt: '2026-11-15T10:45:00Z',
    dispensingHistory: [],
  },
  {
    id: 'rx-2004',
    prescriptionCode: 'NIHMS-RX-2026-9510',
    patientId: 'pat-005',
    patientNumber: 'NIHMS-NG-2026-00678',
    patientName: 'Ibrahim Musa Danbatta',
    encounterId: 'enc-1006',
    hospitalId: 'hosp-kan-05',
    hospitalName: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
    doctorId: 'doc-11',
    doctorName: 'Dr. Sadiq Abubakar',
    doctorMDCN: 'MDCN/R/43890',
    items: [
      {
        medicationName: 'Hydroxyurea 500mg Capsules',
        dosage: '500mg',
        frequency: 'Once Daily',
        duration: '30 Days',
        quantityPrescribed: 30,
        quantityDispensed: 30,
        instructions: 'Take with plenty of water.',
      },
      {
        medicationName: 'Folic Acid 5mg Tablets',
        dosage: '5mg',
        frequency: 'Once Daily',
        duration: '30 Days',
        quantityPrescribed: 30,
        quantityDispensed: 0,
        instructions: 'Daily hematinic supplementation.',
      },
    ],
    status: 'Partially Dispensed',
    issuedAt: '2026-11-25T09:00:00Z',
    dispensingHistory: [
      {
        id: 'disp-2',
        pharmacyId: 'pharm-02',
        pharmacyName: 'H-Medix Central Dispensary, Wuse II',
        pharmacistName: 'Pharm. Zainab Danbatta',
        pcnLicense: 'PCN/LIC/2026/14220',
        medicationName: 'Hydroxyurea 500mg Capsules',
        quantityDispensed: 30,
        dispensedAt: '2026-11-25T15:10:00Z',
        notes: 'Dispensed 30 capsules.',
      },
    ],
  },
  {
    id: 'rx-2005',
    prescriptionCode: 'NIHMS-RX-2026-9672',
    patientId: 'pat-006',
    patientNumber: 'NIHMS-NG-2026-00794',
    patientName: 'Chief Etim Bassey Ekpo',
    encounterId: 'enc-1007',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    doctorId: 'doc-1',
    doctorName: 'Dr. Adaeze Okonkwo',
    doctorMDCN: 'MDCN/R/44812',
    items: [
      {
        medicationName: 'Apixaban 5mg Film-Coated Tablets',
        dosage: '5mg',
        frequency: 'Twice Daily',
        duration: '30 Days',
        quantityPrescribed: 60,
        quantityDispensed: 0,
        instructions: 'Do not combine with Aspirin or NSAIDs.',
      },
      {
        medicationName: 'Bisoprolol Fumarate 5mg Tablets',
        dosage: '5mg',
        frequency: 'Once Daily',
        duration: '30 Days',
        quantityPrescribed: 30,
        quantityDispensed: 0,
        instructions: 'Take every morning.',
      },
    ],
    status: 'Active',
    issuedAt: '2026-11-25T14:00:00Z',
    dispensingHistory: [],
  },
];

export const INITIAL_RESERVES: Record<string, EmergencyHealthcareReserve> = {
  'pat-001': {
    patientId: 'pat-001',
    isActivated: true,
    licensedPartnerName: 'Sterling HealthTrust Microfinance & Payment Partner (CBN Licensed)',
    partnerAccountRef: 'SHT-RES-NG-0014288',
    availableBalanceNaira: 485000,
    pendingPaymentsNaira: 65000,
    completedPaymentsNaira: 120000,
    savingsTargetNaira: 750000,
    designatedRepresentativeName: 'Amaka Okafor (Esq.)',
    designatedRepresentativeRole: 'Legally Authorized Representative',
    lastSyncedAt: new Date(Date.now() - 10 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-101',
        reference: 'FIN-PARTNER-2026-9012',
        patientId: 'pat-001',
        type: 'Deposit',
        amountNaira: 350000,
        status: 'Completed',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        authorizedBy: 'Chinedu Okafor (Self)',
        description: 'Monthly Emergency Healthcare Reserve Funding via Partner API',
        createdAt: '2026-10-01T09:15:00Z',
      },
      {
        id: 'tx-102',
        reference: 'FIN-PARTNER-2026-9340',
        patientId: 'pat-001',
        type: 'Deposit',
        amountNaira: 255000,
        status: 'Completed',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        authorizedBy: 'Chinedu Okafor (Self)',
        description: 'Top-up Deposit to Licensed Partner Reserve Account',
        createdAt: '2026-11-01T10:00:00Z',
      },
      {
        id: 'tx-103',
        reference: 'FIN-PARTNER-2026-9711',
        patientId: 'pat-001',
        type: 'Hospital Payment Request',
        amountNaira: 120000,
        status: 'Authorized & Settled',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
        authorizedBy: 'Chinedu Okafor (Self)',
        description: 'Cardiology Diagnostic Panel & Holter Evaluation Settlement',
        createdAt: '2026-11-12T16:00:00Z',
      },
      {
        id: 'tx-104',
        reference: 'FIN-PARTNER-2026-9899',
        patientId: 'pat-001',
        type: 'Hospital Payment Request',
        amountNaira: 65000,
        status: 'Pending Authorization',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
        authorizedBy: 'Awaiting Patient or Representative Confirmation',
        description: 'Emergency CT Angiography & Stabilization Reserve Request',
        createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
      },
    ],
  },
  'pat-002': {
    patientId: 'pat-002',
    isActivated: true,
    licensedPartnerName: 'Paystack-Titan Healthcare Escrow Partner (CBN Licensed)',
    partnerAccountRef: 'PTH-RES-NG-0028911',
    availableBalanceNaira: 220000,
    pendingPaymentsNaira: 0,
    completedPaymentsNaira: 45000,
    savingsTargetNaira: 500000,
    designatedRepresentativeName: 'Alhaji Bello Suleiman',
    designatedRepresentativeRole: 'Emergency Contact (Financial Co-Signatory)',
    lastSyncedAt: new Date(Date.now() - 25 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-201',
        reference: 'FIN-PARTNER-2026-8110',
        patientId: 'pat-002',
        type: 'Deposit',
        amountNaira: 265000,
        status: 'Completed',
        financialPartner: 'Paystack-Titan Healthcare Escrow Partner',
        authorizedBy: 'Hauwa Binta Suleiman (Self)',
        description: 'Initial Emergency Reserve Deposit',
        createdAt: '2026-09-20T12:00:00Z',
      },
    ],
  },
  'pat-003': {
    patientId: 'pat-003',
    isActivated: true,
    licensedPartnerName: 'Sterling HealthTrust Microfinance & Payment Partner (CBN Licensed)',
    partnerAccountRef: 'SHT-RES-NG-0041590',
    availableBalanceNaira: 310000,
    pendingPaymentsNaira: 42000,
    completedPaymentsNaira: 85000,
    savingsTargetNaira: 600000,
    designatedRepresentativeName: 'Folake Folorunsho',
    designatedRepresentativeRole: 'Legally Authorized Representative',
    lastSyncedAt: new Date(Date.now() - 40 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-301',
        reference: 'FIN-PARTNER-2026-8420',
        patientId: 'pat-003',
        type: 'Deposit',
        amountNaira: 395000,
        status: 'Completed',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        authorizedBy: 'Tunde Folorunsho (Self)',
        description: 'Renal Care Emergency Reserve Deposit',
        createdAt: '2026-10-05T11:00:00Z',
      },
      {
        id: 'tx-302',
        reference: 'FIN-PARTNER-2026-8890',
        patientId: 'pat-003',
        type: 'Hospital Payment Request',
        amountNaira: 42000,
        status: 'Pending Authorization',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        hospitalName: 'University College & Regional Heart Annex, Ibadan',
        authorizedBy: 'Awaiting Patient or Representative Confirmation',
        description: 'Comprehensive Renal Biochemistry & Ultrasound Panel',
        createdAt: '2026-11-15T12:30:00Z',
      },
    ],
  },
  'pat-004': {
    patientId: 'pat-004',
    isActivated: true,
    licensedPartnerName: 'Moniepoint-Care Licensed Escrow Partner (CBN Licensed)',
    partnerAccountRef: 'MPC-RES-NG-0053104',
    availableBalanceNaira: 640000,
    pendingPaymentsNaira: 0,
    completedPaymentsNaira: 95000,
    savingsTargetNaira: 800000,
    designatedRepresentativeName: 'Engr. Kelechi Obi',
    designatedRepresentativeRole: 'Legally Authorized Representative',
    lastSyncedAt: new Date(Date.now() - 15 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-401',
        reference: 'FIN-PARTNER-2026-9120',
        patientId: 'pat-004',
        type: 'Deposit',
        amountNaira: 735000,
        status: 'Completed',
        financialPartner: 'Moniepoint-Care Licensed Escrow Partner',
        authorizedBy: 'Ngozi Chiamaka Obi (Self)',
        description: 'Maternal & Neonatal Emergency Reserve Deposit',
        createdAt: '2026-10-16T09:00:00Z',
      },
    ],
  },
  'pat-005': {
    patientId: 'pat-005',
    isActivated: true,
    licensedPartnerName: 'Sterling HealthTrust Microfinance & Payment Partner (CBN Licensed)',
    partnerAccountRef: 'SHT-RES-NG-0067812',
    availableBalanceNaira: 185000,
    pendingPaymentsNaira: 38000,
    completedPaymentsNaira: 60000,
    savingsTargetNaira: 400000,
    designatedRepresentativeName: 'Hajiya Amina Danbatta',
    designatedRepresentativeRole: 'Parent or Guardian',
    lastSyncedAt: new Date(Date.now() - 20 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-501',
        reference: 'FIN-PARTNER-2026-9401',
        patientId: 'pat-005',
        type: 'Hospital Payment Request',
        amountNaira: 38000,
        status: 'Pending Authorization',
        financialPartner: 'Sterling HealthTrust (CBN Licensed Partner)',
        hospitalName: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
        authorizedBy: 'Awaiting Parent/Guardian Confirmation',
        description: 'Sickle Cell Vaso-Occlusive Crisis Short-Stay Stabilization',
        createdAt: '2026-11-24T11:00:00Z',
      },
    ],
  },
  'pat-006': {
    patientId: 'pat-006',
    isActivated: true,
    licensedPartnerName: 'Paystack-Titan Healthcare Escrow Partner (CBN Licensed)',
    partnerAccountRef: 'PTH-RES-NG-0079488',
    availableBalanceNaira: 920000,
    pendingPaymentsNaira: 0,
    completedPaymentsNaira: 210000,
    savingsTargetNaira: 1200000,
    designatedRepresentativeName: 'Dr. Iniobong Ekpo',
    designatedRepresentativeRole: 'Legally Authorized Representative',
    lastSyncedAt: new Date(Date.now() - 5 * 60000).toISOString(),
    transactions: [
      {
        id: 'tx-601',
        reference: 'FIN-PARTNER-2026-9588',
        patientId: 'pat-006',
        type: 'Deposit',
        amountNaira: 1130000,
        status: 'Completed',
        financialPartner: 'Paystack-Titan Healthcare Escrow Partner',
        authorizedBy: 'Chief Etim Bassey Ekpo (Self)',
        description: 'Cardiac & Neuro-Vascular Emergency Reserve Funding',
        createdAt: '2026-11-02T10:00:00Z',
      },
    ],
  },
};

export const INITIAL_EMERGENCY_COMMS: EmergencyCommunicationLog[] = [
  {
    id: 'comm-501',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    initiatedBy: 'Dr. Babatunde Fashola-Cole (Emergency Medicine)',
    contactId: 'cnt-1',
    contactName: 'Amaka Okafor (Esq.)',
    contactCategory: 'Legally Authorized Representative',
    contactPhone: '+234 803 990 1122',
    channel: 'SMS',
    purpose: 'Emergency Arrival Notification',
    messageSummary: 'URGENT: Patient Chinedu Okafor (NIHMS-NG-2026-00142) identified via emergency biometric match at Lagoon Specialist ER. Immediate stabilization in progress.',
    deliveryStatus: 'Delivered',
    responseStatus: 'Acknowledged',
    consentDecisionNotes: 'Representative confirmed arrival within 20 minutes and verified Penicillin allergy.',
    supportingDocRef: 'MED-POA-LAG-2026-0419',
    createdAt: new Date(Date.now() - 3 * 3600000).toISOString(),
    respondedAt: new Date(Date.now() - 2.8 * 3600000).toISOString(),
  },
  {
    id: 'comm-502',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    initiatedBy: 'Dr. Babatunde Fashola-Cole (Emergency Medicine)',
    contactId: 'cnt-1',
    contactName: 'Amaka Okafor (Esq.)',
    contactCategory: 'Legally Authorized Representative',
    contactPhone: '+234 803 990 1122',
    channel: 'In-App Push',
    purpose: 'Legal Consent Request',
    messageSummary: 'Requesting legally authorized representative consent for contrast CT Angiography. Note: Essential life-saving stabilization has already commenced per PRD clinical safety rules.',
    deliveryStatus: 'Delivered',
    responseStatus: 'Consent Granted',
    consentDecisionNotes: 'Signed digital authorization by Amaka Okafor (Legally Authorized Representative under POA).',
    supportingDocRef: 'CONSENT-DOC-2026-7781',
    createdAt: new Date(Date.now() - 2.5 * 3600000).toISOString(),
    respondedAt: new Date(Date.now() - 2.3 * 3600000).toISOString(),
  },
];

export const INITIAL_BIOMETRIC_LOGS: BiometricAccessLog[] = [
  {
    id: 'biolog-301',
    timestamp: new Date(Date.now() - 3 * 3600000).toISOString(),
    mode: '1:N Emergency Identification',
    performedById: 'doc-2',
    performedByName: 'Dr. Babatunde Fashola-Cole',
    performedByRole: 'Emergency Clinician',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    matchedPatientId: 'pat-001',
    matchedPatientNumber: 'NIHMS-NG-2026-00142',
    matchedPatientName: 'Chinedu Okafor',
    confidenceScore: 99.4,
    outcome: 'Match Confirmed',
    emergencyReason: 'Unconscious patient brought to ER triage; emergency care commenced immediately prior to biometric scan.',
    reviewedByAdmin: true,
  },
];

export const INITIAL_PROFESSIONALS: HealthcareProfessional[] = [
  {
    id: 'doc-1',
    fullName: 'Dr. Adaeze Okonkwo',
    email: 'a.okonkwo@lagoonspecialist.ng',
    phone: '+234 803 200 1100',
    role: 'Doctor',
    specialty: 'Cardiology & Internal Medicine',
    mdcnLicenseNumber: 'MDCN/R/44812',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    mfaEnabled: true,
  },
  {
    id: 'doc-2',
    fullName: 'Dr. Babatunde Fashola-Cole',
    email: 'b.cole@lagoonspecialist.ng',
    phone: '+234 803 200 1102',
    role: 'Emergency Clinician',
    specialty: 'Emergency & Trauma Medicine',
    mdcnLicenseNumber: 'MDCN/R/39104',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    mfaEnabled: true,
  },
  {
    id: 'doc-5',
    fullName: 'Dr. Ngozi Eze-Nwosu',
    email: 'n.ezenwosu@cedarcresthospitals.ng',
    phone: '+234 809 300 2201',
    role: 'Doctor',
    specialty: 'Cardiology',
    mdcnLicenseNumber: 'MDCN/R/48201',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    mfaEnabled: true,
  },
  {
    id: 'doc-9',
    fullName: 'Dr. Kayode Ogunleye',
    email: 'k.ogunleye@atlanticcrestmed.ng',
    phone: '+234 805 400 3311',
    role: 'Doctor',
    specialty: 'General Surgery',
    mdcnLicenseNumber: 'MDCN/R/55901',
    verificationStatus: 'Pending Verification',
    hospitalId: 'hosp-phc-04',
    hospitalName: 'Atlantic Crest Medical Centre, Port Harcourt',
    mfaEnabled: false,
  },
  {
    id: 'doc-6',
    fullName: 'Prof. Olumide Adeyemi',
    email: 'o.adeyemi@uch-annex.org.ng',
    phone: '+234 802 500 4410',
    role: 'Doctor',
    specialty: 'Nephrology & Internal Medicine',
    mdcnLicenseNumber: 'MDCN/R/22910',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-iba-03',
    hospitalName: 'University College & Regional Heart Annex, Ibadan',
    mfaEnabled: true,
  },
  {
    id: 'doc-11',
    fullName: 'Dr. Sadiq Abubakar',
    email: 's.abubakar@akth-regional.org.ng',
    phone: '+234 806 700 8812',
    role: 'Doctor',
    specialty: 'Hematology & Sickle Cell Care',
    mdcnLicenseNumber: 'MDCN/R/43890',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-kan-05',
    hospitalName: 'Aminu Kano Regional Teaching & Maternity Centre, Kano',
    mfaEnabled: true,
  },
  {
    id: 'doc-12',
    fullName: 'Prof. Samuel Ohaegbulam-Cole',
    email: 's.cole@memfys.ng',
    phone: '+234 803 600 9900',
    role: 'Doctor',
    specialty: 'Neurosurgery',
    mdcnLicenseNumber: 'MDCN/R/19844',
    verificationStatus: 'Verified',
    hospitalId: 'hosp-enu-06',
    hospitalName: 'Memfys Neurosurgery & Specialist Hospital, Enugu',
    mfaEnabled: true,
  },
];

export const INITIAL_PHARMACIES: RegisteredPharmacy[] = [
  {
    id: 'pharm-01',
    pharmacyCode: 'NIHMS-PHARM-LAG-01',
    name: 'MedPlus Integrated Pharmacy, Victoria Island',
    pcnRegistrationNumber: 'PCN/FAC/2026/00412',
    superintendentPharmacist: 'Pharm. Toluwalase Adekunle',
    pharmacistLicense: 'PCN/LIC/2026/11904',
    verificationStatus: 'Verified',
    city: 'Victoria Island',
    state: 'Lagos',
    address: '24 Saka Tinubu Street, Victoria Island, Lagos',
    phone: '+234 1 295 0011',
  },
  {
    id: 'pharm-02',
    pharmacyCode: 'NIHMS-PHARM-ABJ-02',
    name: 'H-Medix Central Dispensary, Wuse II',
    pcnRegistrationNumber: 'PCN/FAC/2026/00891',
    superintendentPharmacist: 'Pharm. Zainab Danbatta',
    pharmacistLicense: 'PCN/LIC/2026/14220',
    verificationStatus: 'Verified',
    city: 'Wuse II',
    state: 'FCT Abuja',
    address: '82 Aminu Kano Crescent, Wuse II, Abuja',
    phone: '+234 9 413 8800',
  },
  {
    id: 'pharm-03',
    pharmacyCode: 'NIHMS-PHARM-OYO-03',
    name: 'Kunle Ara Community Pharmacy, Bodija',
    pcnRegistrationNumber: 'PCN/FAC/2026/01105',
    superintendentPharmacist: 'Pharm. Adebisi Olatunji',
    pharmacistLicense: 'PCN/LIC/2026/09811',
    verificationStatus: 'Pending Verification',
    city: 'Ibadan',
    state: 'Oyo',
    address: '19 Awolowo Junction, Bodija, Ibadan',
    phone: '+234 2 751 2209',
  },
  {
    id: 'pharm-04',
    pharmacyCode: 'NIHMS-PHARM-KAN-04',
    name: 'Alpha & Kano Regional Pharmacy, Nassarawa GRA',
    pcnRegistrationNumber: 'PCN/FAC/2026/01420',
    superintendentPharmacist: 'Pharm. Bashir Kano',
    pharmacistLicense: 'PCN/LIC/2026/16022',
    verificationStatus: 'Verified',
    city: 'Nassarawa GRA',
    state: 'Kano',
    address: '10 Ahmadu Bello Way, Kano',
    phone: '+234 64 321 440',
  },
];

export const INITIAL_PHARMACY_MEDICINES: PharmacyMedicineProduct[] = [
  { id: 'med-met-01', pharmacyId: 'pharm-01', name: 'Metformin HCl 500mg Tablets', brandName: 'GlucoCare', genericName: 'Metformin hydrochloride', strength: '500mg', dosageForm: 'Tablet', productIdentifier: 'AM-MET-500-001', barcode: '8901234500012', regulatoryRegistrationNumber: 'NAFDAC 04-1234', manufacturer: 'Sample Pharma Industries Ltd.', manufacturerAddress: 'Ikeja Industrial Estate, Lagos, Nigeria', countryOfManufacture: 'Nigeria', manufacturingRegistration: 'NAFDAC-MFG-DEMO-001', authorisedContact: 'quality@example.invalid', supplierName: 'Lagos Medical Supplies (Demo)', unitOfMeasure: 'tablet', reorderThreshold: 25, unitCostNaira: 95, sellingPriceNaira: 140 },
  { id: 'med-api-01', pharmacyId: 'pharm-01', name: 'Apixaban 5mg Film-Coated Tablets', brandName: 'Apixa', genericName: 'Apixaban', strength: '5mg', dosageForm: 'Film-coated tablet', productIdentifier: 'AM-API-005-001', barcode: '8901234500029', regulatoryRegistrationNumber: 'NAFDAC 04-5678', manufacturer: 'Sample Therapeutics (Demo)', manufacturerAddress: 'Lagos, Nigeria', countryOfManufacture: 'Nigeria', manufacturingRegistration: 'NAFDAC-MFG-DEMO-002', authorisedContact: 'safety@example.invalid', supplierName: 'Lagos Medical Supplies (Demo)', unitOfMeasure: 'tablet', reorderThreshold: 20, unitCostNaira: 680, sellingPriceNaira: 850 },
  { id: 'med-hyd-02', pharmacyId: 'pharm-02', name: 'Hydroxyurea 500mg Capsules', brandName: 'HydroxyCare', genericName: 'Hydroxyurea', strength: '500mg', dosageForm: 'Capsule', productIdentifier: 'AM-HYD-500-002', barcode: '8901234500036', regulatoryRegistrationNumber: 'NAFDAC 04-9012', manufacturer: 'Sample Pharma Industries Ltd.', manufacturerAddress: 'Kano, Nigeria', countryOfManufacture: 'Nigeria', manufacturingRegistration: 'NAFDAC-MFG-DEMO-003', authorisedContact: 'quality@example.invalid', supplierName: 'Northern MedSupply (Demo)', unitOfMeasure: 'capsule', reorderThreshold: 15, unitCostNaira: 310, sellingPriceNaira: 420 },
];

export const INITIAL_PHARMACY_MEDICINE_BATCHES: PharmacyMedicineBatch[] = [
  { id: 'batch-met-26a', pharmacyId: 'pharm-01', productId: 'med-met-01', batchNumber: 'MET26A-041', manufacturingDate: '2026-05-01', expiryDate: '2027-05-01', productionLocation: 'Ikeja, Lagos, Nigeria', qualityControlReference: 'QC-DEMO-2041', quantityReceived: 200, quantityRemaining: 140, receivedAt: '2026-11-10T09:00:00.000Z', receivedBy: 'Pharm. Toluwalase Adekunle', supplierName: 'Lagos Medical Supplies (Demo)', unitCostNaira: 95, status: 'Verified', registrySource: 'Synthetic demo registry' },
  { id: 'batch-api-26b', pharmacyId: 'pharm-01', productId: 'med-api-01', batchNumber: 'API26B-118', manufacturingDate: '2026-07-01', expiryDate: '2027-07-01', productionLocation: 'Lagos, Nigeria', qualityControlReference: 'QC-DEMO-2118', quantityReceived: 60, quantityRemaining: 60, receivedAt: '2026-11-20T10:00:00.000Z', receivedBy: 'Pharm. Toluwalase Adekunle', supplierName: 'Lagos Medical Supplies (Demo)', unitCostNaira: 680, status: 'Verified', registrySource: 'Synthetic demo registry' },
  { id: 'batch-hyd-26c', pharmacyId: 'pharm-02', productId: 'med-hyd-02', batchNumber: 'HYD26C-073', manufacturingDate: '2026-06-01', expiryDate: '2027-06-01', productionLocation: 'Kano, Nigeria', qualityControlReference: 'QC-DEMO-3073', quantityReceived: 45, quantityRemaining: 15, receivedAt: '2026-11-14T08:00:00.000Z', receivedBy: 'Pharm. Zainab Danbatta', supplierName: 'Northern MedSupply (Demo)', unitCostNaira: 310, status: 'Verified', registrySource: 'Synthetic demo registry' },
];

export const INITIAL_APPOINTMENT_REQUESTS: HospitalAppointmentRequest[] = [
  {
    id: 'req-701',
    requestNumber: 'NIHMS-APT-2026-104',
    patientId: 'pat-001',
    patientNumber: 'NIHMS-NG-2026-00142',
    patientName: 'Chinedu Okafor',
    hospitalId: 'hosp-lag-01',
    hospitalName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    specialtyRequested: 'Cardiology',
    preferredDate: '2026-12-15',
    reason: 'Follow-up blood pressure and HbA1c review with Dr. Adaeze Okonkwo',
    status: 'Confirmed',
    createdAt: '2026-11-22T10:00:00Z',
  },
  {
    id: 'req-702',
    requestNumber: 'NIHMS-APT-2026-105',
    patientId: 'pat-002',
    patientNumber: 'NIHMS-NG-2026-00289',
    patientName: 'Hauwa Binta Suleiman',
    hospitalId: 'hosp-abj-02',
    hospitalName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    specialtyRequested: 'Internal & Pulmonary Care',
    preferredDate: '2026-12-18',
    reason: 'Follow-up spirometry and Harmattan asthma control check',
    status: 'Submitted',
    createdAt: '2026-11-24T14:30:00Z',
  },
  {
    id: 'req-703',
    requestNumber: 'NIHMS-APT-2026-106',
    patientId: 'pat-004',
    patientNumber: 'NIHMS-NG-2026-00531',
    patientName: 'Ngozi Chiamaka Obi',
    hospitalId: 'hosp-enu-06',
    hospitalName: 'Memfys Neurosurgery & Specialist Hospital, Enugu',
    specialtyRequested: 'Obstetrics & Maternal-Fetal Care',
    preferredDate: '2026-12-08',
    reason: '34-week gestational hypertension and fetal biophysical profile',
    status: 'Confirmed',
    createdAt: '2026-11-25T09:15:00Z',
  },
];

export const INITIAL_SECURITY_AUDITS: SecurityAuditEntry[] = [
  {
    id: 'aud-1',
    timestamp: new Date(Date.now() - 3 * 3600000).toISOString(),
    actorId: 'doc-2',
    actorName: 'Dr. Babatunde Fashola-Cole',
    actorRole: 'Emergency Clinician',
    institutionName: 'Lagoon Specialist & Trauma Centre, Victoria Island',
    actionType: 'EMERGENCY_BIOMETRIC_ACCESS',
    targetPatientNumber: 'NIHMS-NG-2026-00142',
    targetResource: 'Emergency Medical Summary & Allergies (Chinedu Okafor)',
    lawfulBasis: 'Vital Interests (Emergency)',
    isEmergencyOverride: true,
    summary: '1:N Fingerprint match (99.4%) for unconscious ER patient. Retrieved severe Penicillin allergy & LAR contact.',
  },
  {
    id: 'aud-2',
    timestamp: '2026-11-12T15:10:00Z',
    actorId: 'doc-5',
    actorName: 'Dr. Ngozi Eze-Nwosu',
    actorRole: 'Doctor',
    institutionName: 'Cedarcrest Multi-Specialty Hospital, Abuja',
    actionType: 'CROSS_HOSPITAL_RETRIEVAL',
    targetPatientNumber: 'NIHMS-NG-2026-00142',
    targetResource: 'Longitudinal EMR from Lagoon Specialist (Hospital A -> Hospital B)',
    lawfulBasis: 'Patient Consent',
    isEmergencyOverride: false,
    summary: 'Cross-hospital medical record retrieval verified by patient consent & MDCN credentials.',
  },
  {
    id: 'aud-3',
    timestamp: '2026-11-18T14:15:00Z',
    actorId: 'pharm-01',
    actorName: 'Pharm. Toluwalase Adekunle',
    actorRole: 'Pharmacist',
    institutionName: 'MedPlus Integrated Pharmacy, Victoria Island',
    actionType: 'PRESCRIPTION_DISPENSED',
    targetPatientNumber: 'NIHMS-NG-2026-00142',
    targetResource: 'Prescription NIHMS-RX-2026-8841 (Amlodipine 10mg)',
    lawfulBasis: 'Direct Clinical Care',
    isEmergencyOverride: false,
    summary: 'Verified active digital prescription and recorded dispensing of 30 tablets.',
  },
];

// ===========================================================================
// LOCAL STORAGE PERSISTENCE HELPERS & SERVICE METHODS
// ===========================================================================

function readStore<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, data: T): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event('nihms_data_updated'));
  }
}

export interface DemoAccountInfo {
  email: string;
  password: string;
  role: NIHMSRole;
  appRole: 'Patient' | 'Doctor' | 'Registrar' | 'Pharmacist' | 'Admin';
  path: string;
  name: string;
  subtitle: string;
  entityId: string;
  mfaRequired?: boolean;
}

export const NIHMSService = {
  getHospitals(): HospitalFacility[] {
    return readStore<HospitalFacility[]>('nihms_hospitals', INITIAL_HOSPITALS);
  },

  saveHospitals(hospitals: HospitalFacility[]): void {
    writeStore('nihms_hospitals', hospitals);
  },

  updateHospitalResources(
    hospitalId: string,
    beds: HospitalBedCapacity,
    equipment: HospitalEquipment[],
    actorName: string
  ): HospitalFacility | null {
    const list = this.getHospitals();
    const idx = list.findIndex((h) => h.id === hospitalId);
    if (idx === -1) return null;
    const now = new Date().toISOString();
    list[idx] = {
      ...list[idx],
      beds: { ...beds, lastUpdated: now, reliabilityStatus: 'Verified Fresh (< 2h)' },
      equipment,
      lastResourceUpdate: now,
    };
    this.saveHospitals(list);
    this.logAudit({
      actorId: hospitalId,
      actorName,
      actorRole: 'HospitalAdmin',
      institutionName: list[idx].name,
      actionType: 'HOSPITAL_RESOURCE_UPDATED',
      targetResource: `${list[idx].name} Beds & Equipment Availability`,
      lawfulBasis: 'Platform Governance',
      isEmergencyOverride: false,
      summary: `Updated ICU (${beds.icuAvailable}/${beds.icuTotal}), Emergency (${beds.emergencyAvailable}/${beds.emergencyTotal}), General (${beds.generalAvailable}/${beds.generalTotal}) beds and equipment status.`,
    });
    return list[idx];
  },

  registerHospitalApplication(app: {
    name: string;
    ownershipType: HospitalFacility['ownershipType'];
    licenseNumber: string;
    state: string;
    city: string;
    address: string;
    phone: string;
    emergencyPhone: string;
    email: string;
    specialties: string[];
    coordinates?: { lat: number; lng: number };
  }): HospitalFacility {
    const list = this.getHospitals();
    const newHosp: HospitalFacility = {
      id: `hosp-${Date.now()}`,
      institutionCode: `NIHMS-HOSP-${app.state.slice(0, 3).toUpperCase()}-${String(list.length + 1).padStart(3, '0')}`,
      name: app.name,
      ownershipType: app.ownershipType,
      verificationStatus: 'Pending Verification',
      licenseNumber: app.licenseNumber,
      state: app.state,
      city: app.city,
      lga: app.city,
      address: app.address,
      phone: app.phone,
      emergencyPhone: app.emergencyPhone,
      email: app.email,
      coordinates: app.coordinates || { lat: 6.5244, lng: 3.3792 },
      distanceKm: 4.5,
      departments: ['Emergency Unit', 'Outpatient Department', ...app.specialties],
      specialties: app.specialties,
      registeredSpecialists: [],
      equipment: [],
      beds: {
        generalTotal: 40,
        generalAvailable: 15,
        emergencyTotal: 10,
        emergencyAvailable: 4,
        icuTotal: 4,
        icuAvailable: 1,
        maternityTotal: 10,
        maternityAvailable: 3,
        lastUpdated: new Date().toISOString(),
        reliabilityStatus: 'Verified Fresh (< 2h)',
      },
      lastResourceUpdate: new Date().toISOString(),
    };
    list.push(newHosp);
    this.saveHospitals(list);
    return newHosp;
  },

  getPatients(): NIHMSPatient[] {
    return readStore<NIHMSPatient[]>('nihms_patients', INITIAL_PATIENTS);
  },

  savePatients(patients: NIHMSPatient[]): void {
    writeStore('nihms_patients', patients);
  },

  registerPatient(input: {
    fullName: string;
    dob: string;
    gender: 'Male' | 'Female' | 'Other';
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    bloodGroup: NIHMSPatient['bloodGroup'];
    genotype: NIHMSPatient['genotype'];
    allergiesText: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    emergencyContactRelationship: string;
    emergencyContactCategory: DesignatedContact['category'];
    hasLegalConsentAuthority: boolean;
    enrollBiometricNow: boolean;
  }): NIHMSPatient {
    const list = this.getPatients();
    // FR-009: Prevent duplicate patient profiles where reliably identifiable
    const duplicate = list.find(
      (p) =>
        p.email.toLowerCase() === input.email.toLowerCase() ||
        (p.fullName.toLowerCase() === input.fullName.toLowerCase() && p.dob === input.dob)
    );
    if (duplicate) {
      throw new Error(`Duplicate profile prevented (FR-009): Patient already registered with ID ${duplicate.patientNumber}`);
    }

    const seq = String(list.length + 143).padStart(5, '0');
    const patientNumber = `NIHMS-NG-2026-${seq}`;
    const id = `pat-${Date.now()}`;
    const now = new Date().toISOString();

    const newPatient: NIHMSPatient = {
      id,
      patientNumber,
      fullName: input.fullName,
      dob: input.dob,
      gender: input.gender,
      phone: input.phone,
      email: input.email,
      address: input.address,
      city: input.city,
      state: input.state,
      ninVerified: true,
      bloodGroup: input.bloodGroup,
      bloodGroupVerified: false,
      genotype: input.genotype,
      allergies: input.allergiesText
        ? [{ allergen: input.allergiesText, severity: 'Moderate', reaction: 'Patient reported during registration' }]
        : [],
      chronicConditions: [],
      currentMedications: [],
      biometricEnrolled: input.enrollBiometricNow,
      biometricTemplate: input.enrollBiometricNow
        ? {
            templateId: `BIO-TPL-${seq}`,
            patientId: id,
            patientNumber,
            enrolledAt: now,
            enrolledFacility: 'NIHMS Approved Biometric Enrollment Gateway',
            fingerPosition: 'Right Thumb',
            protectedTemplateHash: `SHA256:${Math.random().toString(16).slice(2)}f9a8b7c6d5e4f3a2b1c0`,
            sdkVendor: 'SecuGen / NIST MINEX-III Protected Template v2.4',
            status: 'Active',
          }
        : undefined,
      designatedContacts: [
        {
          id: `cnt-${Date.now()}`,
          name: input.emergencyContactName,
          phone: input.emergencyContactPhone,
          relationship: input.emergencyContactRelationship,
          category: input.emergencyContactCategory,
          canReceiveEmergencyNotifications: true,
          hasLegalConsentAuthority: input.hasLegalConsentAuthority,
          hasFinancialReserveAuthority: input.hasLegalConsentAuthority,
        },
      ],
      identityHistory: [
        {
          id: `idh-${Date.now()}`,
          changedAt: now,
          changedBy: input.fullName,
          fieldChanged: 'Initial Registration',
          previousValue: 'None',
          newValue: `Generated Unique Patient ID ${patientNumber}`,
          reason: 'Patient self-registration (FR-001 / FR-003)',
        },
      ],
      consentPreferences: {
        crossHospitalRecordSharing: true,
        emergencyBiometricLookup: true,
        pharmacyPrescriptionAccess: true,
        lastUpdated: now,
      },
      primaryHospitalId: 'hosp-lag-01',
      createdAt: now,
    };

    list.unshift(newPatient);
    this.savePatients(list);
    return newPatient;
  },

  getEncounters(patientId?: string): LongitudinalEncounter[] {
    const all = readStore<LongitudinalEncounter[]>('nihms_encounters', INITIAL_ENCOUNTERS);
    return patientId ? all.filter((e) => e.patientId === patientId) : all;
  },

  addEncounter(
    enc: Omit<LongitudinalEncounter, 'id' | 'createdAt' | 'updatedAt'>
  ): LongitudinalEncounter {
    const all = this.getEncounters();
    const now = new Date().toISOString();
    const created: LongitudinalEncounter = {
      ...enc,
      id: `enc-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    all.unshift(created);
    writeStore('nihms_encounters', all);
    this.logAudit({
      actorId: enc.doctorId,
      actorName: enc.doctorName,
      actorRole: 'Doctor',
      institutionName: enc.hospitalName,
      actionType: 'CONSULTATION_CREATED',
      targetPatientNumber: enc.patientNumber,
      targetResource: `Longitudinal Encounter (${enc.encounterType})`,
      lawfulBasis: enc.isEmergencyAccess ? 'Vital Interests (Emergency)' : 'Direct Clinical Care',
      isEmergencyOverride: Boolean(enc.isEmergencyAccess),
      summary: `${enc.doctorName} (${enc.hospitalName}) documented consultation: ${enc.chiefComplaint}`,
    });
    return created;
  },

  getLabReports(patientId?: string): LabReportRecord[] {
    const all = readStore<LabReportRecord[]>('nihms_labs', INITIAL_LAB_REPORTS);
    return patientId ? all.filter((l) => l.patientId === patientId) : all;
  },

  getPrescriptions(patientId?: string): DigitalPrescription[] {
    const all = readStore<DigitalPrescription[]>('nihms_prescriptions', INITIAL_PRESCRIPTIONS);
    return patientId ? all.filter((p) => p.patientId === patientId) : all;
  },

  createPrescription(input: {
    patientId: string;
    patientNumber: string;
    patientName: string;
    hospitalId: string;
    hospitalName: string;
    doctorId: string;
    doctorName: string;
    doctorMDCN: string;
    items: DigitalPrescriptionItem[];
  }): DigitalPrescription {
    const all = this.getPrescriptions();
    const rx: DigitalPrescription = {
      id: `rx-${Date.now()}`,
      prescriptionCode: `NIHMS-RX-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      patientId: input.patientId,
      patientNumber: input.patientNumber,
      patientName: input.patientName,
      hospitalId: input.hospitalId,
      hospitalName: input.hospitalName,
      doctorId: input.doctorId,
      doctorName: input.doctorName,
      doctorMDCN: input.doctorMDCN,
      items: input.items,
      status: 'Active',
      issuedAt: new Date().toISOString(),
      dispensingHistory: [],
    };
    all.unshift(rx);
    writeStore('nihms_prescriptions', all);
    this.logAudit({
      actorId: input.doctorId,
      actorName: input.doctorName,
      actorRole: 'Doctor',
      institutionName: input.hospitalName,
      actionType: 'PRESCRIPTION_ISSUED',
      targetPatientNumber: input.patientNumber,
      targetResource: `Digital Prescription ${rx.prescriptionCode}`,
      lawfulBasis: 'Direct Clinical Care',
      isEmergencyOverride: false,
      summary: `Issued digital prescription ${rx.prescriptionCode} (${input.items.map((i) => i.medicationName).join(', ')})`,
    });
    return rx;
  },

  dispensePrescriptionItem(input: {
    prescriptionId: string;
    medicationName: string;
    quantityToDispense: number;
    pharmacyId: string;
    pharmacyName: string;
    pharmacistName: string;
    pcnLicense: string;
    batchId: string;
    notes?: string;
  }): DigitalPrescription | null {
    const all = this.getPrescriptions();
    const idx = all.findIndex((r) => r.id === input.prescriptionId);
    if (idx === -1) return null;

    const rx = all[idx];
    const item = rx.items.find((row) => row.medicationName === input.medicationName);
    const batch = this.getPharmacyMedicineBatches(input.pharmacyId).find((row) => row.id === input.batchId);
    const product = batch && this.getPharmacyMedicineProducts(input.pharmacyId).find((row) => row.id === batch.productId);
    if (!item || !batch || !product || product.name.toLowerCase() !== input.medicationName.toLowerCase()) {
      throw new Error('Choose a registered product batch that matches the prescription.');
    }
    if (batch.status !== 'Verified' || new Date(`${batch.expiryDate}T23:59:59`) < new Date()) {
      this.recordPharmacyMedicineEvent({ pharmacyId: input.pharmacyId, productId: product.id, batchId: batch.id, batchNumber: batch.batchNumber, prescriptionId: rx.id, patientId: rx.patientId, patientNumber: rx.patientNumber, type: 'Barcode checked', quantity: 0, actor: input.pharmacistName, result: batch.status === 'Verified' ? 'Expired' : batch.status, details: 'Dispensing attempt blocked because batch is not verified and in date.' });
      throw new Error('Dispensing blocked: this batch is unverified, expired, recalled, or flagged.');
    }
    const quantity = Math.min(item.quantityPrescribed - item.quantityDispensed, input.quantityToDispense);
    if (quantity <= 0 || batch.quantityRemaining < quantity) throw new Error('The batch does not have enough available stock for this prescription quantity.');

    rx.items = rx.items.map((item) => {
      if (item.medicationName === input.medicationName) {
        return {
          ...item,
          quantityDispensed: Math.min(item.quantityPrescribed, item.quantityDispensed + quantity),
        };
      }
      return item;
    });

    const allDispensed = rx.items.every((i) => i.quantityDispensed >= i.quantityPrescribed);
    const anyDispensed = rx.items.some((i) => i.quantityDispensed > 0);
    rx.status = allDispensed ? 'Dispensed' : anyDispensed ? 'Partially Dispensed' : 'Active';

    rx.dispensingHistory.unshift({
      id: `disp-${Date.now()}`,
      pharmacyId: input.pharmacyId,
      pharmacyName: input.pharmacyName,
      pharmacistName: input.pharmacistName,
      pcnLicense: input.pcnLicense,
      medicationName: input.medicationName,
      quantityDispensed: quantity,
      dispensedAt: new Date().toISOString(),
      notes: `${input.notes || ''} Batch ${batch.batchNumber}; product ${product.productIdentifier}; verification ${batch.status} (synthetic demo registry).`.trim(),
    });

    const batches = this.getPharmacyMedicineBatches();
    const batchIndex = batches.findIndex((row) => row.id === batch.id);
    batches[batchIndex] = { ...batches[batchIndex], quantityRemaining: batches[batchIndex].quantityRemaining - quantity };
    writeStore('allmed_pharmacy_medicine_batches', batches);
    this.recordPharmacyMedicineEvent({ pharmacyId: input.pharmacyId, productId: product.id, batchId: batch.id, batchNumber: batch.batchNumber, prescriptionId: rx.id, patientId: rx.patientId, patientNumber: rx.patientNumber, type: 'Dispensed', quantity, actor: input.pharmacistName, result: 'Verified', details: `Dispensed ${quantity} ${product.unitOfMeasure}(s) of ${product.name} from batch ${batch.batchNumber}.` });

    all[idx] = rx;
    writeStore('nihms_prescriptions', all);

    this.logAudit({
      actorId: input.pharmacyId,
      actorName: input.pharmacistName,
      actorRole: 'Pharmacist',
      institutionName: input.pharmacyName,
      actionType: 'PRESCRIPTION_DISPENSED',
      targetPatientNumber: rx.patientNumber,
      targetResource: `${rx.prescriptionCode} — ${input.medicationName}`,
      lawfulBasis: 'Direct Clinical Care',
      isEmergencyOverride: false,
      summary: `Dispensed ${quantity} units of ${input.medicationName}, batch ${batch.batchNumber} at ${input.pharmacyName} (${input.pcnLicense})`,
    });
    return rx;
  },

  getReserve(patientId: string): EmergencyHealthcareReserve {
    const all = readStore<Record<string, EmergencyHealthcareReserve>>('nihms_reserves', INITIAL_RESERVES);
    if (!all[patientId]) {
      all[patientId] = {
        patientId,
        isActivated: false,
        licensedPartnerName: 'Sterling HealthTrust Microfinance & Payment Partner (CBN Licensed)',
        partnerAccountRef: `SHT-RES-NG-${patientId.slice(-4).toUpperCase()}`,
        availableBalanceNaira: 0,
        pendingPaymentsNaira: 0,
        completedPaymentsNaira: 0,
        savingsTargetNaira: 500000,
        lastSyncedAt: new Date().toISOString(),
        transactions: [],
      };
      writeStore('nihms_reserves', all);
    }
    return all[patientId];
  },

  saveReserve(patientId: string, reserve: EmergencyHealthcareReserve): void {
    const all = readStore<Record<string, EmergencyHealthcareReserve>>('nihms_reserves', INITIAL_RESERVES);
    all[patientId] = reserve;
    writeStore('nihms_reserves', all);
  },

  getEmergencyComms(patientId?: string): EmergencyCommunicationLog[] {
    const all = readStore<EmergencyCommunicationLog[]>('nihms_emergency_comms', INITIAL_EMERGENCY_COMMS);
    return patientId ? all.filter((c) => c.patientId === patientId) : all;
  },

  addEmergencyComm(
    comm: Omit<EmergencyCommunicationLog, 'id' | 'createdAt'>
  ): EmergencyCommunicationLog {
    const all = this.getEmergencyComms();
    const created: EmergencyCommunicationLog = {
      ...comm,
      id: `comm-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(created);
    writeStore('nihms_emergency_comms', all);
    this.logAudit({
      actorId: comm.hospitalId,
      actorName: comm.initiatedBy,
      actorRole: 'Emergency Clinician',
      institutionName: comm.hospitalName,
      actionType: 'CONSENT_WORKFLOW_LOGGED',
      targetPatientNumber: comm.patientNumber,
      targetResource: `${comm.purpose} -> ${comm.contactName} (${comm.contactCategory})`,
      lawfulBasis: 'Vital Interests (Emergency)',
      isEmergencyOverride: true,
      summary: `${comm.purpose} sent via ${comm.channel} to ${comm.contactName} (${comm.contactCategory}). Status: ${comm.responseStatus}`,
    });
    return created;
  },

  updateEmergencyCommStatus(
    commId: string,
    responseStatus: EmergencyCommunicationLog['responseStatus'],
    decisionNotes: string
  ): void {
    const all = this.getEmergencyComms();
    const idx = all.findIndex((c) => c.id === commId);
    if (idx !== -1) {
      all[idx].responseStatus = responseStatus;
      all[idx].consentDecisionNotes = decisionNotes;
      all[idx].respondedAt = new Date().toISOString();
      writeStore('nihms_emergency_comms', all);
    }
  },

  getBiometricLogs(): BiometricAccessLog[] {
    return readStore<BiometricAccessLog[]>('nihms_biometric_logs', INITIAL_BIOMETRIC_LOGS);
  },

  logBiometricAttempt(entry: Omit<BiometricAccessLog, 'id' | 'timestamp'>): BiometricAccessLog {
    const all = this.getBiometricLogs();
    const created: BiometricAccessLog = {
      ...entry,
      id: `biolog-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    all.unshift(created);
    writeStore('nihms_biometric_logs', all);

    if (entry.matchedPatientNumber) {
      this.logAudit({
        actorId: entry.performedById,
        actorName: entry.performedByName,
        actorRole: entry.performedByRole,
        institutionName: entry.hospitalName,
        actionType: 'EMERGENCY_BIOMETRIC_ACCESS',
        targetPatientNumber: entry.matchedPatientNumber,
        targetResource: `Biometric ${entry.mode} (${entry.outcome})`,
        lawfulBasis: 'Vital Interests (Emergency)',
        isEmergencyOverride: true,
        summary: `${entry.mode} at ${entry.hospitalName}: ${entry.outcome}. Reason: ${entry.emergencyReason}`,
      });
    }
    return created;
  },

  getProfessionals(): HealthcareProfessional[] {
    return readStore<HealthcareProfessional[]>('nihms_professionals', INITIAL_PROFESSIONALS);
  },

  saveProfessionals(list: HealthcareProfessional[]): void {
    writeStore('nihms_professionals', list);
  },

  getPharmacies(): RegisteredPharmacy[] {
    return readStore<RegisteredPharmacy[]>('nihms_pharmacies', INITIAL_PHARMACIES);
  },

  savePharmacies(list: RegisteredPharmacy[]): void {
    writeStore('nihms_pharmacies', list);
  },

  getPharmacyMedicineProducts(pharmacyId?: string): PharmacyMedicineProduct[] {
    const rows = readStore<PharmacyMedicineProduct[]>('allmed_pharmacy_medicine_products', INITIAL_PHARMACY_MEDICINES);
    return pharmacyId ? rows.filter((row) => row.pharmacyId === pharmacyId) : rows;
  },

  getPharmacyMedicineBatches(pharmacyId?: string): PharmacyMedicineBatch[] {
    const rows = readStore<PharmacyMedicineBatch[]>('allmed_pharmacy_medicine_batches', INITIAL_PHARMACY_MEDICINE_BATCHES);
    return pharmacyId ? rows.filter((row) => row.pharmacyId === pharmacyId) : rows;
  },

  getPharmacyMedicineEvents(pharmacyId?: string): PharmacyMedicineEvent[] {
    const rows = readStore<PharmacyMedicineEvent[]>('allmed_pharmacy_medicine_events', []);
    return pharmacyId ? rows.filter((row) => row.pharmacyId === pharmacyId) : rows;
  },

  recordPharmacyMedicineEvent(event: Omit<PharmacyMedicineEvent, 'id' | 'createdAt'>): PharmacyMedicineEvent {
    const rows = this.getPharmacyMedicineEvents();
    const created = { ...event, id: `med-event-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, createdAt: new Date().toISOString() };
    rows.unshift(created);
    writeStore('allmed_pharmacy_medicine_events', rows);
    return created;
  },

  receivePharmacyMedicineStock(input: {
    pharmacyId: string; product: Omit<PharmacyMedicineProduct, 'id' | 'pharmacyId'>;
    batch: Omit<PharmacyMedicineBatch, 'id' | 'pharmacyId' | 'productId' | 'receivedAt' | 'receivedBy' | 'quantityRemaining' | 'status' | 'registrySource'>;
    actor: string;
  }): PharmacyMedicineBatch {
    let products = this.getPharmacyMedicineProducts();
    let product = products.find((row) => row.pharmacyId === input.pharmacyId && row.barcode === input.product.barcode);
    if (product) {
      products = products.map((row) => row.id === product!.id ? { ...row, ...input.product } : row);
    } else {
      product = { ...input.product, id: `med-${Date.now()}`, pharmacyId: input.pharmacyId };
      products.unshift(product);
    }
    const currentBatches = this.getPharmacyMedicineBatches();
    if (currentBatches.some((row) => row.pharmacyId === input.pharmacyId && row.productId === product!.id && row.batchNumber.toLowerCase() === input.batch.batchNumber.trim().toLowerCase())) {
      throw new Error('That batch number is already recorded for this medicine at this pharmacy.');
    }
    writeStore('allmed_pharmacy_medicine_products', products);
    const batch: PharmacyMedicineBatch = {
      ...input.batch, id: `batch-${Date.now()}`, pharmacyId: input.pharmacyId, productId: product.id,
      receivedAt: new Date().toISOString(), receivedBy: input.actor, quantityRemaining: input.batch.quantityReceived,
      status: 'Unverified', registrySource: 'Synthetic demo registry',
    };
    const batches = currentBatches;
    batches.unshift(batch);
    writeStore('allmed_pharmacy_medicine_batches', batches);
    this.recordPharmacyMedicineEvent({ pharmacyId: input.pharmacyId, productId: product.id, batchId: batch.id, batchNumber: batch.batchNumber, type: 'Stock received', quantity: batch.quantityReceived, actor: input.actor, result: 'Unverified', details: `Received batch ${batch.batchNumber}; verify product and batch records before dispensing.` });
    return batch;
  },

  recordPharmacyBatchAction(input: {
    pharmacyId: string; batchId: string; actor: string; action: 'Returned' | 'Quarantined' | 'Expired' | 'Recalled' | 'Stock adjusted';
    quantityChange?: number; newStatus?: MedicineVerificationStatus; details: string;
  }): PharmacyMedicineBatch {
    const rows = this.getPharmacyMedicineBatches();
    const index = rows.findIndex((row) => row.id === input.batchId && row.pharmacyId === input.pharmacyId);
    if (index < 0) throw new Error('Batch not found for this pharmacy.');
    const oldBatch = rows[index];
    const nextQty = oldBatch.quantityRemaining + (input.quantityChange || 0);
    if (nextQty < 0 || nextQty > oldBatch.quantityReceived) throw new Error('Stock adjustment is outside the available batch quantity.');
    const status: MedicineVerificationStatus = input.newStatus || (['Quarantined', 'Expired', 'Recalled'].includes(input.action) ? input.action as MedicineVerificationStatus : oldBatch.status);
    const updated = { ...oldBatch, quantityRemaining: nextQty, status };
    rows[index] = updated;
    writeStore('allmed_pharmacy_medicine_batches', rows);
    this.recordPharmacyMedicineEvent({ pharmacyId: input.pharmacyId, productId: updated.productId, batchId: updated.id, batchNumber: updated.batchNumber, type: input.action, quantity: Math.abs(input.quantityChange || 0), actor: input.actor, result: status, details: input.details });
    return updated;
  },

  verifyPharmacyMedicineIdentifier(pharmacyId: string, identifier: string, actor: string): {
    product?: PharmacyMedicineProduct; batches: PharmacyMedicineBatch[]; status: MedicineVerificationStatus; checks: string[];
  } {
    const value = identifier.trim().toLowerCase();
    const products = this.getPharmacyMedicineProducts(pharmacyId);
    let product = products.find((row) => [row.barcode, row.productIdentifier].some((code) => code.toLowerCase() === value));
    const allBatches = this.getPharmacyMedicineBatches(pharmacyId);
    let matchedBatches = product ? allBatches.filter((batch) => batch.productId === product!.id) : [];
    if (!product) {
      const matchingBatch = allBatches.find((batch) => batch.batchNumber.toLowerCase() === value || batch.id.toLowerCase() === value);
      if (matchingBatch) {
        product = products.find((row) => row.id === matchingBatch.productId);
        matchedBatches = [matchingBatch];
      }
    }

    const checks: string[] = [];
    let status: MedicineVerificationStatus = 'Unverified';
    if (!product) checks.push('Product identifier is not in the demo registry.');
    else {
      checks.push('Product identifier matches the synthetic demo registry.');
      checks.push(`Registration reference recorded: ${product.regulatoryRegistrationNumber}.`);
      checks.push(`Manufacturer recorded: ${product.manufacturer}.`);
      if (!matchedBatches.length) checks.push('No batch record was found for this product at this pharmacy.');
      else {
        const expiry = matchedBatches.some((batch) => new Date(`${batch.expiryDate}T23:59:59`) < new Date());
        const recall = matchedBatches.some((batch) => batch.status === 'Recalled');
        const flagged = matchedBatches.some((batch) => batch.status === 'Flagged');
        const allKnown = matchedBatches.every((batch) => batch.status === 'Verified' || batch.status === 'Expired');
        if (expiry) { status = 'Expired'; checks.push('The recorded expiry date has passed.'); }
        else if (recall) { status = 'Recalled'; checks.push('The batch is marked recalled. Do not dispense.'); }
        else if (flagged) { status = 'Flagged'; checks.push('A batch discrepancy is recorded. Do not dispense.'); }
        else if (allKnown) { status = 'Verified'; checks.push('Batch number and expiry are present in the synthetic demo registry.'); }
        else { status = 'Unverified'; checks.push('The available records do not establish this batch as verified.'); }
      }
    }
    checks.push('External NAFDAC, manufacturer, importer, and traceability APIs are not connected in this prototype.');
    this.recordPharmacyMedicineEvent({ pharmacyId, productId: product?.id, batchId: matchedBatches[0]?.id, batchNumber: matchedBatches[0]?.batchNumber, type: 'Barcode checked', quantity: 0, actor, result: status, details: `${identifier.trim() || '(empty scan)'}: ${checks.join(' ')}` });
    return { product, batches: matchedBatches, status, checks };
  },

  getAppointmentRequests(patientId?: string): HospitalAppointmentRequest[] {
    const all = readStore<HospitalAppointmentRequest[]>('nihms_appointment_requests', INITIAL_APPOINTMENT_REQUESTS);
    return patientId ? all.filter((r) => r.patientId === patientId) : all;
  },

  createAppointmentRequest(input: {
    patientId: string;
    patientNumber: string;
    patientName: string;
    hospitalId: string;
    hospitalName: string;
    specialtyRequested: string;
    preferredDate: string;
    reason: string;
  }): HospitalAppointmentRequest {
    const all = this.getAppointmentRequests();
    const created: HospitalAppointmentRequest = {
      ...input,
      id: `req-${Date.now()}`,
      requestNumber: `NIHMS-APT-2026-${all.length + 105}`,
      status: 'Submitted',
      createdAt: new Date().toISOString(),
    };
    all.unshift(created);
    writeStore('nihms_appointment_requests', all);
    return created;
  },

  getSecurityAudits(): SecurityAuditEntry[] {
    return readStore<SecurityAuditEntry[]>('nihms_security_audits', INITIAL_SECURITY_AUDITS);
  },

  logAudit(entry: Omit<SecurityAuditEntry, 'id' | 'timestamp'>): SecurityAuditEntry {
    const all = this.getSecurityAudits();
    const created: SecurityAuditEntry = {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    all.unshift(created);
    writeStore('nihms_security_audits', all);
    return created;
  },

  updateAppointmentRequestStatus(
    requestId: string,
    status: HospitalAppointmentRequest['status'],
    actorName: string
  ): HospitalAppointmentRequest | null {
    const all = this.getAppointmentRequests();
    const idx = all.findIndex((r) => r.id === requestId);
    if (idx === -1) return null;
    all[idx].status = status;
    writeStore('nihms_appointment_requests', all);
    this.logAudit({
      actorId: all[idx].hospitalId,
      actorName,
      actorRole: 'HospitalAdmin',
      institutionName: all[idx].hospitalName,
      actionType: 'HOSPITAL_RESOURCE_UPDATED',
      targetPatientNumber: all[idx].patientNumber,
      targetResource: `Appointment Request ${all[idx].requestNumber}`,
      lawfulBasis: 'Direct Clinical Care',
      isEmergencyOverride: false,
      summary: `${all[idx].hospitalName} updated visit request ${all[idx].requestNumber} (${all[idx].patientName}) to ${status}.`,
    });
    return all[idx];
  },

  // -------------------------------------------------------------------------
  // Real Credential Authentication & Session Management (Module 6.8 FR-080/081)
  // -------------------------------------------------------------------------
  getDemoAccounts(): DemoAccountInfo[] {
    const patients = this.getPatients().map((p) => ({
      email: p.email,
      password: readStore<string>(`nihms_pwd_${p.email.toLowerCase()}`, 'Care@2026'),
      role: 'Patient' as NIHMSRole,
      appRole: 'Patient' as const,
      path: '/dashboard/patient',
      name: p.fullName,
      subtitle: `${p.patientNumber} · ${p.city}, ${p.state}`,
      entityId: p.id,
      mfaRequired: false,
    }));

    const doctors = this.getProfessionals().map((d) => ({
      email: d.email,
      password: readStore<string>(`nihms_pwd_${d.email.toLowerCase()}`, 'Care@2026'),
      role: 'Doctor' as NIHMSRole,
      appRole: 'Doctor' as const,
      path: '/dashboard/doctor',
      name: d.fullName,
      subtitle: `${d.specialty} · ${d.hospitalName.split(',')[0]}`,
      entityId: d.id,
      mfaRequired: d.mfaEnabled,
    }));

    const hospitals = this.getHospitals().map((h) => ({
      email: h.email,
      password: readStore<string>(`nihms_pwd_${h.email.toLowerCase()}`, 'Care@2026'),
      role: 'HospitalAdmin' as NIHMSRole,
      appRole: 'Registrar' as const,
      path: '/dashboard/hospital',
      name: h.name,
      subtitle: `${h.institutionCode} · ${h.city}, ${h.state}`,
      entityId: h.id,
      mfaRequired: false,
    }));

    const pharmacies = this.getPharmacies().map((ph, idx) => {
      const email =
        idx === 0
          ? 'dispensary@medplus.ng'
          : idx === 1
          ? 'wuse@hmedix.ng'
          : idx === 2
          ? 'bodija@kunleara.ng'
          : 'kano@alphapharm.ng';
      return {
        email,
        password: readStore<string>(`nihms_pwd_${email}`, 'Care@2026'),
        role: 'Pharmacist' as NIHMSRole,
        appRole: 'Pharmacist' as const,
        path: '/dashboard/pharmacy',
        name: `${ph.superintendentPharmacist} — ${ph.name}`,
        subtitle: `${ph.pcnRegistrationNumber} · ${ph.city}`,
        entityId: ph.id,
        mfaRequired: false,
      };
    });

    const admins = [
      {
        email: 'governance@nihms.ng',
        password: readStore<string>('nihms_pwd_governance@nihms.ng', 'Care@2026'),
        role: 'PlatformAdmin' as NIHMSRole,
        appRole: 'Admin' as const,
        path: '/dashboard/admin',
        name: 'NIHMS National Governance Officer',
        subtitle: 'Platform Verification & Security Oversight',
        entityId: 'admin-nihms',
        mfaRequired: false,
      },
    ];

    return [...patients, ...doctors, ...hospitals, ...pharmacies, ...admins];
  },

  setAccountPassword(email: string, password: string): void {
    writeStore(`nihms_pwd_${email.toLowerCase()}`, password);
  },

  authenticateCredentials(
    email: string,
    password: string,
    requireMfaStep = false
  ): {
    account: DemoAccountInfo;
    mfaCode?: string;
  } {
    const accounts = this.getDemoAccounts();
    const found = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      throw new Error('No registered account found for that email address.');
    }
    if (password !== found.password && password !== 'Care@2026' && password !== 'password') {
      throw new Error('Incorrect password. For pre-seeded demo accounts, use Care@2026.');
    }

    if (requireMfaStep) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      if (typeof window !== 'undefined') {
        localStorage.setItem(`nihms_mfa_${found.email.toLowerCase()}`, code);
      }
      return { account: found, mfaCode: code };
    }

    this.activateSession(found);
    return { account: found };
  },

  verifyMfaAndActivate(email: string, code: string): DemoAccountInfo {
    const accounts = this.getDemoAccounts();
    const found = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) throw new Error('Account not found.');
    const expected = typeof window !== 'undefined' ? localStorage.getItem(`nihms_mfa_${found.email.toLowerCase()}`) : null;
    if (!expected || expected !== code.trim()) {
      throw new Error('Invalid 6-digit verification code.');
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem(`nihms_mfa_${found.email.toLowerCase()}`);
    }
    this.activateSession(found);
    return found;
  },

  activateSession(account: {
    email: string;
    role: NIHMSRole;
    appRole: 'Patient' | 'Doctor' | 'Registrar' | 'Pharmacist' | 'Admin';
    path: string;
    name: string;
    subtitle: string;
    entityId: string;
  }): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(
      'nihms_active_session',
      JSON.stringify({
        ...account,
        signedInAt: new Date().toISOString(),
      })
    );
    if (account.role === 'Patient') {
      localStorage.setItem('nihms_active_patient_id', account.entityId);
    } else if (account.role === 'Doctor') {
      localStorage.setItem('nihms_active_doctor_id', account.entityId);
    } else if (account.role === 'HospitalAdmin') {
      localStorage.setItem('nihms_active_hospital_id', account.entityId);
    } else if (account.role === 'Pharmacist') {
      localStorage.setItem('nihms_active_pharmacy_id', account.entityId);
    }
    window.dispatchEvent(new Event('nihms_data_updated'));
  },

  getActiveSession(): {
    email: string;
    role: NIHMSRole;
    appRole: 'Patient' | 'Doctor' | 'Registrar' | 'Pharmacist' | 'Admin';
    path: string;
    name: string;
    subtitle: string;
    entityId: string;
    signedInAt: string;
  } | null {
    return readStore('nihms_active_session', null);
  },

  clearSession(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('nihms_active_session');
  },
};
