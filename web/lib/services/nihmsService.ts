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
    superintendentPharmacist: 'Pharm.Adebisi Olatunji',
    pharmacistLicense: 'PCN/LIC/2026/09811',
    verificationStatus: 'Pending Verification',
    city: 'Ibadan',
    state: 'Oyo',
    address: '19 Awolowo Junction, Bodija, Ibadan',
    phone: '+234 2 751 2209',
  },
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
      coordinates: { lat: 6.5244, lng: 3.3792 },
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
    notes?: string;
  }): DigitalPrescription | null {
    const all = this.getPrescriptions();
    const idx = all.findIndex((r) => r.id === input.prescriptionId);
    if (idx === -1) return null;

    const rx = all[idx];
    rx.items = rx.items.map((item) => {
      if (item.medicationName === input.medicationName) {
        return {
          ...item,
          quantityDispensed: Math.min(item.quantityPrescribed, item.quantityDispensed + input.quantityToDispense),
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
      quantityDispensed: input.quantityToDispense,
      dispensedAt: new Date().toISOString(),
      notes: input.notes,
    });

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
      summary: `Dispensed ${input.quantityToDispense} units of ${input.medicationName} at ${input.pharmacyName} (${input.pcnLicense})`,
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
};
