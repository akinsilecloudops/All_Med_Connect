// ALL-Med Connect Serverless USSD & 911-Like Ambulance Dispatch Engine Utilities
// Implements GSM 03.38 160-char framing, '0'/'00' stack navigation, PIN authentication,
// patient session isolation, USSD patient onboarding, AI Clerking, Ambulance CAD,
// and Multilingual localization (English, Yorùbá, Hausa, Igbo).

export type UssdLanguage = 'en' | 'yo' | 'ha' | 'ig';

export const USSD_LANGUAGE_LABELS: Record<UssdLanguage, string> = {
  en: 'English',
  yo: 'Yorùbá',
  ha: 'Hausa',
  ig: 'Igbo',
};

export interface UssdPatientRecord {
  id: string;
  patientCode: string;
  phoneNumber: string;
  fullName: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  genotype: string;
  address: string;
  lga: string;
  emergencyContact: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  ussdPin: string;
  preferredLanguage?: UssdLanguage;
  failedAttempts: number;
  lockedUntil?: number;
  createdAt: string;
  labSummary?: string;
  invoiceSummary?: string;
  nextAppointment?: string;
}

export interface UssdSessionState {
  sessionId: string;
  phoneNumber: string;
  serviceCode: string;
  lang: UssdLanguage;
  langSelectedViaMenu?: boolean;
  authenticated: boolean;
  patientId?: string;
  patientName?: string;
  lastActivityAt: number;
  expiresAt: number;
}

export interface UssdDispatchRecord {
  referenceCode: string; // e.g. EM-4092
  callerPhone: string;
  patientId?: string;
  patientName: string;
  emergencyContactNotify?: string;
  triageCategory:
    | 'TRAUMA_BLEEDING'
    | 'CARDIAC_BREATHING'
    | 'MATERNITY_LABOR'
    | 'UNCONSCIOUS_CRITICAL'
    | 'OTHER_EMERGENCY';
  triageLabel: string;
  locationText: string;
  hospitalName: string;
  ambulancePlate: string;
  crewPin: string;
  etaMinutes: number;
  status: 'DISPATCHED' | 'EN_ROUTE' | 'ARRIVED' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
}

export interface UssdClerkingIntake {
  id: string;
  referenceCode: string;
  patientId: string;
  patientName: string;
  phoneNumber: string;
  chiefComplaint: string;
  duration: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical';
  associatedSymptoms: string[];
  triagePriority: 'Routine' | 'Urgent' | 'Emergent';
  aiSummary: string;
  soapDraft: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  createdAt: string;
}

export interface UssdHospitalUnit {
  id: string;
  name: string;
  lga: string;
  availableUnits: number;
  totalUnits: number;
  erBedsOpen: number;
  ambulances: Array<{
    plateNumber: string;
    status: 'AVAILABLE' | 'DISPATCHED' | 'MAINTENANCE';
    etaBaseMins: number;
  }>;
}

/**
 * Resolves '0' (step back) and '00' (main menu reset) tokens from Africa's Talking
 * cumulative asterisk-delimited USSD text string.
 */
export function parseUssdNavigation(rawText: string, serviceCode: string): string[] {
  const cleanText = (rawText || '').trim();
  const isEmergencyShortcut = serviceCode.includes('911');

  if (!cleanText) {
    return isEmergencyShortcut ? ['1'] : [];
  }

  const tokens = cleanText.split('*');
  const effectiveStack: string[] = isEmergencyShortcut ? ['1'] : [];

  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;

    if (trimmed === '00') {
      effectiveStack.length = 0; // Reset to root menu
    } else if (trimmed === '0') {
      if (effectiveStack.length > 0) {
        effectiveStack.pop(); // Step back 1 level
      }
    } else {
      effectiveStack.push(trimmed);
    }
  }

  return effectiveStack;
}

/**
 * Formats and enforces the strict 160-character GSM 7-bit USSD payload boundary.
 */
export function enforceGsmLimit(prefix: 'CON' | 'END', body: string): string {
  const cleanBody = body.replace(/\r\n/g, '\n').trim();
  const maxBodyLength = 156; // 160 total minus "CON " or "END " (4 chars)

  if (cleanBody.length <= maxBodyLength) {
    return `${prefix} ${cleanBody}`;
  }

  const truncated = cleanBody.slice(0, maxBodyLength - 1).trimEnd() + '…';
  return `${prefix} ${truncated}`;
}

/**
 * Normalizes phone numbers so +2348031234567 and 08031234567 resolve to the same patient record.
 */
export function normalizePhone(phone: string): string {
  const digits = (phone || '').replace(/[^\d+]/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return '+234' + digits.slice(1);
  }
  if (digits.startsWith('234') && digits.length === 13) {
    return '+' + digits;
  }
  return digits || '+2348031234567';
}

// ---------------------------------------------------------------------------
// IN-MEMORY REDIS-COMPATIBLE STATE STORES (PERSISTED ACROSS REQUESTS)
// ---------------------------------------------------------------------------

const globalForUssd = globalThis as unknown as {
  ussdPlayersInitialized?: boolean;
  ussdPatients: Map<string, UssdPatientRecord>;
  ussdSessions: Map<string, UssdSessionState>;
  ussdDispatches: Map<string, UssdDispatchRecord>;
  ussdClerking: UssdClerkingIntake[];
  ussdHospitals: UssdHospitalUnit[];
};

if (!globalForUssd.ussdPlayersInitialized) {
  globalForUssd.ussdPatients = new Map<string, UssdPatientRecord>();
  globalForUssd.ussdSessions = new Map<string, UssdSessionState>();
  globalForUssd.ussdDispatches = new Map<string, UssdDispatchRecord>();
  globalForUssd.ussdClerking = [];
  globalForUssd.ussdHospitals = [
    {
      id: 'hosp-uch',
      name: 'UCH Ibadan',
      lga: 'Ibadan North',
      availableUnits: 2,
      totalUnits: 3,
      erBedsOpen: 6,
      ambulances: [
        { plateNumber: 'MED-001-TX', status: 'AVAILABLE', etaBaseMins: 7 },
        { plateNumber: 'MED-004-TX', status: 'AVAILABLE', etaBaseMins: 9 },
        { plateNumber: 'MED-002-TX', status: 'DISPATCHED', etaBaseMins: 14 },
      ],
    },
    {
      id: 'hosp-adeoyo',
      name: 'Adeoyo Hosp',
      lga: 'Ibadan North',
      availableUnits: 1,
      totalUnits: 2,
      erBedsOpen: 4,
      ambulances: [
        { plateNumber: 'MED-005-TX', status: 'AVAILABLE', etaBaseMins: 9 },
        { plateNumber: 'MED-006-TX', status: 'MAINTENANCE', etaBaseMins: 20 },
      ],
    },
    {
      id: 'hosp-ringrd',
      name: 'RingRd State',
      lga: 'Ibadan SW',
      availableUnits: 1,
      totalUnits: 1,
      erBedsOpen: 3,
      ambulances: [
        { plateNumber: 'MED-007-TX', status: 'AVAILABLE', etaBaseMins: 11 },
      ],
    },
  ];

  // Seed default registered patient (Emma Watson)
  const seedPatient: UssdPatientRecord = {
    id: 'patient-1',
    patientCode: 'PAT-1001',
    phoneNumber: '+2348031234567',
    fullName: 'Emma Watson',
    dob: '1992-04-15',
    gender: 'Female',
    bloodGroup: 'O+',
    genotype: 'AA',
    address: '221B Bodija, Ibadan',
    lga: 'Ibadan North',
    emergencyContact: 'John Watson',
    emergencyRelationship: 'Spouse',
    emergencyPhone: '+2348039876543',
    ussdPin: '1234',
    preferredLanguage: 'en',
    failedAttempts: 0,
    createdAt: new Date().toISOString(),
    labSummary: 'Lipid: Chol 240mg/dL(H)',
    invoiceSummary: 'INV-102: $65.00 Unpaid',
    nextAppointment: 'Dr. Vance (Cardio) Today',
  };
  globalForUssd.ussdPatients.set(seedPatient.phoneNumber, seedPatient);

  // Seed active emergency dispatch #EM-4092
  const seedDispatch: UssdDispatchRecord = {
    referenceCode: 'EM-4092',
    callerPhone: '+2348031234567',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    emergencyContactNotify: 'John Watson (+2348039876543)',
    triageCategory: 'CARDIAC_BREATHING',
    triageLabel: 'Cardiac / Breathing',
    locationText: '221B Bodija, Ibadan',
    hospitalName: 'UCH Ibadan',
    ambulancePlate: 'MED-002-TX',
    crewPin: '9110',
    etaMinutes: 8,
    status: 'EN_ROUTE',
    createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
  globalForUssd.ussdDispatches.set(seedDispatch.referenceCode, seedDispatch);

  // Seed USSD AI Clerking Intake
  globalForUssd.ussdClerking.push({
    id: 'clerk-101',
    referenceCode: 'CLK-8821',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    phoneNumber: '+2348031234567',
    chiefComplaint: 'Frontal headache & dizziness',
    duration: '3 days',
    severity: 'Moderate',
    associatedSymptoms: ['Photophobia', 'Nausea'],
    triagePriority: 'Urgent',
    aiSummary: '34yo F (O+/AA) with 3-day moderate frontal headache, photophobia & nausea. Rule out migraine vs hypertensive urgency.',
    soapDraft: {
      subjective: '3-day history of moderate frontal headache with photophobia and mild nausea via USSD (*384*400#).',
      objective: 'Pending in-clinic BP, HR, Temp, SpO2. Known allergies: Penicillin, Peanuts.',
      assessment: 'Acute migraine without aura vs secondary hypertensive headache.',
      plan: 'Stat BP check on arrival, non-penicillin analgesia, neurological exam.',
    },
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  });

  globalForUssd.ussdPlayersInitialized = true;
}

export const ussdStore = {
  patients: globalForUssd.ussdPatients,
  sessions: globalForUssd.ussdSessions,
  dispatches: globalForUssd.ussdDispatches,
  clerking: globalForUssd.ussdClerking,
  hospitals: globalForUssd.ussdHospitals,
};

/**
 * Synthesizes an AI Clerking clinical summary & SOAP note from structured symptom inputs.
 */
export function synthesizeAIClerking(params: {
  patientName: string;
  bloodGroup?: string;
  genotype?: string;
  chiefComplaint: string;
  duration: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical';
  associatedSymptoms: string[];
}): {
  triagePriority: 'Routine' | 'Urgent' | 'Emergent';
  aiSummary: string;
  soapDraft: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  differentialDiagnoses: string[];
  recommendedActions: string[];
} {
  const { patientName, bloodGroup = 'O+', genotype = 'AA', chiefComplaint, duration, severity, associatedSymptoms } = params;
  const lowerComplaint = chiefComplaint.toLowerCase();
  const assocText = associatedSymptoms.length > 0 ? associatedSymptoms.join(', ') : 'no red-flag systemic symptoms';

  let triagePriority: 'Routine' | 'Urgent' | 'Emergent' = 'Routine';
  if (
    severity === 'Critical' ||
    severity === 'Severe' ||
    lowerComplaint.includes('chest') ||
    lowerComplaint.includes('breath') ||
    lowerComplaint.includes('bleed')
  ) {
    triagePriority = severity === 'Critical' || lowerComplaint.includes('chest') ? 'Emergent' : 'Urgent';
  } else if (severity === 'Moderate') {
    triagePriority = 'Urgent';
  }

  let differentials = ['Acute Viral Syndrome', 'Systemic Inflammatory Response'];
  let actions = ['Record baseline vital signs (BP, HR, Temp, SpO2)', 'Perform targeted physical examination'];

  if (lowerComplaint.includes('chest') || lowerComplaint.includes('heart') || lowerComplaint.includes('breath')) {
    differentials = ['Acute Coronary Syndrome (I24.9)', 'Hypertensive Heart Crisis', 'Pulmonary Embolism / Pleuritis'];
    actions = ['12-Lead ECG within 10 minutes of arrival', 'Stat Cardiac Troponin I & D-Dimer', 'Continuous SpO2 & Telemetry monitoring'];
  } else if (lowerComplaint.includes('head') || lowerComplaint.includes('dizzy') || lowerComplaint.includes('migraine')) {
    differentials = ['Acute Migraine Without Aura (G43.009)', 'Secondary Hypertensive Headache', 'Tension-Type Cephalgia (G44.209)'];
    actions = ['Stat Blood Pressure & Fundoscopic check', 'Focused cranial nerve & neurological screen', 'Oral/IV non-penicillin analgesia'];
  } else if (lowerComplaint.includes('fever') || lowerComplaint.includes('malaria') || lowerComplaint.includes('chills')) {
    differentials = ['Uncomplicated Plasmodium falciparum Malaria (B50.9)', 'Enteric Fever / Typhoid', 'Acute Upper Respiratory Infection'];
    actions = ['Stat Malaria Rapid Diagnostic Test (mRDT) & Blood Film', 'Full Blood Count (FBC) with differentials', 'Antipyretic therapy & oral rehydration'];
  } else if (lowerComplaint.includes('stomach') || lowerComplaint.includes('abdom') || lowerComplaint.includes('vomit')) {
    differentials = ['Acute Gastritis / Peptic Ulcer Disease (K29.70)', 'Acute Gastroenteritis', 'Biliary Colic / Appendicitis'];
    actions = ['Abdominal palpation & bowel sound auscultation', 'Serum Electrolytes, Urea & Creatinine', 'IV fluid hydration & proton-pump inhibitor'];
  }

  const aiSummary = `${patientName} (${bloodGroup}/${genotype}) presents with ${severity.toLowerCase()} ${chiefComplaint} for ${duration}, associated with ${assocText}. Triage Priority: ${triagePriority.toUpperCase()}.`;

  const soapDraft = {
    subjective: `Patient reports ${chiefComplaint} of ${duration} duration. Severity rated as ${severity}. Associated symptoms: ${assocText}.`,
    objective: `Pre-arrival AI Clerking intake (${triagePriority} priority). Baseline Blood Group: ${bloodGroup}, Genotype: ${genotype}. Awaiting in-person vital signs (BP, HR, Temp, RR, SpO2).`,
    assessment: `Primary working impression: ${differentials[0]}. Differential diagnoses: ${differentials.slice(1).join('; ')}.`,
    plan: actions.map((act, idx) => `${idx + 1}. ${act}`).join('\n'),
  };

  return {
    triagePriority,
    aiSummary,
    soapDraft,
    differentialDiagnoses: differentials,
    recommendedActions: actions,
  };
}

// ---------------------------------------------------------------------------
// MULTILINGUAL USSD DICTIONARY (ENGLISH, YORÙBÁ, HAUSA) - GSM 160-CHAR SAFE
// ---------------------------------------------------------------------------

export const USSD_I18N: Record<
  UssdLanguage,
  {
    rootMenu: string;
    langMenu: string;
    langUpdated: (langLabel: string) => string;
    triageMenu: string;
    triageLabels: {
      '1': string;
      '2': string;
      '3': string;
      '4': string;
      '5': string;
    };
    otherTriagePrompt: string;
    invalidTriage: string;
    pickupSavedOrNew: (savedAddr: string) => string;
    pickupLandmarkPrompt: string;
    sosDispatched: (refNum: string, plate: string, hosp: string, loc: string, eta: number, kinAlert: string) => string;
    unregisteredPhone: string;
    securityLock: (mins: number) => string;
    pinPrompt: (title: string, fullName: string) => string;
    accountLocked15m: string;
    invalidPinRetries: (left: number) => string;
    alreadyRegistered: (fullName: string, code: string) => string;
    onboardStep1Name: string;
    onboardStep2Dob: string;
    onboardStep3Blood: string;
    onboardStep4Address: string;
    onboardStep5KinName: string;
    onboardStep6KinPhone: string;
    onboardStep7Pin: string;
    onboardComplete: (code: string, name: string, kinName: string, kinRel: string) => string;
    portalLoginTitle: string;
    portalMenu: (firstName: string, code: string) => string;
    portalQueueMenu: string;
    portalQueueBooked: (dept: string, fullName: string, token: string) => string;
    portalSecurityMenu: string;
    portalKinPrompt: string;
    portalKinUpdated: (kin: string, rel: string, phone: string) => string;
    portalPinPrompt: string;
    portalPinMustBe4: string;
    portalPinUpdated: string;
    clerkingLoginTitle: string;
    clerkingMenu: (firstName: string) => string;
    clerkingNone: string;
    clerkingStep1Complaint: string;
    clerkingStep2DurSev: string;
    clerkingStep3Assoc: string;
    clerkingSaved: (refCode: string, priority: string, firstName: string) => string;
    ambulanceMenu: string;
    ambulanceTrackPrompt: (hint: string) => string;
    ambulanceNotFound: string;
    ambulanceCrewPinPrompt: string;
    ambulanceCrewPinInvalid: string;
    ambulanceRefPrompt: string;
    ambulanceUpdateMenu: (ref: string, plate: string) => string;
    ambulanceTransferPrompt: string;
    ambulanceTransferBooked: (refNum: string) => string;
    clinicsMenu: string;
    clinicsOpenHeader: string;
    clinicsDrugStock: string;
    clinicsReferralPrompt: string;
    invalidMenuChoice: string;
  }
> = {
  en: {
    rootMenu:
      'ALL-Med Connect USSD\n1. 911 Emergency SOS\n2. Patient Onboard\n3. Patient Login(PIN)\n4. AI Clerking\n5. Ambulance Mgmt\n6. Clinics/Referrals\n7. Lang/Ede/Harshe',
    langMenu:
      'LANGUAGE / EDE / HARSHE / ASUSU:\n1. English\n2. Yoruba (Ede Yoruba)\n3. Hausa (Harshen Hausa)\n4. Igbo (Asusu Igbo)\n00. Main Menu',
    langUpdated: (langLabel) =>
      `Language set to ${langLabel}.\nPress 00 for Main Menu.`,
    triageMenu:
      '911 EMERGENCY TRIAGE:\n1. Accident/Bleeding\n2. Breathing/Chest\n3. Maternity/Labor\n4. Unconscious/Crit\n5. Other (Specify)\n00. Main Menu',
    triageLabels: {
      '1': 'Accident/Bleeding',
      '2': 'Breathing/Chest',
      '3': 'Maternity/Labor',
      '4': 'Unconscious/Crit',
      '5': 'Other Emergency',
    },
    otherTriagePrompt:
      'Specify Emergency Nature (e.g. Snakebite, Poisoning, Severe Burn, Convulsion):\n0. Back',
    invalidTriage: 'Invalid triage option.\n0. Back\n00. Main Menu',
    pickupSavedOrNew: (savedAddr) =>
      `Pickup Location:\n1. Saved: ${savedAddr.slice(0, 28)}\n2. Enter Landmark/LGA\n0. Back`,
    pickupLandmarkPrompt:
      'Enter Pickup Landmark & Area (e.g. Gate Bus Stop, Bodija):\n0. Back',
    sosDispatched: (refNum, plate, hosp, loc, eta, kinAlert) =>
      `SOS #${refNum}: Unit ${plate} (${hosp}) EN-ROUTE to ${loc.slice(0, 22)}. ETA ${eta}m.${kinAlert}`,
    unregisteredPhone:
      'Phone not registered.\nDial Option 2 on Main Menu to Onboard.\n00. Main Menu',
    securityLock: (mins) =>
      `SECURITY LOCK: Too many wrong PIN attempts. Try again in ${mins}m or contact Support.`,
    pinPrompt: (title, fullName) =>
      `${title}\nUser: ${fullName}\nEnter 4-Digit USSD PIN:\n0. Back`,
    accountLocked15m: 'Account locked for 15 mins after 3 invalid PIN attempts.',
    invalidPinRetries: (left) =>
      `Invalid PIN (${left} tries left).\nPress 0 to re-enter PIN\n00. Main Menu`,
    alreadyRegistered: (fullName, code) =>
      `Registered: ${fullName} (${code}).\n1. Re-Onboard / Update\n00. Main Menu`,
    onboardStep1Name: 'NEW PATIENT ONBOARDING\nStep 1/7: Enter Full Name:\n0. Back',
    onboardStep2Dob:
      'Step 2/7: Enter DOB & Gender\nFormat: YYYY-MM-DD M/F\n(e.g. 1995-08-20 F):\n0. Back',
    onboardStep3Blood:
      'Step 3/7: Blood Group & Genotype\n1. O+ AA  2. O+ AS\n3. A+ AA  4. B+ AA\n5. O- AA  6. Other/Skip\n0. Back',
    onboardStep4Address: 'Step 4/7: Enter Residential Address & LGA:\n0. Back',
    onboardStep5KinName:
      'Step 5/7: Emergency Contact Full Name & Relationship\n(e.g. Mary Ade, Sister):\n0. Back',
    onboardStep6KinPhone: 'Step 6/7: Emergency Contact Phone Number:\n0. Back',
    onboardStep7Pin: 'Step 7/7: Create 4-Digit USSD Security PIN for Login:\n0. Back',
    onboardComplete: (code, name, kinName, kinRel) =>
      `Onboarded! ID: ${code}\nName: ${name}\nKin: ${kinName} (${kinRel})\nUSSD PIN set. Dial *384*400# -> 3 to Login.`,
    portalLoginTitle: 'PATIENT PORTAL LOGIN',
    portalMenu: (firstName, code) =>
      `Welcome ${firstName} (${code})\n1. Biodata & Emerg Contact\n2. Lab & Clinical Results\n3. Bills & Invoices\n4. Book/View Queue\n5. Update Kin / PIN`,
    portalQueueMenu:
      'Book Clinic Queue:\n1. General OPD\n2. Cardiology\n3. Maternal/ANC\n4. Pediatrics\n0. Back',
    portalQueueBooked: (dept, fullName, token) =>
      `Booked ${dept} for ${fullName}.\nToken: #${token}. Est Wait: 20m.\nShow SMS/Token at Triage Desk.`,
    portalSecurityMenu:
      'Update Security/Kin:\n1. Update Emergency Contact\n2. Change 4-Digit USSD PIN\n0. Back',
    portalKinPrompt:
      'Enter New Kin Name, Relation & Phone (e.g. Paul, Brother, 08030001111):\n0. Back',
    portalKinUpdated: (kin, rel, phone) =>
      `Emergency Contact Updated:\n${kin} (${rel}) ${phone}`,
    portalPinPrompt: 'Enter New 4-Digit USSD PIN:\n0. Back',
    portalPinMustBe4: 'PIN must be 4 digits.\n0. Back',
    portalPinUpdated: 'Your USSD Security PIN has been updated successfully.',
    clerkingLoginTitle: 'AI CLERKING LOGIN',
    clerkingMenu: (firstName) =>
      `AI CLERKING (${firstName})\n1. Start Symptom Intake\n2. View Last AI Triage\n00. Main Menu`,
    clerkingNone: 'No AI Clerking record found.\n0. Back',
    clerkingStep1Complaint:
      'AI Clerking 1/3: Enter Chief Complaint (e.g. Chest pain, Fever & chills):\n0. Back',
    clerkingStep2DurSev:
      'AI Clerking 2/3: Duration & Severity\n1. <24h Mild   2. 1-3d Moderate\n3. >3d Severe  4. Sudden Critical\n0. Back',
    clerkingStep3Assoc:
      'AI Clerking 3/3: Associated Symptoms\n1. Fever/Chills  2. Nausea/Dizzy\n3. BreathShort   4. None\n0. Back',
    clerkingSaved: (refCode, priority, firstName) =>
      `AI Clerking Saved (${refCode})!\nTriage: ${priority}\nSOAP sent to Doctor Desk for ${firstName}.`,
    ambulanceMenu:
      'AMBULANCE MANAGEMENT\n1. Track Dispatch (#EM-XXXX)\n2. Hospital Fleet Status\n3. Crew Status Update (PIN)\n4. Request Non-Emerg Transfer\n00. Menu',
    ambulanceTrackPrompt: (hint) =>
      `Enter Dispatch Ref${hint} or 1 for My Active SOS:\n0. Back`,
    ambulanceNotFound: 'Dispatch not found.\n0. Back 00. Menu',
    ambulanceCrewPinPrompt: 'PARAMEDIC CAD UPDATE\nEnter Crew PIN (Demo: 9110):\n0. Back',
    ambulanceCrewPinInvalid: 'Invalid Crew PIN.\n0. Retry 00. Menu',
    ambulanceRefPrompt: 'Enter Dispatch Ref (e.g. EM-4092):\n0. Back',
    ambulanceUpdateMenu: (ref, plate) =>
      `Update #${ref} (${plate}):\n1. EN_ROUTE\n2. ARRIVED ON SCENE\n3. COMPLETED HANDOVER\n0. Back`,
    ambulanceTransferPrompt: 'Enter Pickup Facility & Destination:\n0. Back',
    ambulanceTransferBooked: (refNum) =>
      `Transfer Booked! Ref #${refNum}\nUnit MED-005-TX assigned. ETA 12 mins.`,
    clinicsMenu:
      'CLINICS & REFERRALS\n1. Open Emergency Hospitals\n2. Check Essential Drug Stock\n3. Lookup Referral Code\n00. Main Menu',
    clinicsOpenHeader: 'OPEN 24/7 HOSPITALS:',
    clinicsDrugStock:
      'ESSENTIAL STOCK (UCH/MODINS):\n- Paracetamol 500mg: In Stock\n- Amoxicillin 250mg: In Stock\n- Anti-Venom/Insulin: Avail\n0. Back',
    clinicsReferralPrompt: 'Enter Referral Code (e.g. REF-204):\n0. Back',
    invalidMenuChoice: 'Invalid menu choice.\n0. Back\n00. Main Menu',
  },

  yo: {
    rootMenu:
      'ALL-Med Connect USSD\n1. Pajawiri 911 SOS\n2. Iforukosile Titun\n3. Wole Alaisan(PIN)\n4. Ayewo Aarun AI\n5. Isakoso Ambulance\n6. Ile-Iwosan/Oogun\n7. Yi Ede Pada',
    langMenu:
      'YAN EDE RE (LANGUAGE):\n1. English\n2. Yoruba\n3. Hausa\n4. Igbo\n00. Oju-ewe Akoko',
    langUpdated: (langLabel) =>
      `Ede ti yi si ${langLabel}.\nTe 00 fun Oju-ewe Akoko.`,
    triageMenu:
      'PAJAWIRI 911 TRIAGE:\n1. Ijamba/Eje Sisan\n2. Emi/Inira Aya\n3. Ikunle/Abiyamo\n4. Daku/Alaare Gan\n5. Omiran (Salaye)\n00. Oju-ewe Akoko',
    triageLabels: {
      '1': 'Ijamba/Eje Sisan',
      '2': 'Emi/Inira Aya',
      '3': 'Ikunle/Abiyamo',
      '4': 'Daku/Alaare Gan',
      '5': 'Pajawiri Omiran',
    },
    otherTriagePrompt:
      'Salaye iru pajawiri naa (b.a. Obu ejo, Majele, Ina jijo, Giri):\n0. Pada',
    invalidTriage: 'Aayan ko tọ.\n0. Pada\n00. Oju-ewe Akoko',
    pickupSavedOrNew: (savedAddr) =>
      `Ibi Igbe-Alaisan:\n1. Adiresi: ${savedAddr.slice(0, 26)}\n2. Te Ibi Apejuwe Titun\n0. Pada`,
    pickupLandmarkPrompt:
      'Te Ibi Apejuwe & Agbegbe (b.a. Gate Bus Stop, Bodija):\n0. Pada',
    sosDispatched: (refNum, plate, hosp, loc, eta, kinAlert) =>
      `SOS #${refNum}: Ambulance ${plate} (${hosp}) N BO si ${loc.slice(0, 20)}. ETA ${eta}m.${kinAlert}`,
    unregisteredPhone:
      'Ago yi ko ti forukosile.\nYan 2 lori Oju-ewe Akoko.\n00. Oju-ewe Akoko',
    securityLock: (mins) =>
      `ATIMOLE AABO: PIN ti ko tọ poju. Gbiyanju leyin iseju ${mins}.`,
    pinPrompt: (title, fullName) =>
      `${title}\nAlaisan: ${fullName}\nTe PIN oni-nọmba 4 re:\n0. Pada`,
    accountLocked15m: 'A ti ti akọọlẹ fun iseju 15 nitori PIN ti ko tọ.',
    invalidPinRetries: (left) =>
      `PIN ko tọ (Igbiyanju ${left} ku).\nTe 0 lati tun PIN te\n00. Menu`,
    alreadyRegistered: (fullName, code) =>
      `Orukọ wa: ${fullName} (${code}).\n1. Tun-Forukosile/Atunse\n00. Menu`,
    onboardStep1Name: 'IFORUKOSILE ALAISSAN\nIgbese 1/7: Te Oruko Kikun Re:\n0. Pada',
    onboardStep2Dob:
      'Igbese 2/7: Ojo-Ibi & Ako/Abo\nYYYY-MM-DD M/F (b.a. 1995-08-20 F):\n0. Pada',
    onboardStep3Blood:
      'Igbese 3/7: Eje & Genotype\n1. O+ AA  2. O+ AS\n3. A+ AA  4. B+ AA\n5. O- AA  6. Omiran\n0. Pada',
    onboardStep4Address: 'Igbese 4/7: Te Adiresi Ile & Ijoba Ibile (LGA):\n0. Pada',
    onboardStep5KinName:
      'Igbese 5/7: Oruko Olubatan Pajawiri & Ibasepo (b.a. Mary, Egbon):\n0. Pada',
    onboardStep6KinPhone: 'Igbese 6/7: Nomba Ago Olubatan Pajawiri:\n0. Pada',
    onboardStep7Pin: 'Igbese 7/7: Da PIN Aabo oni-nọmba 4 fun Wiwole:\n0. Pada',
    onboardComplete: (code, name, kinName, kinRel) =>
      `Iforukosile Pari! ID: ${code}\nOruko: ${name}\nOlubatan: ${kinName} (${kinRel})\nTe *384*400# -> 3 lati Wole.`,
    portalLoginTitle: 'WIWOLE PORTAL ALAISAN',
    portalMenu: (firstName, code) =>
      `Kaabo ${firstName} (${code})\n1. Biodata & Olubatan\n2. Esi Ayewo Lab\n3. Owo Ile-Iwosan\n4. Eto Laini Dokita\n5. Yi Olubatan/PIN Pada`,
    portalQueueMenu:
      'Yan Eka Dokita:\n1. General OPD\n2. Okan (Cardiology)\n3. Alaboyun (ANC)\n4. Omode (Pediatrics)\n0. Pada',
    portalQueueBooked: (dept, fullName, token) =>
      `A ti gba aaye ${dept} fun ${fullName}.\nToken: #${token}. Iduro: 20m.`,
    portalSecurityMenu:
      'Atunse Aabo/Olubatan:\n1. Yi Olubatan Pajawiri Pada\n2. Yi PIN USSD Pada\n0. Pada',
    portalKinPrompt:
      'Te Oruko Olubatan Titun, Ibasepo & Ago (b.a. Paul,uro,08030001111):\n0. Pada',
    portalKinUpdated: (kin, rel, phone) =>
      `Olubatan Pajawiri ti yi pada:\n${kin} (${rel}) ${phone}`,
    portalPinPrompt: 'Te PIN USSD oni-nọmba 4 Titun:\n0. Pada',
    portalPinMustBe4: 'PIN gbodo je nọmba 4.\n0. Pada',
    portalPinUpdated: 'PIN Aabo USSD re ti yi pada ni aseyori.',
    clerkingLoginTitle: 'WIWOLE AYEWO AI',
    clerkingMenu: (firstName) =>
      `AYEWO AARUN AI (${firstName})\n1. Bere Ayewo Aami Aarun\n2. Wo Esi AI To Gbẹyin\n00. Menu`,
    clerkingNone: 'Ko si akosile Ayewo AI kankan.\n0. Pada',
    clerkingStep1Complaint:
      'Ayewo AI 1/3: Salaye Ohun To N Se O (b.a. Inira aya, Iba):\n0. Pada',
    clerkingStep2DurSev:
      'Ayewo AI 2/3: Ojo Melo & Bi O Se Le To\n1. <24h Die   2. 1-3d Agbedemeji\n3. >3d Lile   4. Pajawiri Ojiji\n0. Pada',
    clerkingStep3Assoc:
      'Ayewo AI 3/3: Aami Aarun Miiran\n1. Iba/Otutu   2. Eebi/Oyi\n3. Emi Kukuru  4. Ko Si Omiran\n0. Pada',
    clerkingSaved: (refCode, priority, firstName) =>
      `Ayewo AI Ti Fipamo (${refCode})!\nIpo: ${priority}\nA ti fi SOAP ranse si Dokita fun ${firstName}.`,
    ambulanceMenu:
      'ISAKOSO AMBULANCE\n1. Topinpin Ambulance (#EM)\n2. Ipo Akojo Ambulance\n3. Atunse Osise (PIN)\n4. Beere Gbigbe Alaisan\n00. Menu',
    ambulanceTrackPrompt: (hint) =>
      `Te Nomba Ref${hint} tabi 1 fun SOS Mi:\n0. Pada`,
    ambulanceNotFound: 'A ko ri Ambulance naa.\n0. Pada 00. Menu',
    ambulanceCrewPinPrompt: 'ATUNSE OSISE AMBULANCE\nTe PIN Osise (Demo: 9110):\n0. Pada',
    ambulanceCrewPinInvalid: 'PIN Osise ko tọ.\n0. Pada 00. Menu',
    ambulanceRefPrompt: 'Te Nomba Dispatch (b.a. EM-4092):\n0. Pada',
    ambulanceUpdateMenu: (ref, plate) =>
      `Atunse #${ref} (${plate}):\n1. EN_ROUTE (Lona)\n2. ARRIVED (Ti De)\n3. COMPLETED (Ti Pari)\n0. Pada`,
    ambulanceTransferPrompt: 'Te Ile-Iwosan Igbe & Ibi Ti O N Lo:\n0. Pada',
    ambulanceTransferBooked: (refNum) =>
      `A ti gba Gbigbe Alaisan! Ref #${refNum}\nMED-005-TX n bo. ETA iseju 12.`,
    clinicsMenu:
      'ILE-IWOSAN & OOGUN\n1. Ile-Iwosan Pajawiri To Si\n2. Ayewo Oogun Pataki\n3. Ye Nomba Ifiranse (Referral)\n00. Menu',
    clinicsOpenHeader: 'ILE-IWOSAN 24/7 TO SI:',
    clinicsDrugStock:
      'OOGUN PATAKI TO WA:\n- Paracetamol 500mg: O Wa\n- Amoxicillin 250mg: O Wa\n- Anti-Venom/Insulin: O Wa\n0. Pada',
    clinicsReferralPrompt: 'Te Nomba Referral (b.a. REF-204):\n0. Pada',
    invalidMenuChoice: 'Aayan ko tọ.\n0. Pada\n00. Oju-ewe Akoko',
  },

  ha: {
    rootMenu:
      'ALL-Med Connect USSD\n1. Gaggawa 911 SOS\n2. Rijistar Mara Lafiya\n3. Shiga da PIN\n4. Binciken AI Triage\n5. Motar Ambulance\n6. Asibiti da Magani\n7. Sauya Harshe',
    langMenu:
      'ZABI HARSHE (LANGUAGE):\n1. English\n2. Yoruba\n3. Hausa\n4. Igbo\n00. Babban Menu',
    langUpdated: (langLabel) =>
      `An zabi harshen ${langLabel}.\nDanna 00 don Babban Menu.`,
    triageMenu:
      'GAGGAWA 911 TRIAGE:\n1. Hadari/Zubar Jini\n2. Numfashi/Kirji\n3. Haihuwa/Nakuda\n4. Suma/Mai Tsanani\n5. Wani Abu (Bayyana)\n00. Babban Menu',
    triageLabels: {
      '1': 'Hadari/Zubar Jini',
      '2': 'Numfashi/Kirji',
      '3': 'Haihuwa/Nakuda',
      '4': 'Suma/Mai Tsanani',
      '5': 'Wata Gaggawa Daban',
    },
    otherTriagePrompt:
      'Bayyana nau\'in gaggawar (misali: Cizon maciji, Guba, Konewa, Farfadiya):\n0. Baya',
    invalidTriage: 'Zabi bai dace ba.\n0. Baya\n00. Babban Menu',
    pickupSavedOrNew: (savedAddr) =>
      `Wurin Dauka:\n1. Adireshi: ${savedAddr.slice(0, 26)}\n2. Shigar da Sabon Wuri\n0. Baya`,
    pickupLandmarkPrompt:
      'Shigar da Alamun Wuri & Unguwa (misali: Gate Bus Stop, Bodija):\n0. Baya',
    sosDispatched: (refNum, plate, hosp, loc, eta, kinAlert) =>
      `SOS #${refNum}: Mota ${plate} (${hosp}) TANA ZUWA ${loc.slice(0, 20)}. ETA ${eta}m.${kinAlert}`,
    unregisteredPhone:
      'Wannan lambar ba ta da rijista.\nZabi 2 a Babban Menu.\n00. Babban Menu',
    securityLock: (mins) =>
      `KULLEN TSARO: An shigar da PIN ba daidai ba. Gwada bayan minti ${mins}.`,
    pinPrompt: (title, fullName) =>
      `${title}\nMara Lafiya: ${fullName}\nShigar da PIN mai lamba 4:\n0. Baya`,
    accountLocked15m: 'An kulle asusun na minti 15 saboda kuskuren PIN sau 3.',
    invalidPinRetries: (left) =>
      `PIN ba daidai ba (Saura gwaji ${left}).\nDanna 0 don sake gwadawa\n00. Menu`,
    alreadyRegistered: (fullName, code) =>
      `An yi rijista: ${fullName} (${code}).\n1. Sabunta Bayanai\n00. Babban Menu`,
    onboardStep1Name: 'RIJISTAR SABON MARA LAFIYA\nMataki 1/7: Cikakken Suna:\n0. Baya',
    onboardStep2Dob:
      'Mataki 2/7: Ranar Haihuwa & Jinsi\nYYYY-MM-DD M/F (misali 1995-08-20 F):\n0. Baya',
    onboardStep3Blood:
      'Mataki 3/7: Rukunin Jini & Genotype\n1. O+ AA  2. O+ AS\n3. A+ AA  4. B+ AA\n5. O- AA  6. Wani\n0. Baya',
    onboardStep4Address: 'Mataki 4/7: Shigar da Adireshin Gida & Karamar Hukuma:\n0. Baya',
    onboardStep5KinName:
      'Mataki 5/7: Sunan Makusanci na Gaggawa & Dangantaka (misali Mary, Yaya):\n0. Baya',
    onboardStep6KinPhone: 'Mataki 6/7: Lambar Wayar Makusanci na Gaggawa:\n0. Baya',
    onboardStep7Pin: 'Mataki 7/7: Kirkiri PIN mai lamba 4 don Shiga:\n0. Baya',
    onboardComplete: (code, name, kinName, kinRel) =>
      `An Kammala Rijista! ID: ${code}\nSuna: ${name}\nMakusanci: ${kinName} (${kinRel})\nDanna *384*400# -> 3 don Shiga.`,
    portalLoginTitle: 'SHIGA SHAFIN MARA LAFIYA',
    portalMenu: (firstName, code) =>
      `Barka ${firstName} (${code})\n1. Bayanai & Makusanci\n2. Sakamakon Gwaji (Lab)\n3. Kudaden Asibiti\n4. Layin Ganin Likita\n5. Sabunta Makusanci/PIN`,
    portalQueueMenu:
      'Zabi Sashen Asibiti:\n1. General OPD\n2. Zuciya (Cardiology)\n3. Mata Masu Ciki (ANC)\n4. Yara (Pediatrics)\n0. Baya',
    portalQueueBooked: (dept, fullName, token) =>
      `An kama layin ${dept} ga ${fullName}.\nLamba: #${token}. Jira: 20m.`,
    portalSecurityMenu:
      'Sabunta Tsaro/Makusanci:\n1. Sabunta Makusanci na Gaggawa\n2. Canza PIN na USSD\n0. Baya',
    portalKinPrompt:
      'Sabon Sunan Makusanci, Dangantaka & Waya (misali Paul, Wa, 08030001111):\n0. Baya',
    portalKinUpdated: (kin, rel, phone) =>
      `An Sabunta Makusanci:\n${kin} (${rel}) ${phone}`,
    portalPinPrompt: 'Shigar da Sabon PIN mai lamba 4:\n0. Baya',
    portalPinMustBe4: 'PIN dole ya kasance lamba 4.\n0. Baya',
    portalPinUpdated: 'An sabunta PIN na USSD cikin nasara.',
    clerkingLoginTitle: 'SHIGA BINCIKEN AI',
    clerkingMenu: (firstName) =>
      `BINCIKEN AI (${firstName})\n1. Fara Shigar da Alamun Ciwo\n2. Duba Sakamakon AI na Karshe\n00. Menu`,
    clerkingNone: 'Babu bayanin Binciken AI tukuna.\n0. Baya',
    clerkingStep1Complaint:
      'Binciken AI 1/3: Rubuta Babbar Matsalar (misali Ciwon kirji, Zazzabi):\n0. Baya',
    clerkingStep2DurSev:
      'Binciken AI 2/3: Tsawon Lokaci & Tsanani\n1. <24h Kadan  2. 1-3d Matsakaici\n3. >3d Mai Zafi 4. Gaggawa\n0. Baya',
    clerkingStep3Assoc:
      'Binciken AI 3/3: Sauran Alamomi\n1. Zazzabi/Dari  2. Amai/Jiri\n3. Numfashi      4. Babu\n0. Baya',
    clerkingSaved: (refCode, priority, firstName) =>
      `An Adana Binciken AI (${refCode})!\nMataki: ${priority}\nAn tura SOAP ga Likita don ${firstName}.`,
    ambulanceMenu:
      'GUDANAR DA AMBULANCE\n1. Bibiya Mota (#EM-XXXX)\n2. Matsayin Motocin Asibiti\n3. Sabuntawar Ma\'aikata (PIN)\n4. Bukatar Daukar Mara Lafiya\n00. Menu',
    ambulanceTrackPrompt: (hint) =>
      `Shigar da Lambar Ref${hint} ko 1 don SOS Dina:\n0. Baya`,
    ambulanceNotFound: 'Ba a sami bayanin motar ba.\n0. Baya 00. Menu',
    ambulanceCrewPinPrompt: 'SABUNTAWAR MA\'AIKATAN AMBULANCE\nShigar da PIN (Demo: 9110):\n0. Baya',
    ambulanceCrewPinInvalid: 'PIN na ma\'aikaci ba daidai ba.\n0. Baya 00. Menu',
    ambulanceRefPrompt: 'Shigar da Lambar Dispatch (misali EM-4092):\n0. Baya',
    ambulanceUpdateMenu: (ref, plate) =>
      `Sabunta #${ref} (${plate}):\n1. EN_ROUTE (Hanya)\n2. ARRIVED (An Iso)\n3. COMPLETED (An Kammala)\n0. Baya`,
    ambulanceTransferPrompt: 'Shigar da Asibitin Dauka & Inda Za a Kai:\n0. Baya',
    ambulanceTransferBooked: (refNum) =>
      `An Kama Motar Dauka! Ref #${refNum}\nAn tura MED-005-TX. ETA minti 12.`,
    clinicsMenu:
      'ASIBITI DA MAGUNGUNA\n1. Asibitocin Gaggawa A Bude\n2. Duba Magunguna Masu Muhimmanci\n3. Duba Lambar Turawa (Referral)\n00. Menu',
    clinicsOpenHeader: 'ASIBITOCIN 24/7 A BUDE:',
    clinicsDrugStock:
      'MAGUNGUNA A AKWAI:\n- Paracetamol 500mg: Akwai\n- Amoxicillin 250mg: Akwai\n- Anti-Venom/Insulin: Akwai\n0. Baya',
    clinicsReferralPrompt: 'Shigar da Lambar Referral (misali REF-204):\n0. Baya',
    invalidMenuChoice: 'Zabi bai dace ba.\n0. Baya\n00. Babban Menu',
  },

  ig: {
    rootMenu:
      'ALL-Med Connect USSD\n1. Mberede 911 SOS\n2. Debanye Aha Ohuru\n3. Banye Onye Oria(PIN)\n4. Nyocha Oria AI\n5. Ugboala Ambulance\n6. Uloogwu & Ogwu\n7. Gbanwee Asusu',
    langMenu:
      'HORO ASUSU GI (LANGUAGE):\n1. English\n2. Yoruba\n3. Hausa\n4. Igbo\n00. Isi Menu',
    langUpdated: (langLabel) =>
      `Agbanweela asusu gaa na ${langLabel}.\nPịa 00 maka Isi Menu.`,
    triageMenu:
      'MBEREDE 911 TRIAGE:\n1. Ihe Mberede/Obara\n2. Ume/Mgbu Obi\n3. Omumu Nwa/Ime\n4. Atufuru Uche/Oke Oria\n5. Nke Ozo (Kowaa)\n00. Isi Menu',
    triageLabels: {
      '1': 'Ihe Mberede/Obara',
      '2': 'Ume/Mgbu Obi',
      '3': 'Omumu Nwa/Ime',
      '4': 'Atufuru Uche/Oke Oria',
      '5': 'Mberede Nke Ozo',
    },
    otherTriagePrompt:
      'Kowaa udi ihe mberede ahu (dika: Ata agwo, Nsi, Oku, Odido):\n0. Azu',
    invalidTriage: 'Nhọrọ adịghị mma.\n0. Azu\n00. Isi Menu',
    pickupSavedOrNew: (savedAddr) =>
      `Ebe Ibu Onye Oria:\n1. Adreesi: ${savedAddr.slice(0, 26)}\n2. Tinye Ebe Ohuru\n0. Azu`,
    pickupLandmarkPrompt:
      'Tinye Amaokwu Ebe &ógbè (dika: Gate Bus Stop, Bodija):\n0. Azu',
    sosDispatched: (refNum, plate, hosp, loc, eta, kinAlert) =>
      `SOS #${refNum}: Ambulance ${plate} (${hosp}) NA-ABIA na ${loc.slice(0, 20)}. ETA ${eta}m.${kinAlert}`,
    unregisteredPhone:
      'Edebanyeghi akara ekwenti a.\nHoro 2 na Isi Menu.\n00. Isi Menu',
    securityLock: (mins) =>
      `MKPOCHI NCHEBE: PIN ezighi ezi kariri. Nwaa ozo ka nkeji ${mins} gasiri.`,
    pinPrompt: (title, fullName) =>
      `${title}\nOnye Oria: ${fullName}\nTinye PIN akara 4 gi:\n0. Azu`,
    accountLocked15m: 'Akpochiri akaụntụ maka nkeji 15 n\'ihi PIN ezighi ezi ugboro 3.',
    invalidPinRetries: (left) =>
      `PIN ezighi ezi (Ohere ${left} fọdụrụ).\nPịa 0 itinye PIN ozo\n00. Menu`,
    alreadyRegistered: (fullName, code) =>
      `Edebanyela aha: ${fullName} (${code}).\n1. Melite Ndebanye Aha\n00. Isi Menu`,
    onboardStep1Name: 'NDEBANYE AHA ONYE ORIA OHURU\nNzọụkwụ 1/7: Aha Gi Zuru Ezu:\n0. Azu',
    onboardStep2Dob:
      'Nzọụkwụ 2/7: Ubochi Omumu & Nwoke/Nwanyi\nYYYY-MM-DD M/F (dika 1995-08-20 F):\n0. Azu',
    onboardStep3Blood:
      'Nzọụkwụ 3/7: Obara & Genotype\n1. O+ AA  2. O+ AS\n3. A+ AA  4. B+ AA\n5. O- AA  6. Nke Ozo\n0. Azu',
    onboardStep4Address: 'Nzọụkwụ 4/7: Tinye Adreesi Ulo & LGA:\n0. Azu',
    onboardStep5KinName:
      'Nzọụkwụ 5/7: Aha Onye Ikotsi Mberede & Mmekorita (dika Mary, Nwanne):\n0. Azu',
    onboardStep6KinPhone: 'Nzọụkwụ 6/7: Akara Ekwenti Onye Ikotsi Mberede:\n0. Azu',
    onboardStep7Pin: 'Nzọụkwụ 7/7: Mepụta PIN Nchebe akara 4 maka Ibanye:\n0. Azu',
    onboardComplete: (code, name, kinName, kinRel) =>
      `Ndebanye Aha Ezuola! ID: ${code}\nAha: ${name}\nOnye Ikotsi: ${kinName} (${kinRel})\nPịa *384*400# -> 3 ibanye.`,
    portalLoginTitle: 'NBANYE PORTAL ONYE ORIA',
    portalMenu: (firstName, code) =>
      `Nnoo ${firstName} (${code})\n1. Biodata & Onye Ikotsi\n2. Mpụta Nyocha Lab\n3. Ugwo Uloogwu\n4. Debanye Ahiri Dokita\n5. Melite Onye Ikotsi/PIN`,
    portalQueueMenu:
      'Horo Ngalaba Uloogwu:\n1. General OPD\n2. Obi (Cardiology)\n3. Nne Dime (ANC)\n4. Umuntakiri (Pediatrics)\n0. Azu',
    portalQueueBooked: (dept, fullName, token) =>
      `Edebanyela ${dept} maka ${fullName}.\nToken: #${token}. Nchere: 20m.`,
    portalSecurityMenu:
      'Melite Nchebe/Onye Ikotsi:\n1. Melite Onye Ikotsi Mberede\n2. Gbanwee PIN USSD\n0. Azu',
    portalKinPrompt:
      'Aha Onye Ikotsi Ohuru, Mmekorita & Ekwenti (dika Paul, Nwanne, 08030001111):\n0. Azu',
    portalKinUpdated: (kin, rel, phone) =>
      `Emelitela Onye Ikotsi Mberede:\n${kin} (${rel}) ${phone}`,
    portalPinPrompt: 'Tinye PIN USSD akara 4 Ohuru:\n0. Azu',
    portalPinMustBe4: 'PIN ga-abụrịrị akara 4.\n0. Azu',
    portalPinUpdated: 'Emelitela PIN Nchebe USSD gi nke oma.',
    clerkingLoginTitle: 'NBANYE NYOCHA AI',
    clerkingMenu: (firstName) =>
      `NYOCHA ORIA AI (${firstName})\n1. Malite Ndebanye Mgbaama Oria\n2. Lee Mpụta AI Ikpeazu\n00. Menu`,
    clerkingNone: 'Enweghị ndekọ Nyocha AI obula.\n0. Azu',
    clerkingStep1Complaint:
      'Nyocha AI 1/3: Kowaa Isi Nsogbu Ahu (dika Mgbu obi, Ahu oku):\n0. Azu',
    clerkingStep2DurSev:
      'Nyocha AI 2/3: Oge O Were & Ike Ya\n1. <24h Ntakiri 2. 1-3d Etiti\n3. >3d Ike      4. Mberede\n0. Azu',
    clerkingStep3Assoc:
      'Nyocha AI 3/3: Mgbaama Ndi Ozo\n1. Ahu Oku/Oyi  2. Agbo/ isi Oyi\n3. Ume Mkpirisi 4. Onweghi\n0. Azu',
    clerkingSaved: (refCode, priority, firstName) =>
      `Echekwara Nyocha AI (${refCode})!\nỌkwa: ${priority}\nEzipụla SOAP na tebụl Dokita maka ${firstName}.`,
    ambulanceMenu:
      'NJIKWA AMBULANCE\n1. Soro Ugboala (#EM-XXXX)\n2. Onodu Ugboala Uloogwu\n3. Nmelite Ndị Oru (PIN)\n4. Rịọ Nbufe Onye Oria\n00. Menu',
    ambulanceTrackPrompt: (hint) =>
      `Tinye Akara Ref${hint} ma obu 1 maka SOS M:\n0. Azu`,
    ambulanceNotFound: 'Ahụghị ozi Ambulance ahu.\n0. Azu 00. Menu',
    ambulanceCrewPinPrompt: 'NMELITE NDI ORU AMBULANCE\nTinye PIN Oru (Demo: 9110):\n0. Azu',
    ambulanceCrewPinInvalid: 'PIN Oru ezighi ezi.\n0. Azu 00. Menu',
    ambulanceRefPrompt: 'Tinye Akara Dispatch (dika EM-4092):\n0. Azu',
    ambulanceUpdateMenu: (ref, plate) =>
      `Melite #${ref} (${plate}):\n1. EN_ROUTE (N'uzo)\n2. ARRIVED (Erutela)\n3. COMPLETED (Emezuru)\n0. Azu`,
    ambulanceTransferPrompt: 'Tinye Uloogwu Ibu & Ebe Ana-aga:\n0. Azu',
    ambulanceTransferBooked: (refNum) =>
      `Edebanyela Ugboala Nbufe! Ref #${refNum}\nMED-005-TX na-abia. ETA nkeji 12.`,
    clinicsMenu:
      'ULOOGWU & OGWU\n1. Uloogwu Mberede Mepeere\n2. Nyochaa Ogwu Dị Mkpa\n3. Chọọ Akara Nbufe (Referral)\n00. Menu',
    clinicsOpenHeader: 'ULOOGWU 24/7 MEPEERE:',
    clinicsDrugStock:
      'OGWU DI N\'ULOOGWU:\n- Paracetamol 500mg: Dị\n- Amoxicillin 250mg: Dị\n- Anti-Venom/Insulin: Dị\n0. Azu',
    clinicsReferralPrompt: 'Tinye Akara Referral (dika REF-204):\n0. Azu',
    invalidMenuChoice: 'Nhọrọ adịghị mma.\n0. Azu\n00. Isi Menu',
  },
};


