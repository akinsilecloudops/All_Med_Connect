// ALL-Med Connect Mock Database Service Implementation (Local Storage Backed)

import {
  UserProfile,
  SignInResult,
  PatientProfile,
  AIClerkingRecord,
  ClinicalRecord,
  DiagnosticRequest,
  InventoryItem,
  PurchaseOrder,
  BillingDossier,
  Invoice,
  Timesheet,
  LeaveRequest,
  SupportTicket,
  SupportMessage,
  Ambulance,
  EmergencyDispatch,
  AuditLog,
  UserRole,
  SurgicalConsent,
  ContinuationNote,
  PatientObservation,
  CustomRole,
  RolePermission,
  Appointment,
  InAppNotification,
  WorkShift,
  ShiftAssignment,
  PatientDutyAssignment,
  MedicationTimeSlot,
  EmergencyAlarm
} from './api';

// Helper to load/save from localStorage
function getStore<T>(key: string, defaultVal: T): T {
  if (typeof window === 'undefined') return defaultVal;
  const item = localStorage.getItem(key);
  return item ? JSON.parse(item) : defaultVal;
}

function saveStore<T>(key: string, val: T) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(val));
  }
}

// Initial Mock Datasets
const initialProfiles: UserProfile[] = [
  { id: 'admin-1', email: 'admin@modinsclinic.com', fullName: 'Dr. Adrian Sterling', role: 'Admin', department: 'Administration' },
  { id: 'doc-1', email: 'doctor@modinsclinic.com', fullName: 'Dr. Beatrice Vance', role: 'Doctor', department: 'Cardiology' },
  { id: 'nurse-1', email: 'nurse@modinsclinic.com', fullName: 'Nurse Charles Dinsmore', role: 'Nurse', department: 'Emergency' },
  { id: 'lab-1', email: 'labtech@modinsclinic.com', fullName: 'Dr. Linda Patel', role: 'Lab Tech', department: 'Diagnostics' },
  { id: 'pharm-1', email: 'pharmacist@modinsclinic.com', fullName: 'Philip Morris', role: 'Pharmacist', department: 'Pharmacy' },
  { id: 'bursar-1', email: 'bursar@modinsclinic.com', fullName: 'Brian Miller', role: 'Bursar', department: 'Bursary & Accounts' },
  { id: 'hr-1', email: 'hr@modinsclinic.com', fullName: 'Harriet Ross', role: 'HR', department: 'Human Resources' },
  { id: 'support-1', email: 'support@modinsclinic.com', fullName: 'Sarah Conner', role: 'Support', department: 'Helpdesk' },
  { id: 'patient-1', email: 'patient@modinsclinic.com', fullName: 'Emma Watson', role: 'Patient', phone: '+2348031234567' },
  { id: 'dispatcher-1', email: 'dispatcher@modinsclinic.com', fullName: 'Frank Castle', role: 'Dispatcher', department: 'Emergency' },
  { id: 'registrar-1', email: 'registrar@modinsclinic.com', fullName: 'Regina Phalange', role: 'Registrar', department: 'Registration' }
];

const initialPatients: PatientProfile[] = [
  {
    id: 'patient-1',
    email: 'patient@modinsclinic.com',
    fullName: 'Emma Watson',
    role: 'Patient',
    phone: '+2348031234567',
    dob: '1992-04-15',
    gender: 'Female',
    bloodGroup: 'O+',
    genotype: 'AA',
    allergies: ['Penicillin', 'Peanuts'],
    address: '221B Bodija Estate, Ibadan',
    lga: 'Ibadan North',
    emergencyContact: 'John Watson',
    emergencyPhone: '+2348039876543',
    emergencyRelationship: 'Spouse',
    ussdPin: '1234',
    telemedicineConsent: true,
    consentDate: new Date().toISOString()
  }
];

const initialAIClerkingRecords: AIClerkingRecord[] = [
  {
    id: 'clerk-101',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    channel: 'ussd',
    chiefComplaint: 'Persistent frontal headache with mild photophobia and episodic dizziness',
    symptomDuration: '3 days',
    severity: 'Moderate',
    associatedSymptoms: ['Photophobia', 'Mild nausea', 'Fatigue'],
    medicalHistoryNotes: 'Known Penicillin & Peanut allergy. Currently on follow-up for hyperlipidemia.',
    triagePriority: 'Urgent',
    aiSummary: '34yo female (O+, AA) presenting via USSD (*384*400#) with a 3-day history of moderate frontal headache, photophobia, and episodic dizziness. Requires blood pressure evaluation and neurological screening to rule out secondary migraine or hypertensive urgency.',
    soapDraft: {
      subjective: 'Patient reports a 3-day history of persistent throbbing frontal headache rated Moderate, accompanied by light sensitivity (photophobia), mild nausea, and fatigue. Denies neck stiffness, visual aura, or focal weakness.',
      objective: 'Pending in-clinic vital signs check (BP, HR, Temp, SpO2) and focused neurological/fundoscopic exam. Known allergies: Penicillin, Peanuts.',
      assessment: '1. Acute migraine without aura vs. tension-type headache.\n2. Rule out secondary headache / hypertensive elevation given recent dyslipidemia.',
      plan: '1. Check stat blood pressure and pulse oximetry on arrival.\n2. Oral analgesia (avoid NSAIDs if GI sensitive; strictly avoid Penicillin derivatives).\n3. Neurological assessment and hydration therapy.'
    },
    differentialDiagnoses: ['Acute Migraine Without Aura (G43.009)', 'Tension-Type Headache (G44.209)', 'Hypertensive Urgency / Secondary Headache'],
    recommendedActions: ['Check Blood Pressure & SpO2 immediately upon arrival', 'Perform focused neurological & cranial nerve exam', 'Review recent Lipid Profile (LAB-10293)'],
    status: 'submitted',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  }
];

const initialAppointments: Appointment[] = [
  {
    id: 'appt-1',
    appointmentNumber: 'APT-10001',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    doctorId: 'doc-1',
    doctorName: 'Dr. Beatrice Vance',
    scheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    durationMinutes: 30,
    type: 'virtual',
    status: 'scheduled',
    reason: 'Follow-up on lipid profile results',
    notes: 'Please review lab values before joining.',
    videoRoomUrl: 'https://fairmeeting.net/modinsclinic-appt-1-room',
    createdAt: new Date().toISOString()
  }
];

const initialInventory: InventoryItem[] = [
  { id: 'inv-1', name: 'Paracetamol 500mg', sku: 'DRUG-PCM-500', batchNumber: 'B-PCM2026', expiryDate: '2027-12-31', stockLevel: 1200, reorderThreshold: 100, unitPrice: 1.50, category: 'tablet', updatedAt: new Date().toISOString() },
  { id: 'inv-2', name: 'Amoxicillin 250mg', sku: 'DRUG-AMX-250', batchNumber: 'B-AMX2026', expiryDate: '2026-09-30', stockLevel: 450, reorderThreshold: 50, unitPrice: 4.20, category: 'tablet', updatedAt: new Date().toISOString() },
  { id: 'inv-3', name: 'Ibuprofen 400mg', sku: 'DRUG-IBU-400', batchNumber: 'B-IBU2025', expiryDate: '2026-02-15', stockLevel: 8, reorderThreshold: 20, unitPrice: 2.00, category: 'tablet', updatedAt: new Date().toISOString() },
  { id: 'inv-4', name: 'Cough Syrup (Benylin)', sku: 'DRUG-COUGH-BEN', batchNumber: 'B-COUGH2026', expiryDate: '2026-07-01', stockLevel: 80, reorderThreshold: 15, unitPrice: 8.50, category: 'syrup', updatedAt: new Date().toISOString() }
];

const initialAmbulances: Ambulance[] = [
  { id: 'amb-1', plateNumber: 'MED-001-TX', status: 'available', driverId: 'dispatcher-1', paramedicId: 'nurse-1', currentGps: { lat: 6.5244, lng: 3.3792 }, lastUpdated: new Date().toISOString() },
  { id: 'amb-2', plateNumber: 'MED-002-TX', status: 'maintenance', lastUpdated: new Date().toISOString() }
];

const initialContinuationNotes: ContinuationNote[] = [
  {
    id: 'cn-1',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    noteDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    noteText: 'Patient presented with mild throat pain and headache. Prescribed paracetamol and advised warm saline rinses.',
    recordedBy: 'doc-1',
    recordedByName: 'Dr. Beatrice Vance',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'cn-2',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    noteDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    noteText: 'Patient reviews that headache has resolved but complaints of light cough persist. Added syrup Benylin.',
    recordedBy: 'doc-1',
    recordedByName: 'Dr. Beatrice Vance',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

const initialObservations: PatientObservation[] = [
  {
    id: 'obs-1',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    recordedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    bloodPressure: '120/80',
    temperature: 36.8,
    pulse: 72,
    respiratoryRate: 16,
    fluidIntakeMouth: '200ml Water',
    fluidIntakeIv: 'None',
    fluidOutputUrine: '150ml',
    fluidOutputOther: 'None',
    drugs: 'Paracetamol 500mg',
    patientCondition: 'Stable, sleeping comfortably',
    recordedBy: 'nurse-1',
    recordedByName: 'Nurse Charles Dinsmore',
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'obs-2',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    recordedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    bloodPressure: '122/82',
    temperature: 37.0,
    pulse: 75,
    respiratoryRate: 18,
    fluidIntakeMouth: '150ml Tea',
    fluidIntakeIv: 'None',
    fluidOutputUrine: '200ml',
    fluidOutputOther: 'None',
    drugs: 'Benylin Syrup 10ml',
    patientCondition: 'Alert, responsive, mild coughing',
    recordedBy: 'nurse-1',
    recordedByName: 'Nurse Charles Dinsmore',
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  }
];

const initialSurgicalConsents: SurgicalConsent[] = [
  {
    id: 'consent-1',
    patientId: 'patient-1',
    patientName: 'Emma Watson',
    operationName: 'Appendectomy',
    anestheticType: 'General Anesthesia',
    discretionAgreement: true,
    consenterName: 'Emma Watson',
    consenterSignature: 'Emma Watson',
    relationshipToPatient: 'Self',
    consenterAddress: '221B Baker St, London',
    consentDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    witnessName: 'Dr. Beatrice Vance',
    createdBy: 'doc-1',
    createdByName: 'Dr. Beatrice Vance',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// In-memory audit logger helper
function writeAudit(userId: string, action: string, tableName: string, recordId: string, oldData: any, newData: any) {
  const logs = getStore<AuditLog[]>('shms_audit_logs', []);
  const newLog: AuditLog = {
    id: logs.length + 1,
    userId,
    userEmail: initialProfiles.find(p => p.id === userId)?.email || 'system@modinsclinic.com',
    action,
    tableName,
    recordId,
    oldData,
    newData,
    timestamp: new Date().toISOString()
  };
  saveStore('shms_audit_logs', [newLog, ...logs]);
}

// -------------------------------------------------------------
// IMPLEMENTATIONS
// -------------------------------------------------------------
const defaultPermissionsMatrix: Record<string, string[]> = {
  'Admin': [
    'can_manage_users',
    'can_manage_permissions',
    'can_view_audit_logs',
    'can_view_clinical_records',
    'can_edit_clinical_records',
    'can_view_financials',
    'can_approve_invoices',
    'can_onboard_patients',
    'can_download_ehr',
    'can_add_vitals',
    'can_initiate_consent',
    'can_manage_schedules'
  ],
  'Doctor': [
    'can_view_clinical_records',
    'can_edit_clinical_records',
    'can_download_ehr',
    'can_add_vitals',
    'can_initiate_consent'
  ],
  'Nurse': [
    'can_view_clinical_records',
    'can_edit_clinical_records',
    'can_onboard_patients',
    'can_download_ehr',
    'can_add_vitals',
    'can_initiate_consent'
  ],
  'Lab Tech': [
    'can_view_clinical_records',
    'can_edit_clinical_records',
    'can_add_vitals'
  ],
  'Pharmacist': [
    'can_view_clinical_records'
  ],
  'Bursar': [
    'can_view_financials',
    'can_approve_invoices'
  ],
  'HR': [
    'can_manage_users',
    'can_manage_schedules'
  ],
  'DepartmentHead': [
    'can_manage_schedules'
  ],
  'Registrar': [
    'can_onboard_patients'
  ],
  'Patient': [
    'can_download_ehr'
  ],
  'Auditor': [
    'can_view_audit_logs',
    'can_view_financials',
    'can_view_clinical_records'
  ],
  'Dispatcher': [],
  'Support': []
};

async function triggerEmail(to: string, subject: string, html: string) {
  try {
    await fetch('/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ to, subject, html })
    });
  } catch (error) {
    console.error('Failed to trigger email notification:', error);
  }
}

export const MockAuthService = {
  async getCurrentUser(): Promise<UserProfile | null> {
    const activeId = getStore<string>('shms_active_user_id', 'doc-1'); // Default to Doctor for explore-friendliness
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    return profiles.find(p => p.id === activeId) || null;
  },

  async switchUser(role: UserRole): Promise<UserProfile> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    let target = profiles.find(p => p.role === role);
    if (!target) {
      // Create profile on the fly
      target = {
        id: `mock-${role.toLowerCase()}`,
        email: `${role.toLowerCase()}@modinsclinic.com`,
        fullName: `Mock ${role}`,
        role: role,
        department: 'General'
      };
      profiles.push(target);
      saveStore('shms_profiles', profiles);
    }
    saveStore('shms_active_user_id', target.id);
    return target;
  },

  async getProfiles(): Promise<UserProfile[]> {
    return getStore<UserProfile[]>('shms_profiles', initialProfiles);
  },

  async createProfile(profile: Omit<UserProfile, 'id'> & {
    dob?: string;
    gender?: string;
    bloodGroup?: string;
    genotype?: string;
    address?: string;
    lga?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
    emergencyRelationship?: string;
    ussdPin?: string;
  }): Promise<UserProfile> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const { dob, gender, bloodGroup, genotype, address, lga, emergencyContact, emergencyPhone, emergencyRelationship, ussdPin, ...baseProfile } = profile;
    const newProfile = {
      ...baseProfile,
      id: `usr-${Math.random().toString(36).substring(2, 9)}`
    };
    profiles.push(newProfile);
    saveStore('shms_profiles', profiles);

    // Auto-create patient extension if profile is Patient
    if (profile.role === 'Patient') {
      const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
      const newPatient: PatientProfile = {
        ...newProfile,
        dob,
        gender,
        bloodGroup,
        genotype,
        address,
        lga,
        emergencyContact,
        emergencyPhone,
        emergencyRelationship,
        ussdPin: ussdPin || '1234',
        telemedicineConsent: false
      } as any;
      patients.push(newPatient);
      saveStore('shms_patients', patients);
    }

    const currentUser = await this.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'profiles', newProfile.id, null, newProfile);
    return newProfile;
  },

  async updateProfile(id: string, updates: Partial<UserProfile> & {
    dob?: string;
    gender?: string;
    bloodGroup?: string;
    genotype?: string;
    address?: string;
    lga?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
    emergencyRelationship?: string;
    ussdPin?: string;
  }): Promise<UserProfile> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const idx = profiles.findIndex(p => p.id === id);
    if (idx !== -1) {
      const old = { ...profiles[idx] };
      const { dob, gender, bloodGroup, genotype, address, lga, emergencyContact, emergencyPhone, emergencyRelationship, ussdPin, ...baseUpdates } = updates;
      profiles[idx] = { ...profiles[idx], ...baseUpdates };
      saveStore('shms_profiles', profiles);

      // If patient, update patient record
      const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
      const pIdx = patients.findIndex(p => p.id === id);
      if (pIdx !== -1) {
        patients[pIdx] = {
          ...patients[pIdx],
          ...baseUpdates,
          dob: dob !== undefined ? dob : patients[pIdx].dob,
          gender: gender !== undefined ? gender : patients[pIdx].gender,
          bloodGroup: bloodGroup !== undefined ? bloodGroup : patients[pIdx].bloodGroup,
          genotype: genotype !== undefined ? genotype : patients[pIdx].genotype,
          address: address !== undefined ? address : patients[pIdx].address,
          lga: lga !== undefined ? lga : patients[pIdx].lga,
          emergencyContact: emergencyContact !== undefined ? emergencyContact : patients[pIdx].emergencyContact,
          emergencyPhone: emergencyPhone !== undefined ? emergencyPhone : patients[pIdx].emergencyPhone,
          emergencyRelationship: emergencyRelationship !== undefined ? emergencyRelationship : patients[pIdx].emergencyRelationship,
          ussdPin: ussdPin !== undefined ? ussdPin : patients[pIdx].ussdPin,
        } as any;
        saveStore('shms_patients', patients);
      } else if (profiles[idx].role === 'Patient') {
        const newPatient: PatientProfile = {
          ...profiles[idx],
          dob,
          gender,
          bloodGroup,
          genotype,
          address,
          lga,
          emergencyContact,
          emergencyPhone,
          emergencyRelationship,
          ussdPin: ussdPin || '1234',
          telemedicineConsent: false
        } as any;
        patients.push(newPatient);
        saveStore('shms_patients', patients);
      }

      const currentUser = await this.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'profiles', id, old, profiles[idx]);
      return profiles[idx];
    }
    throw new Error('Profile not found');
  },

  async deleteProfile(id: string): Promise<void> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const idx = profiles.findIndex(p => p.id === id);
    if (idx !== -1) {
      const old = profiles[idx];
      const updated = profiles.filter(p => p.id !== id);
      saveStore('shms_profiles', updated);

      const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
      const updatedPatients = patients.filter(p => p.id !== id);
      saveStore('shms_patients', updatedPatients);

      const currentUser = await this.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'DELETE', 'profiles', id, old, null);
    }
  },

  async getCustomRoles(): Promise<CustomRole[]> {
    return getStore<CustomRole[]>('shms_custom_roles', []);
  },

  async createCustomRole(name: string, description?: string): Promise<CustomRole> {
    const roles = getStore<CustomRole[]>('shms_custom_roles', []);
    const exists = roles.find(r => r.name.toLowerCase() === name.toLowerCase());
    if (exists) return exists;
    const newRole: CustomRole = {
      id: name.toLowerCase().replace(/\s+/g, '-'),
      name,
      description,
      createdAt: new Date().toISOString()
    };
    roles.push(newRole);
    saveStore('shms_custom_roles', roles);

    // Initialize with empty permissions or standard patient/nurse permissions? Let's leave empty.
    const currentUser = await this.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'custom_roles', newRole.id, null, newRole);
    return newRole;
  },

  async updateCustomRole(id: string, updates: Partial<CustomRole>): Promise<CustomRole> {
    const roles = getStore<CustomRole[]>('shms_custom_roles', []);
    const idx = roles.findIndex(r => r.id === id || r.name.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Custom role not found');
    const old = { ...roles[idx] };
    roles[idx] = { ...roles[idx], ...updates };
    saveStore('shms_custom_roles', roles);
    const currentUser = await this.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'custom_roles', id, old, roles[idx]);
    return roles[idx];
  },

  async deleteCustomRole(name: string): Promise<void> {
    const roles = getStore<CustomRole[]>('shms_custom_roles', []);
    const target = roles.find(r => r.name.toLowerCase() === name.toLowerCase());
    if (target) {
      const updated = roles.filter(r => r.id !== target.id);
      saveStore('shms_custom_roles', updated);

      // Clean up permissions mapping
      const permissionsMap = getStore<Record<string, string[]>>('shms_role_permissions', {});
      delete permissionsMap[target.name];
      saveStore('shms_role_permissions', permissionsMap);

      const currentUser = await this.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'DELETE', 'custom_roles', target.id, target, null);
    }
  },

  async getRolePermissions(role: string): Promise<string[]> {
    const permissionsMap = getStore<Record<string, string[]>>('shms_role_permissions', {});
    if (permissionsMap[role] !== undefined) {
      return permissionsMap[role];
    }
    return defaultPermissionsMatrix[role] || [];
  },

  async updateRolePermissions(role: string, permissions: string[]): Promise<void> {
    const permissionsMap = getStore<Record<string, string[]>>('shms_role_permissions', {});
    const old = permissionsMap[role] || defaultPermissionsMatrix[role] || [];
    permissionsMap[role] = permissions;
    saveStore('shms_role_permissions', permissionsMap);

    const currentUser = await this.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'role_permissions', role, old, permissions);
  },

  async checkPermission(role: string, permission: string): Promise<boolean> {
    const permissions = await this.getRolePermissions(role);
    return permissions.includes(permission);
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('Not authenticated');
    saveStore(`shms_mock_password_${currentUser.id}`, newPassword);
    writeAudit(currentUser.id, 'UPDATE_PASSWORD', 'profiles', currentUser.id, null, { success: true });
  },

  async updateMfaStatus(enabled: boolean): Promise<void> {
    const currentUser = await this.getCurrentUser();
    if (!currentUser) throw new Error('Not authenticated');
    saveStore(`shms_mock_mfa_${currentUser.id}`, enabled);
    writeAudit(currentUser.id, 'UPDATE_MFA', 'profiles', currentUser.id, null, { mfaEnabled: enabled });
  },

  async signIn(email: string, password: string): Promise<SignInResult> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const user = profiles.find(p => p.email.toLowerCase() === email.toLowerCase());
    if (!user) throw new Error('Invalid email or password.');

    const storedPass = getStore<string>(`shms_mock_password_${user.id}`, 'password');
    if (password !== storedPass) {
      throw new Error('Invalid email or password.');
    }

    const mfaEnabled = localStorage.getItem(`shms_mock_mfa_${user.id}`) === 'true';

    if (mfaEnabled) {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem(`shms_mfa_code_${email.toLowerCase()}`, code);
      sessionStorage.setItem(`shms_mfa_temp_pass_${email.toLowerCase()}`, password);
      return { user, mfaRequired: true };
    }

    saveStore('shms_active_user_id', user.id);
    writeAudit(user.id, 'LOGIN', 'profiles', user.id, null, { success: true });
    return { user, mfaRequired: false };
  },

  async verifyMfaCode(email: string, code: string): Promise<UserProfile> {
    const storedCode = localStorage.getItem(`shms_mfa_code_${email.toLowerCase()}`);
    if (!storedCode || storedCode !== code) {
      throw new Error('Invalid or expired 2FA code.');
    }

    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const user = profiles.find(p => p.email.toLowerCase() === email.toLowerCase());
    if (!user) throw new Error('User not found.');

    const tempPassword = sessionStorage.getItem(`shms_mfa_temp_pass_${email.toLowerCase()}`);
    if (!tempPassword) {
      throw new Error('Session expired. Please sign in again.');
    }

    // Complete login
    saveStore('shms_active_user_id', user.id);
    writeAudit(user.id, 'LOGIN', 'profiles', user.id, null, { success: true, mfa: true });

    // Cleanup
    localStorage.removeItem(`shms_mfa_code_${email.toLowerCase()}`);
    sessionStorage.removeItem(`shms_mfa_temp_pass_${email.toLowerCase()}`);

    return user;
  },

  async signOut(): Promise<void> {
    const activeId = getStore<string>('shms_active_user_id', '');
    if (activeId) {
      writeAudit(activeId, 'LOGOUT', 'profiles', activeId, null, null);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('shms_active_user_id');
    }
  },

  async signUp(email: string, password: string, metadata: {
    fullName: string;
    phone?: string;
    dob?: string;
    gender?: string;
    bloodGroup?: string;
    genotype?: string;
    address?: string;
    lga?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
    emergencyRelationship?: string;
    ussdPin?: string;
  }): Promise<UserProfile> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const exists = profiles.find(p => p.email.toLowerCase() === email.toLowerCase());
    if (exists) throw new Error('A user with this email already exists.');

    const newProfile: UserProfile = {
      id: `usr-${Math.random().toString(36).substring(2, 9)}`,
      email: email,
      fullName: metadata.fullName,
      role: 'Patient',
      phone: metadata.phone,
      isApproved: false,
      createdAt: new Date().toISOString()
    };

    profiles.push(newProfile);
    saveStore('shms_profiles', profiles);

    saveStore(`shms_mock_password_${newProfile.id}`, password);

    const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
    const newPatient: PatientProfile = {
      ...newProfile,
      dob: metadata.dob,
      gender: metadata.gender,
      bloodGroup: metadata.bloodGroup,
      genotype: metadata.genotype,
      address: metadata.address,
      lga: metadata.lga,
      emergencyContact: metadata.emergencyContact,
      emergencyPhone: metadata.emergencyPhone,
      emergencyRelationship: metadata.emergencyRelationship,
      ussdPin: metadata.ussdPin || '1234',
      telemedicineConsent: false
    } as any;
    patients.push(newPatient);
    saveStore('shms_patients', patients);

    const admins = profiles.filter(p => p.role === 'Admin');
    for (const admin of admins) {
      await this.createInAppNotification(
        admin.id,
        'Pending Patient Approval',
        `A new patient, ${metadata.fullName}, has registered and requires approval.`
      );
    }

    writeAudit(newProfile.id, 'SIGNUP', 'profiles', newProfile.id, null, newProfile);
    return newProfile;
  },

  async uploadAvatar(userId: string, file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async getNotifications(userId: string): Promise<InAppNotification[]> {
    const notifs = getStore<InAppNotification[]>('shms_notifications', []);
    return notifs.filter(n => n.userId === userId);
  },

  async markNotificationAsRead(id: string): Promise<void> {
    const notifs = getStore<InAppNotification[]>('shms_notifications', []);
    const idx = notifs.findIndex(n => n.id === id);
    if (idx !== -1) {
      notifs[idx].read = true;
      saveStore('shms_notifications', notifs);
      window.dispatchEvent(new Event('shms_new_notification'));
    }
  },

  async deleteNotification(id: string): Promise<void> {
    const notifs = getStore<InAppNotification[]>('shms_notifications', []);
    saveStore('shms_notifications', notifs.filter(n => n.id !== id));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('shms_new_notification'));
    }
  },

  async createInAppNotification(userId: string, title: string, message: string): Promise<InAppNotification> {
    const notifs = getStore<InAppNotification[]>('shms_notifications', []);
    const newNotif: InAppNotification = {
      id: `notif-${Math.random().toString(36).substring(2, 9)}`,
      userId,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString()
    };
    notifs.unshift(newNotif);
    saveStore('shms_notifications', notifs);
    window.dispatchEvent(new Event('shms_new_notification'));
    return newNotif;
  }
};

export const MockClinicalService = {
  async getPatients(): Promise<PatientProfile[]> {
    const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
    // Ensure initial patient-1 always has emergencyRelationship & ussdPin populated even if cached from earlier localStorage
    return patients.map(p => {
      if (p.id === 'patient-1') {
        return {
          ...p,
          phone: p.phone || '+2348031234567',
          lga: p.lga || 'Ibadan North',
          emergencyContact: p.emergencyContact || 'John Watson',
          emergencyPhone: p.emergencyPhone || '+2348039876543',
          emergencyRelationship: p.emergencyRelationship || 'Spouse',
          ussdPin: p.ussdPin || '1234',
        };
      }
      return p;
    });
  },

  async getPatientById(id: string): Promise<PatientProfile | null> {
    const patients = await this.getPatients();
    return patients.find(p => p.id === id) || null;
  },

  async updatePatientBiodata(patientId: string, updates: Partial<PatientProfile>): Promise<PatientProfile> {
    const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
    const idx = patients.findIndex(p => p.id === patientId);
    if (idx === -1) throw new Error('Patient not found');
    const old = { ...patients[idx] };
    patients[idx] = { ...patients[idx], ...updates };
    saveStore('shms_patients', patients);

    // Sync base profile fields if changed
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const profIdx = profiles.findIndex(p => p.id === patientId);
    if (profIdx !== -1) {
      if (updates.fullName) profiles[profIdx].fullName = updates.fullName;
      if (updates.phone) profiles[profIdx].phone = updates.phone;
      saveStore('shms_profiles', profiles);
    }

    writeAudit(patientId, 'UPDATE', 'patients', patientId, old, patients[idx]);
    return patients[idx];
  },

  async getAIClerkingRecords(patientId?: string): Promise<AIClerkingRecord[]> {
    const records = getStore<AIClerkingRecord[]>('shms_ai_clerking_records', initialAIClerkingRecords);
    const filtered = patientId ? records.filter(r => r.patientId === patientId) : records;
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createAIClerkingRecord(record: Omit<AIClerkingRecord, 'id' | 'createdAt' | 'status'>): Promise<AIClerkingRecord> {
    const records = getStore<AIClerkingRecord[]>('shms_ai_clerking_records', initialAIClerkingRecords);
    const newRecord: AIClerkingRecord = {
      ...record,
      id: `clerk-${Math.random().toString(36).substring(2, 8)}`,
      status: 'submitted',
      createdAt: new Date().toISOString()
    };
    records.unshift(newRecord);
    saveStore('shms_ai_clerking_records', records);
    writeAudit(record.patientId, 'INSERT', 'ai_clerking_records', newRecord.id, null, newRecord);
    return newRecord;
  },

  async markAIClerkingImported(id: string): Promise<void> {
    const records = getStore<AIClerkingRecord[]>('shms_ai_clerking_records', initialAIClerkingRecords);
    const idx = records.findIndex(r => r.id === id);
    if (idx !== -1) {
      records[idx].status = 'imported_to_soap';
      saveStore('shms_ai_clerking_records', records);
    }
  },

  async updateAIClerkingRecord(id: string, updates: Partial<AIClerkingRecord>): Promise<AIClerkingRecord> {
    const records = getStore<AIClerkingRecord[]>('shms_ai_clerking_records', initialAIClerkingRecords);
    const idx = records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error('AI Clerking record not found');
    const old = { ...records[idx] };
    records[idx] = { ...records[idx], ...updates };
    saveStore('shms_ai_clerking_records', records);
    writeAudit(records[idx].patientId, 'UPDATE', 'ai_clerking_records', id, old, records[idx]);
    return records[idx];
  },

  async deleteAIClerkingRecord(id: string): Promise<void> {
    const records = getStore<AIClerkingRecord[]>('shms_ai_clerking_records', initialAIClerkingRecords);
    const old = records.find(r => r.id === id);
    saveStore('shms_ai_clerking_records', records.filter(r => r.id !== id));
    if (old) {
      writeAudit(old.patientId, 'DELETE', 'ai_clerking_records', id, old, null);
    }
  },

  async savePatientConsent(id: string): Promise<void> {
    const patients = getStore<PatientProfile[]>('shms_patients', initialPatients);
    const idx = patients.findIndex(p => p.id === id);
    if (idx !== -1) {
      const old = { ...patients[idx] };
      patients[idx].telemedicineConsent = true;
      patients[idx].consentDate = new Date().toISOString();
      saveStore('shms_patients', patients);
      writeAudit(id, 'UPDATE', 'patients', id, old, patients[idx]);
    }
  },

  async getRecordsByPatient(patientId: string): Promise<ClinicalRecord[]> {
    const records = getStore<ClinicalRecord[]>('shms_clinical_records', []);
    return records.filter(r => r.patientId === patientId);
  },

  async createClinicalRecord(record: Omit<ClinicalRecord, 'id' | 'createdAt'>): Promise<ClinicalRecord> {
    const records = getStore<ClinicalRecord[]>('shms_clinical_records', []);
    const newRecord: ClinicalRecord = {
      ...record,
      id: `rec-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    records.push(newRecord);
    saveStore('shms_clinical_records', records);

    // Write to audit log
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'clinical_records', newRecord.id, null, newRecord);
    return newRecord;
  },

  async updateClinicalRecord(id: string, updates: Partial<ClinicalRecord>): Promise<ClinicalRecord> {
    const records = getStore<ClinicalRecord[]>('shms_clinical_records', []);
    const idx = records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error('Clinical record not found');
    const old = { ...records[idx] };
    records[idx] = { ...records[idx], ...updates };
    saveStore('shms_clinical_records', records);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'clinical_records', id, old, records[idx]);
    return records[idx];
  },

  async deleteClinicalRecord(id: string): Promise<void> {
    const records = getStore<ClinicalRecord[]>('shms_clinical_records', []);
    const old = records.find(r => r.id === id);
    saveStore('shms_clinical_records', records.filter(r => r.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'clinical_records', id, old, null);
  },

  async createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest> {
    const requests = getStore<DiagnosticRequest[]>('shms_diagnostic_requests', []);
    const newReq: DiagnosticRequest = {
      ...req,
      id: `diag-${Math.random().toString(36).substring(2, 9)}`,
      status: 'pending',
      finalCost: 0,
      isLocked: true,
      createdAt: new Date().toISOString()
    };
    requests.push(newReq);
    saveStore('shms_diagnostic_requests', requests);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'diagnostic_requests', newReq.id, null, newReq);
    return newReq;
  },

  async getSurgicalConsents(patientId: string): Promise<SurgicalConsent[]> {
    return getStore<SurgicalConsent[]>('shms_surgical_consents', initialSurgicalConsents).filter(c => c.patientId === patientId);
  },

  async createSurgicalConsent(consent: Omit<SurgicalConsent, 'id' | 'createdAt'>): Promise<SurgicalConsent> {
    const consents = getStore<SurgicalConsent[]>('shms_surgical_consents', initialSurgicalConsents);
    const currentUser = await MockAuthService.getCurrentUser();
    const newConsent: SurgicalConsent = {
      ...consent,
      id: `consent-${Math.random().toString(36).substring(2, 9)}`,
      createdByName: currentUser?.fullName || 'Staff Member',
      createdAt: new Date().toISOString()
    };
    consents.push(newConsent);
    saveStore('shms_surgical_consents', consents);

    writeAudit(currentUser?.id || 'system', 'INSERT', 'surgical_consents', newConsent.id, null, newConsent);
    return newConsent;
  },

  async updateSurgicalConsent(id: string, updates: Partial<SurgicalConsent>): Promise<SurgicalConsent> {
    const consents = getStore<SurgicalConsent[]>('shms_surgical_consents', initialSurgicalConsents);
    const idx = consents.findIndex(c => c.id === id);
    if (idx === -1) throw new Error('Surgical consent not found');
    const old = { ...consents[idx] };
    consents[idx] = { ...consents[idx], ...updates };
    saveStore('shms_surgical_consents', consents);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'surgical_consents', id, old, consents[idx]);
    return consents[idx];
  },

  async deleteSurgicalConsent(id: string): Promise<void> {
    const consents = getStore<SurgicalConsent[]>('shms_surgical_consents', initialSurgicalConsents);
    const old = consents.find(c => c.id === id);
    saveStore('shms_surgical_consents', consents.filter(c => c.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'surgical_consents', id, old, null);
  },

  async signSurgicalConsent(id: string, signatureData: {
    consenterName: string;
    consenterSignature: string;
    relationshipToPatient: string;
    consenterAddress?: string;
    witnessName?: string;
    discretionAgreement: boolean;
  }): Promise<SurgicalConsent> {
    const consents = getStore<SurgicalConsent[]>('shms_surgical_consents', initialSurgicalConsents);
    const idx = consents.findIndex(c => c.id === id);
    if (idx === -1) throw new Error('Consent form not found.');

    const old = { ...consents[idx] };
    consents[idx] = {
      ...consents[idx],
      consenterName: signatureData.consenterName,
      consenterSignature: signatureData.consenterSignature,
      relationshipToPatient: signatureData.relationshipToPatient,
      consenterAddress: signatureData.consenterAddress,
      witnessName: signatureData.witnessName,
      discretionAgreement: signatureData.discretionAgreement,
      consentDate: new Date().toISOString()
    };
    saveStore('shms_surgical_consents', consents);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'surgical_consents', id, old, consents[idx]);
    return consents[idx];
  },

  async getContinuationNotes(patientId: string): Promise<ContinuationNote[]> {
    return getStore<ContinuationNote[]>('shms_continuation_notes', initialContinuationNotes)
      .filter(n => n.patientId === patientId)
      .sort((a, b) => new Date(b.noteDate).getTime() - new Date(a.noteDate).getTime());
  },

  async createContinuationNote(note: Omit<ContinuationNote, 'id' | 'createdAt'>): Promise<ContinuationNote> {
    const notes = getStore<ContinuationNote[]>('shms_continuation_notes', initialContinuationNotes);
    const newNote: ContinuationNote = {
      ...note,
      id: `cn-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    notes.push(newNote);
    saveStore('shms_continuation_notes', notes);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'continuation_notes', newNote.id, null, newNote);
    return newNote;
  },

  async updateContinuationNote(id: string, updates: Partial<ContinuationNote>): Promise<ContinuationNote> {
    const notes = getStore<ContinuationNote[]>('shms_continuation_notes', initialContinuationNotes);
    const idx = notes.findIndex(n => n.id === id);
    if (idx === -1) throw new Error('Continuation note not found');
    const old = { ...notes[idx] };
    notes[idx] = { ...notes[idx], ...updates };
    saveStore('shms_continuation_notes', notes);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'continuation_notes', id, old, notes[idx]);
    return notes[idx];
  },

  async deleteContinuationNote(id: string): Promise<void> {
    const notes = getStore<ContinuationNote[]>('shms_continuation_notes', initialContinuationNotes);
    const old = notes.find(n => n.id === id);
    saveStore('shms_continuation_notes', notes.filter(n => n.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'continuation_notes', id, old, null);
  },

  async getPatientObservations(patientId: string): Promise<PatientObservation[]> {
    return getStore<PatientObservation[]>('shms_patient_observations', initialObservations)
      .filter(o => o.patientId === patientId)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  },

  async createPatientObservation(obs: Omit<PatientObservation, 'id' | 'createdAt'>): Promise<PatientObservation> {
    const list = getStore<PatientObservation[]>('shms_patient_observations', initialObservations);
    const newObs: PatientObservation = {
      ...obs,
      id: `obs-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    list.push(newObs);
    saveStore('shms_patient_observations', list);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'patient_observations', newObs.id, null, newObs);
    return newObs;
  },

  async updatePatientObservation(id: string, updates: Partial<PatientObservation>): Promise<PatientObservation> {
    const list = getStore<PatientObservation[]>('shms_patient_observations', initialObservations);
    const idx = list.findIndex(o => o.id === id);
    if (idx === -1) throw new Error('Patient observation not found');
    const old = { ...list[idx] };
    list[idx] = { ...list[idx], ...updates };
    saveStore('shms_patient_observations', list);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'patient_observations', id, old, list[idx]);
    return list[idx];
  },

  async deletePatientObservation(id: string): Promise<void> {
    const list = getStore<PatientObservation[]>('shms_patient_observations', initialObservations);
    const old = list.find(o => o.id === id);
    saveStore('shms_patient_observations', list.filter(o => o.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'patient_observations', id, old, null);
  },

  async getAppointments(patientId?: string, doctorId?: string): Promise<Appointment[]> {
    let appts = getStore<Appointment[]>('shms_appointments', initialAppointments);
    if (patientId) {
      appts = appts.filter(a => a.patientId === patientId);
    }
    if (doctorId) {
      appts = appts.filter(a => a.doctorId === doctorId);
    }
    return appts.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  },

  async createAppointment(appointment: Omit<Appointment, 'id' | 'appointmentNumber' | 'createdAt'>): Promise<Appointment> {
    const appts = getStore<Appointment[]>('shms_appointments', initialAppointments);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);

    const patient = profiles.find(p => p.id === appointment.patientId);
    const doctor = profiles.find(p => p.id === appointment.doctorId);

    const newAppt: Appointment = {
      ...appointment,
      id: `appt-${Math.random().toString(36).substring(2, 9)}`,
      appointmentNumber: `APT-${Math.floor(10000 + Math.random() * 90000)}`,
      patientName: patient?.fullName || 'Unknown Patient',
      doctorName: doctor?.fullName || 'Unknown Doctor',
      createdAt: new Date().toISOString()
    };

    appts.push(newAppt);
    saveStore('shms_appointments', appts);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'appointments', newAppt.id, null, newAppt);

    if (patient?.email) {
      const typeLabel = newAppt.type === 'virtual' ? 'Telemedicine' : 'In-Person';
      await triggerEmail(
        patient.email,
        `Appointment Booking Requested: ${newAppt.appointmentNumber}`,
        `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
          <h2 style="color: #4f46e5;">Appointment Booking Request Received</h2>
          <p>Dear ${patient.fullName},</p>
          <p>We have received your booking request for a <strong>${typeLabel}</strong> appointment.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Appointment ID:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${newAppt.appointmentNumber}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Doctor:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${newAppt.doctorName}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Scheduled Date:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(newAppt.scheduledAt).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Status:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;"><span style="background: #fef3c7; color: #d97706; padding: 2px 8px; border-radius: 4px; font-size: 14px;">Awaiting Approval</span></td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Reason:</td>
              <td style="padding: 8px; border-bottom: 1px solid #ddd;">${newAppt.reason || 'None'}</td>
            </tr>
          </table>
          <p>Our coordinators will review your request and confirm doctor availability shortly. You will receive an email once it is approved.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
          <p style="font-size: 12px; color: #777;">This is a system transactional email from ALL-Med Connect Hospital Management System.</p>
        </div>`
      );
    }

    return newAppt;
  },

  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment> {
    const appts = getStore<Appointment[]>('shms_appointments', initialAppointments);
    const idx = appts.findIndex(a => a.id === id);
    if (idx === -1) throw new Error('Appointment not found');

    const old = { ...appts[idx] };
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);

    if (updates.doctorId && updates.doctorId !== old.doctorId) {
      const doctor = profiles.find(p => p.id === updates.doctorId);
      updates.doctorName = doctor?.fullName || 'Unknown Doctor';
    }

    appts[idx] = { ...appts[idx], ...updates };
    saveStore('shms_appointments', appts);

    const updated = appts[idx];
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'appointments', id, old, updated);

    const patient = profiles.find(p => p.id === updated.patientId);
    const doctor = profiles.find(p => p.id === updated.doctorId);

    // Check if status changed to scheduled/approved
    if (updates.status === 'scheduled' && (old.status === 'pending' || old.status === 'waiting_room')) {
      const typeLabel = updated.type === 'virtual' ? 'Telemedicine' : 'In-Person';
      const videoHtml = updated.type === 'virtual' && updated.videoRoomUrl
        ? `<p style="margin-top: 15px;"><strong>Virtual Call Join Link:</strong><br />
           <a href="${updated.videoRoomUrl}" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Join Video Meeting</a></p>`
        : '';

      if (patient?.email) {
        await triggerEmail(
          patient.email,
          `Appointment Confirmed: ${updated.appointmentNumber}`,
          `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
            <h2 style="color: #059669;">Your Appointment has been Confirmed!</h2>
            <p>Dear ${patient.fullName},</p>
            <p>Your <strong>${typeLabel}</strong> appointment booking has been approved and scheduled.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Appointment ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${updated.appointmentNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Assigned Doctor:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${updated.doctorName}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Date & Time:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(updated.scheduledAt).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Coordinator Note:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${updated.notes || 'No notes provided.'}</td>
              </tr>
            </table>
            ${videoHtml}
            <p>Please log in to your dashboard to reschedule, cancel, or join the meeting if virtual.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
            <p style="font-size: 12px; color: #777;">This is a system transactional email from ALL-Med Connect Hospital Management System.</p>
          </div>`
        );
      }

      if (doctor?.email) {
        await triggerEmail(
          doctor.email,
          `New Appointment Scheduled: ${updated.appointmentNumber}`,
          `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
            <h2 style="color: #4f46e5;">New Appointment Scheduled</h2>
            <p>Dear ${doctor.fullName},</p>
            <p>A new <strong>${typeLabel}</strong> consultation has been assigned and scheduled to you.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Patient Name:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${patient?.fullName || 'Emma Watson'}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Date & Time:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(updated.scheduledAt).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Chief Complaint:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${updated.reason || 'None'}</td>
              </tr>
            </table>
            ${updated.type === 'virtual' && updated.videoRoomUrl ? `<p><a href="${updated.videoRoomUrl}" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Start Call Console</a></p>` : ''}
            <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
            <p style="font-size: 12px; color: #777;">This is an automated provider notification from ALL-Med Connect.</p>
          </div>`
        );
      }
    }

    return updated;
  },

  async cancelAppointment(id: string, reason: string, cancelledBy: string): Promise<Appointment> {
    return this.updateAppointment(id, {
      status: 'cancelled',
      cancellationReason: reason,
      cancelledBy: cancelledBy,
      cancelledAt: new Date().toISOString()
    });
  },

  async deleteAppointment(id: string): Promise<void> {
    const appts = getStore<Appointment[]>('shms_appointments', initialAppointments);
    const old = appts.find(a => a.id === id);
    saveStore('shms_appointments', appts.filter(a => a.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'appointments', id, old, null);
  }
};

export const MockDiagnosticsService = {
  async getPendingRequests(): Promise<DiagnosticRequest[]> {
    const defaultSeed: DiagnosticRequest[] = [
      {
        id: 'd1111111-1111-1111-1111-111111111111',
        patientId: 'patient-1',
        patientName: 'Emma Watson',
        doctorId: 'doc-1',
        doctorName: 'Dr. Beatrice Vance',
        testType: 'lab',
        testName: 'Lipid Profile',
        clinicalNotes: 'Suspected hyperlipidemia',
        estimatedCost: 50.00,
        finalCost: 65.00,
        labTechId: 'lab-1',
        status: 'completed',
        resultsData: '"Cholesterol: 240 mg/dL (Abnormal), Triglycerides: 160 mg/dL, HDL: 45 mg/dL"',
        isAbnormal: true,
        isLocked: false,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        specimen: 'Blood',
        moiDate: 'Fasting - 12 hours',
        labNo: 'LAB-10293',
        dateReceived: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        dateDispatched: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        technologistName: 'Dr. Linda Patel'
      }
    ];
    return getStore<DiagnosticRequest[]>('shms_diagnostic_requests', defaultSeed);
  },

  async getRequestsByPatient(patientId: string): Promise<DiagnosticRequest[]> {
    const all = await this.getPendingRequests();
    return all.filter(r => r.patientId === patientId);
  },

  async createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest> {
    return MockClinicalService.createDiagnosticRequest(req);
  },

  async updateDiagnosticRequest(id: string, updates: Partial<DiagnosticRequest>): Promise<DiagnosticRequest> {
    const requests = await this.getPendingRequests();
    const idx = requests.findIndex(r => r.id === id);
    if (idx === -1) throw new Error('Diagnostic request not found');
    const old = { ...requests[idx] };
    requests[idx] = { ...requests[idx], ...updates };
    saveStore('shms_diagnostic_requests', requests);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'diagnostic_requests', id, old, requests[idx]);
    return requests[idx];
  },

  async deleteDiagnosticRequest(id: string): Promise<void> {
    const requests = await this.getPendingRequests();
    const old = requests.find(r => r.id === id);
    saveStore('shms_diagnostic_requests', requests.filter(r => r.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'diagnostic_requests', id, old, null);
  },

  async updatePricing(id: string, cost: number): Promise<void> {
    const requests = await this.getPendingRequests();
    const idx = requests.findIndex(r => r.id === id);
    if (idx !== -1) {
      const old = { ...requests[idx] };
      requests[idx].finalCost = cost;
      requests[idx].status = 'pricing';
      saveStore('shms_diagnostic_requests', requests);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'diagnostic_requests', id, old, requests[idx]);

      // Push to Pending Bill dossier automatically
      await pushToBillingDossier(requests[idx]);
    }
  },

  async uploadResults(
    id: string,
    results: string,
    isAbnormal: boolean,
    extraFields?: {
      labNo?: string;
      specimen?: string;
      dateReceived?: string;
      dateDispatched?: string;
      technologistName?: string;
    }
  ): Promise<void> {
    const requests = await this.getPendingRequests();
    const idx = requests.findIndex(r => r.id === id);
    if (idx !== -1) {
      const old = { ...requests[idx] };
      requests[idx].resultsData = results;
      requests[idx].isAbnormal = isAbnormal;
      requests[idx].status = 'completed';
      if (extraFields) {
        if (extraFields.labNo !== undefined) requests[idx].labNo = extraFields.labNo;
        if (extraFields.specimen !== undefined) requests[idx].specimen = extraFields.specimen;
        if (extraFields.dateReceived !== undefined) requests[idx].dateReceived = extraFields.dateReceived;
        if (extraFields.dateDispatched !== undefined) requests[idx].dateDispatched = extraFields.dateDispatched;
        if (extraFields.technologistName !== undefined) requests[idx].technologistName = extraFields.technologistName;
      }
      saveStore('shms_diagnostic_requests', requests);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'diagnostic_requests', id, old, requests[idx]);
    }
  }
};

// Internal helper to aggregate billing items
async function pushToBillingDossier(diagReq: DiagnosticRequest) {
  const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);

  // Find pending dossier for this patient
  let dossier = dossiers.find(d => d.patientId === diagReq.patientId && d.status === 'pending');
  if (!dossier) {
    dossier = {
      id: `dos-${Math.random().toString(36).substring(2, 9)}`,
      patientId: diagReq.patientId,
      patientName: diagReq.patientName || 'Emma Watson',
      totalAmount: 0,
      insuranceProvider: 'None',
      insuranceClaimStatus: 'none',
      status: 'pending',
      items: [],
      createdAt: new Date().toISOString()
    };
    dossiers.push(dossier);
  }

  // Add bill item
  const newItem = {
    id: `bi-${Math.random().toString(36).substring(2, 9)}`,
    dossierId: dossier.id,
    itemType: 'lab' as const,
    referenceId: diagReq.id,
    description: diagReq.testName,
    cost: diagReq.finalCost,
    createdAt: new Date().toISOString()
  };

  dossier.items.push(newItem);
  dossier.totalAmount = dossier.items.reduce((acc, curr) => acc + curr.cost, 0);

  saveStore('shms_billing_dossiers', dossiers);
  writeAudit('system', 'INSERT', 'billing_items', newItem.id, null, newItem);
}

export const MockInventoryService = {
  async getItems(): Promise<InventoryItem[]> {
    return getStore<InventoryItem[]>('shms_inventory', initialInventory);
  },

  async createItem(item: Omit<InventoryItem, 'id' | 'updatedAt'>): Promise<InventoryItem> {
    const items = getStore<InventoryItem[]>('shms_inventory', initialInventory);
    const newItem: InventoryItem = {
      ...item,
      id: `item-${Math.random().toString(36).substring(2, 9)}`,
      updatedAt: new Date().toISOString()
    };
    items.unshift(newItem);
    saveStore('shms_inventory', items);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'inventory_items', newItem.id, null, newItem);
    return newItem;
  },

  async updateItem(id: string, updates: Partial<InventoryItem>): Promise<void> {
    const items = getStore<InventoryItem[]>('shms_inventory', initialInventory);
    const idx = items.findIndex(i => i.id === id);
    if (idx !== -1) {
      const old = { ...items[idx] };
      items[idx] = { ...items[idx], ...updates, updatedAt: new Date().toISOString() };
      saveStore('shms_inventory', items);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'inventory_items', id, old, items[idx]);
    }
  },

  async deleteItem(id: string): Promise<void> {
    const items = getStore<InventoryItem[]>('shms_inventory', initialInventory);
    const old = items.find(i => i.id === id);
    saveStore('shms_inventory', items.filter(i => i.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'inventory_items', id, old, null);
  },

  async createPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'createdAt' | 'status'>): Promise<PurchaseOrder> {
    const pos = getStore<PurchaseOrder[]>('shms_purchase_orders', []);
    const newPo: PurchaseOrder = {
      ...po,
      id: `po-${Math.random().toString(36).substring(2, 9)}`,
      status: 'draft',
      createdAt: new Date().toISOString()
    };
    pos.push(newPo);
    saveStore('shms_purchase_orders', pos);

    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'purchase_orders', newPo.id, null, newPo);
    return newPo;
  },

  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return getStore<PurchaseOrder[]>('shms_purchase_orders', []);
  },

  async updatePurchaseOrder(id: string, updates: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    const pos = getStore<PurchaseOrder[]>('shms_purchase_orders', []);
    const idx = pos.findIndex(p => p.id === id);
    if (idx === -1) throw new Error('Purchase order not found');
    const old = { ...pos[idx] };
    pos[idx] = { ...pos[idx], ...updates };
    if (updates.items) {
      pos[idx].totalCost = pos[idx].items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
    }
    saveStore('shms_purchase_orders', pos);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'purchase_orders', id, old, pos[idx]);
    return pos[idx];
  },

  async deletePurchaseOrder(id: string): Promise<void> {
    const pos = getStore<PurchaseOrder[]>('shms_purchase_orders', []);
    const old = pos.find(p => p.id === id);
    saveStore('shms_purchase_orders', pos.filter(p => p.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'purchase_orders', id, old, null);
  },

  async approvePurchaseOrder(id: string, adminId: string): Promise<void> {
    const pos = getStore<PurchaseOrder[]>('shms_purchase_orders', []);
    const idx = pos.findIndex(p => p.id === id);
    if (idx !== -1) {
      const old = { ...pos[idx] };
      pos[idx].status = 'approved';
      pos[idx].approvedBy = adminId;
      saveStore('shms_purchase_orders', pos);
      writeAudit(adminId, 'UPDATE', 'purchase_orders', id, old, pos[idx]);
    }
  },

  async receivePurchaseOrder(id: string): Promise<void> {
    const pos = getStore<PurchaseOrder[]>('shms_purchase_orders', []);
    const idx = pos.findIndex(p => p.id === id);
    if (idx !== -1 && pos[idx].status === 'approved') {
      const old = { ...pos[idx] };
      pos[idx].status = 'received';
      saveStore('shms_purchase_orders', pos);

      // Automatically update inventory stock levels
      const inventory = getStore<InventoryItem[]>('shms_inventory', initialInventory);
      pos[idx].items.forEach(poItem => {
        const item = inventory.find(i => i.id === poItem.itemId);
        if (item) {
          item.stockLevel += poItem.quantity;
          item.updatedAt = new Date().toISOString();
        }
      });
      saveStore('shms_inventory', inventory);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'purchase_orders', id, old, pos[idx]);
    }
  }
};

export const MockBillingService = {
  async getPendingDossiers(): Promise<BillingDossier[]> {
    return getStore<BillingDossier[]>('shms_billing_dossiers', []);
  },

  async getDossierById(id: string): Promise<BillingDossier | null> {
    const dossiers = await this.getPendingDossiers();
    return dossiers.find(d => d.id === id) || null;
  },

  async createDossier(dossier: {
    patientId: string;
    patientName?: string;
    insuranceProvider?: string;
    items?: { itemType: 'consultation' | 'lab' | 'pharmacy' | 'ward'; referenceId: string; description: string; cost: number }[];
  }): Promise<BillingDossier> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const dossierId = `dos-${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date().toISOString();
    const mappedItems = (dossier.items || []).map(it => ({
      id: `bi-${Math.random().toString(36).substring(2, 9)}`,
      dossierId,
      itemType: it.itemType,
      referenceId: it.referenceId || 'manual',
      description: it.description,
      cost: Number(it.cost) || 0,
      createdAt: now
    }));
    const newDossier: BillingDossier = {
      id: dossierId,
      patientId: dossier.patientId,
      patientName: dossier.patientName || 'Patient',
      totalAmount: mappedItems.reduce((sum, it) => sum + it.cost, 0),
      insuranceProvider: dossier.insuranceProvider || 'None',
      insuranceClaimStatus: dossier.insuranceProvider && dossier.insuranceProvider !== 'None' ? 'submitted' : 'none',
      status: 'pending',
      items: mappedItems,
      createdAt: now
    };
    dossiers.unshift(newDossier);
    saveStore('shms_billing_dossiers', dossiers);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'billing_dossiers', newDossier.id, null, newDossier);
    return newDossier;
  },

  async updateDossier(id: string, updates: Partial<BillingDossier>): Promise<BillingDossier> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const idx = dossiers.findIndex(d => d.id === id);
    if (idx === -1) throw new Error('Billing dossier not found');
    const old = { ...dossiers[idx] };
    dossiers[idx] = { ...dossiers[idx], ...updates };
    if (dossiers[idx].items) {
      dossiers[idx].totalAmount = dossiers[idx].items.reduce((sum, it) => sum + (Number(it.cost) || 0), 0);
    }
    saveStore('shms_billing_dossiers', dossiers);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'billing_dossiers', id, old, dossiers[idx]);
    return dossiers[idx];
  },

  async deleteDossier(id: string): Promise<void> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const old = dossiers.find(d => d.id === id);
    saveStore('shms_billing_dossiers', dossiers.filter(d => d.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'billing_dossiers', id, old, null);
  },

  async addBillingItem(dossierId: string, item: { itemType: 'consultation' | 'lab' | 'pharmacy' | 'ward'; referenceId: string; description: string; cost: number }): Promise<BillingDossier> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const idx = dossiers.findIndex(d => d.id === dossierId);
    if (idx === -1) throw new Error('Billing dossier not found');
    const newItem = {
      id: `bi-${Math.random().toString(36).substring(2, 9)}`,
      dossierId,
      itemType: item.itemType,
      referenceId: item.referenceId || 'manual',
      description: item.description,
      cost: Number(item.cost) || 0,
      createdAt: new Date().toISOString()
    };
    dossiers[idx].items = [...(dossiers[idx].items || []), newItem];
    dossiers[idx].totalAmount = dossiers[idx].items.reduce((sum, it) => sum + (Number(it.cost) || 0), 0);
    saveStore('shms_billing_dossiers', dossiers);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'billing_items', newItem.id, null, newItem);
    return dossiers[idx];
  },

  async updateBillingItem(dossierId: string, itemId: string, updates: Partial<{ itemType: 'consultation' | 'lab' | 'pharmacy' | 'ward'; description: string; cost: number }>): Promise<BillingDossier> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const idx = dossiers.findIndex(d => d.id === dossierId);
    if (idx === -1) throw new Error('Billing dossier not found');
    dossiers[idx].items = (dossiers[idx].items || []).map(it =>
      it.id === itemId ? { ...it, ...updates, cost: updates.cost !== undefined ? Number(updates.cost) : it.cost } : it
    );
    dossiers[idx].totalAmount = dossiers[idx].items.reduce((sum, it) => sum + (Number(it.cost) || 0), 0);
    saveStore('shms_billing_dossiers', dossiers);
    return dossiers[idx];
  },

  async deleteBillingItem(dossierId: string, itemId: string): Promise<BillingDossier> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const idx = dossiers.findIndex(d => d.id === dossierId);
    if (idx === -1) throw new Error('Billing dossier not found');
    dossiers[idx].items = (dossiers[idx].items || []).filter(it => it.id !== itemId);
    dossiers[idx].totalAmount = dossiers[idx].items.reduce((sum, it) => sum + (Number(it.cost) || 0), 0);
    saveStore('shms_billing_dossiers', dossiers);
    return dossiers[idx];
  },

  async approveDossier(id: string): Promise<void> {
    const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
    const idx = dossiers.findIndex(d => d.id === id);
    if (idx !== -1) {
      const old = { ...dossiers[idx] };
      dossiers[idx].status = 'approved';
      saveStore('shms_billing_dossiers', dossiers);

      // Generate invoice
      const invoices = getStore<Invoice[]>('shms_invoices', []);
      const newInvoice: Invoice = {
        id: `inv-${Math.random().toString(36).substring(2, 9)}`,
        dossierId: id,
        patientId: dossiers[idx].patientId,
        patientName: dossiers[idx].patientName,
        paymentLink: `/dashboard/patient?pay_invoice=true&id=${id}`,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'unpaid',
        createdAt: new Date().toISOString(),
        amount: dossiers[idx].totalAmount || 0
      };
      invoices.push(newInvoice);
      saveStore('shms_invoices', invoices);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'billing_dossiers', id, old, dossiers[idx]);
      writeAudit(currentUser?.id || 'system', 'INSERT', 'invoices', newInvoice.id, null, newInvoice);
    }
  },

  async getInvoices(patientId?: string): Promise<Invoice[]> {
    const invoices = getStore<Invoice[]>('shms_invoices', []);
    if (patientId) return invoices.filter(i => i.patientId === patientId);
    return invoices;
  },

  async createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt'>): Promise<Invoice> {
    const invoices = getStore<Invoice[]>('shms_invoices', []);
    const newInv: Invoice = {
      ...invoice,
      id: `inv-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    invoices.unshift(newInv);
    saveStore('shms_invoices', invoices);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'invoices', newInv.id, null, newInv);
    return newInv;
  },

  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice> {
    const invoices = getStore<Invoice[]>('shms_invoices', []);
    const idx = invoices.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Invoice not found');
    const old = { ...invoices[idx] };
    invoices[idx] = { ...invoices[idx], ...updates };
    saveStore('shms_invoices', invoices);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'invoices', id, old, invoices[idx]);
    return invoices[idx];
  },

  async deleteInvoice(id: string): Promise<void> {
    const invoices = getStore<Invoice[]>('shms_invoices', []);
    const old = invoices.find(i => i.id === id);
    saveStore('shms_invoices', invoices.filter(i => i.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'invoices', id, old, null);
  },

  async payInvoice(id: string, method: string): Promise<void> {
    const invoices = getStore<Invoice[]>('shms_invoices', []);
    const idx = invoices.findIndex(i => i.id === id);
    if (idx !== -1) {
      const oldInvoice = { ...invoices[idx] };
      invoices[idx].status = 'paid';
      saveStore('shms_invoices', invoices);

      // Update corresponding billing dossier
      const dossiers = getStore<BillingDossier[]>('shms_billing_dossiers', []);
      const dIdx = dossiers.findIndex(d => d.id === invoices[idx].dossierId);
      if (dIdx !== -1) {
        dossiers[dIdx].status = 'paid';
        saveStore('shms_billing_dossiers', dossiers);

        // UNLOCK the lab results linked to this billing dossier!
        const requests = getStore<DiagnosticRequest[]>('shms_diagnostic_requests', []);
        dossiers[dIdx].items.forEach(bi => {
          if (bi.itemType === 'lab') {
            const reqIdx = requests.findIndex(r => r.id === bi.referenceId);
            if (reqIdx !== -1) {
              requests[reqIdx].isLocked = false;
            }
          }
        });
        saveStore('shms_diagnostic_requests', requests);
      }

      // Record in logs
      const log = {
        id: `pl-${Math.random().toString(36).substring(2, 9)}`,
        invoiceId: id,
        amount: dossiers[dIdx]?.totalAmount || 0,
        paymentMethod: method,
        transactionRef: `REF-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        createdAt: new Date().toISOString()
      };
      const logs = getStore<any[]>('shms_payment_logs', []);
      logs.push(log);
      saveStore('shms_payment_logs', logs);

      writeAudit(invoices[idx].patientId, 'UPDATE', 'invoices', id, oldInvoice, invoices[idx]);
    }
  }
};

export const MockHRService = {
  async clockIn(staffId: string, gps: { lat: number; lng: number }): Promise<Timesheet> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);

    // Hospital geofence bounds check (Simulated hospital lat: 6.5244, lng: 3.3792)
    const distance = Math.sqrt(Math.pow(gps.lat - 6.5244, 2) + Math.pow(gps.lng - 3.3792, 2));
    const isInside = distance < 0.01; // Roughly within 1km

    const now = new Date();
    const scheduledHour = 8; // Shift starts at 8 AM
    const currentHour = now.getHours();

    let status: Timesheet['status'] = 'on_time';
    if (!isInside) {
      status = 'incomplete'; // Invalid GPS clock-in status or early alert
    } else if (currentHour > scheduledHour) {
      status = 'late';
    }

    const newTimesheet: Timesheet = {
      id: `ts-${Math.random().toString(36).substring(2, 9)}`,
      staffId,
      staffName: initialProfiles.find(p => p.id === staffId)?.fullName || 'Staff Member',
      clockIn: now.toISOString(),
      status,
      gpsCoords: gps,
      createdAt: now.toISOString()
    };

    timesheets.push(newTimesheet);
    saveStore('shms_timesheets', timesheets);
    writeAudit(staffId, 'INSERT', 'timesheets', newTimesheet.id, null, newTimesheet);
    return newTimesheet;
  },

  async clockOut(id: string): Promise<Timesheet> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const idx = timesheets.findIndex(t => t.id === id);
    if (idx !== -1) {
      const old = { ...timesheets[idx] };
      timesheets[idx].clockOut = new Date().toISOString();
      if (timesheets[idx].status === 'incomplete') {
        timesheets[idx].status = 'on_time'; // Resolve
      }
      saveStore('shms_timesheets', timesheets);
      writeAudit(timesheets[idx].staffId, 'UPDATE', 'timesheets', id, old, timesheets[idx]);
      return timesheets[idx];
    }
    throw new Error('Timesheet entry not found');
  },

  async getTimesheets(): Promise<Timesheet[]> {
    return getStore<Timesheet[]>('shms_timesheets', []);
  },

  async createTimesheet(entry: Omit<Timesheet, 'id' | 'createdAt'>): Promise<Timesheet> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const profile = profiles.find(p => p.id === entry.staffId);
    const newEntry: Timesheet = {
      ...entry,
      staffName: entry.staffName || profile?.fullName || 'Staff Member',
      id: `ts-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    timesheets.push(newEntry);
    saveStore('shms_timesheets', timesheets);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || entry.staffId, 'INSERT', 'timesheets', newEntry.id, null, newEntry);
    return newEntry;
  },

  async updateTimesheet(id: string, updates: Partial<Timesheet>): Promise<Timesheet> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const idx = timesheets.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Timesheet entry not found');
    const old = { ...timesheets[idx] };
    timesheets[idx] = { ...timesheets[idx], ...updates };
    saveStore('shms_timesheets', timesheets);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'timesheets', id, old, timesheets[idx]);
    return timesheets[idx];
  },

  async deleteTimesheet(id: string): Promise<void> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const old = timesheets.find(t => t.id === id);
    saveStore('shms_timesheets', timesheets.filter(t => t.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'timesheets', id, old, null);
  },

  async requestCorrection(id: string, clockOutTime: string, comment: string): Promise<void> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const idx = timesheets.findIndex(t => t.id === id);
    if (idx !== -1) {
      const old = { ...timesheets[idx] };
      timesheets[idx].comments = `CORRECTION REQUESTED: Change clock-out to ${clockOutTime}. Reason: ${comment}`;
      timesheets[idx].status = 'incomplete'; // Flag for Admin exception list
      saveStore('shms_timesheets', timesheets);
      writeAudit(timesheets[idx].staffId, 'UPDATE', 'timesheets', id, old, timesheets[idx]);
    }
  },

  async approveCorrection(id: string, clockOutTime: string, adminComment: string): Promise<void> {
    const timesheets = getStore<Timesheet[]>('shms_timesheets', []);
    const idx = timesheets.findIndex(t => t.id === id);
    if (idx !== -1) {
      const old = { ...timesheets[idx] };
      timesheets[idx].clockOut = clockOutTime;
      timesheets[idx].status = 'on_time'; // Fixed
      timesheets[idx].comments = `Admin Approved Correction. Comment: ${adminComment}`;
      saveStore('shms_timesheets', timesheets);

      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'admin', 'UPDATE', 'timesheets', id, old, timesheets[idx]);
    }
  },

  async applyLeave(req: Omit<LeaveRequest, 'id' | 'createdAt' | 'status'>): Promise<LeaveRequest> {
    const leaves = getStore<LeaveRequest[]>('shms_leaves', []);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const newLeave: LeaveRequest = {
      ...req,
      id: `lv-${Math.random().toString(36).substring(2, 9)}`,
      status: 'pending',
      staffName: req.staffName || profiles.find(p => p.id === req.staffId)?.fullName || 'Staff Member',
      createdAt: new Date().toISOString()
    };
    leaves.push(newLeave);
    saveStore('shms_leaves', leaves);
    writeAudit(req.staffId, 'INSERT', 'leave_requests', newLeave.id, null, newLeave);
    return newLeave;
  },

  async getLeaveRequests(): Promise<LeaveRequest[]> {
    return getStore<LeaveRequest[]>('shms_leaves', []);
  },

  async updateLeaveRequest(id: string, updates: Partial<LeaveRequest>): Promise<LeaveRequest> {
    const leaves = getStore<LeaveRequest[]>('shms_leaves', []);
    const idx = leaves.findIndex(l => l.id === id);
    if (idx === -1) throw new Error('Leave request not found');
    const old = { ...leaves[idx] };
    leaves[idx] = { ...leaves[idx], ...updates };
    saveStore('shms_leaves', leaves);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'leave_requests', id, old, leaves[idx]);
    return leaves[idx];
  },

  async deleteLeaveRequest(id: string): Promise<void> {
    const leaves = getStore<LeaveRequest[]>('shms_leaves', []);
    const old = leaves.find(l => l.id === id);
    saveStore('shms_leaves', leaves.filter(l => l.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'leave_requests', id, old, null);
  },

  async approveLeave(id: string, adminId: string): Promise<void> {
    const leaves = getStore<LeaveRequest[]>('shms_leaves', []);
    const idx = leaves.findIndex(l => l.id === id);
    if (idx !== -1) {
      const old = { ...leaves[idx] };
      leaves[idx].status = 'approved';
      leaves[idx].approvedBy = adminId;
      saveStore('shms_leaves', leaves);
      writeAudit(adminId, 'UPDATE', 'leave_requests', id, old, leaves[idx]);
    }
  },

  async rejectLeave(id: string, adminId: string): Promise<void> {
    const leaves = getStore<LeaveRequest[]>('shms_leaves', []);
    const idx = leaves.findIndex(l => l.id === id);
    if (idx !== -1) {
      const old = { ...leaves[idx] };
      leaves[idx].status = 'rejected';
      leaves[idx].approvedBy = adminId;
      saveStore('shms_leaves', leaves);
      writeAudit(adminId, 'UPDATE', 'leave_requests', id, old, leaves[idx]);
    }
  },

  // ============================================================
  // WORK SCHEDULE & DUTY MANAGEMENT
  // ============================================================

  async getWorkShifts(filters?: { staffId?: string; date?: string; department?: string }): Promise<WorkShift[]> {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = new Date(today.getTime() + 86400000).toISOString().split('T')[0];
    const dayAfterStr = new Date(today.getTime() + 2 * 86400000).toISOString().split('T')[0];

    const defaultShifts: WorkShift[] = [
      {
        id: 'shift-1',
        title: 'Morning Shift',
        department: 'Emergency',
        shiftDate: todayStr,
        shiftStart: '06:00',
        shiftEnd: '14:00',
        isOnCall: false,
        notes: 'Cover emergency ward and triage station',
        createdBy: 'admin-1',
        createdByName: 'Dr. Adrian Sterling',
        createdAt: new Date(today.getTime() - 2 * 86400000).toISOString()
      },
      {
        id: 'shift-2',
        title: 'Afternoon Shift',
        department: 'Cardiology',
        shiftDate: todayStr,
        shiftStart: '14:00',
        shiftEnd: '22:00',
        isOnCall: true,
        notes: 'Monitor cardiac ward patients and respond to telemetry alerts',
        createdBy: 'admin-1',
        createdByName: 'Dr. Adrian Sterling',
        createdAt: new Date(today.getTime() - 2 * 86400000).toISOString()
      },
      {
        id: 'shift-3',
        title: 'Night Shift',
        department: 'General',
        shiftDate: todayStr,
        shiftStart: '22:00',
        shiftEnd: '06:00',
        isOnCall: true,
        notes: 'Overnight ward coverage — all in-patient monitoring',
        createdBy: 'admin-1',
        createdByName: 'Dr. Adrian Sterling',
        createdAt: new Date(today.getTime() - 2 * 86400000).toISOString()
      },
      {
        id: 'shift-4',
        title: 'Morning Shift',
        department: 'Cardiology',
        shiftDate: tomorrowStr,
        shiftStart: '06:00',
        shiftEnd: '14:00',
        isOnCall: false,
        notes: 'Cardiology ward rounds and medication administration',
        createdBy: 'hr-1',
        createdByName: 'Harriet Ross',
        createdAt: new Date().toISOString()
      },
      {
        id: 'shift-5',
        title: 'Day Shift',
        department: 'Diagnostics',
        shiftDate: dayAfterStr,
        shiftStart: '08:00',
        shiftEnd: '16:00',
        isOnCall: false,
        notes: 'Lab processing and radiology queue',
        createdBy: 'hr-1',
        createdByName: 'Harriet Ross',
        createdAt: new Date().toISOString()
      }
    ];
    const shifts = getStore<WorkShift[]>('shms_work_shifts', defaultShifts);

    let result = shifts;
    if (filters?.date) result = result.filter(s => s.shiftDate === filters.date);
    if (filters?.department) result = result.filter(s => s.department === filters.department);
    if (filters?.staffId) {
      // Get shifts assigned to the staffId
      const assignments = getStore<ShiftAssignment[]>('shms_shift_assignments', []);
      const assignedShiftIds = assignments.filter(a => a.staffId === filters.staffId).map(a => a.shiftId);
      result = result.filter(s => assignedShiftIds.includes(s.id));
    }
    return result.sort((a, b) => a.shiftDate.localeCompare(b.shiftDate) || a.shiftStart.localeCompare(b.shiftStart));
  },

  async createWorkShift(shift: Omit<WorkShift, 'id' | 'createdAt'>): Promise<WorkShift> {
    const shifts = getStore<WorkShift[]>('shms_work_shifts', []);
    const newShift: WorkShift = {
      ...shift,
      id: `shift-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    shifts.push(newShift);
    saveStore('shms_work_shifts', shifts);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'work_shifts', newShift.id, null, newShift);
    return newShift;
  },

  async updateWorkShift(id: string, updates: Partial<WorkShift>): Promise<WorkShift> {
    const shifts = getStore<WorkShift[]>('shms_work_shifts', []);
    const idx = shifts.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Shift not found');
    const old = { ...shifts[idx] };
    shifts[idx] = { ...shifts[idx], ...updates };
    saveStore('shms_work_shifts', shifts);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'work_shifts', id, old, shifts[idx]);
    return shifts[idx];
  },

  async deleteWorkShift(id: string): Promise<void> {
    const shifts = getStore<WorkShift[]>('shms_work_shifts', []);
    const old = shifts.find(s => s.id === id);
    saveStore('shms_work_shifts', shifts.filter(s => s.id !== id));
    // Remove associated assignments
    const assignments = getStore<ShiftAssignment[]>('shms_shift_assignments', []);
    saveStore('shms_shift_assignments', assignments.filter(a => a.shiftId !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'work_shifts', id, old, null);
  },

  async getShiftAssignments(shiftId?: string, staffId?: string): Promise<ShiftAssignment[]> {
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);

    // Default seed assignments for demo
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const defaultAssignments: ShiftAssignment[] = [
      {
        id: 'asgn-1', shiftId: 'shift-1', shiftTitle: 'Morning Shift', shiftDate: today,
        shiftStart: '06:00', shiftEnd: '14:00', department: 'Emergency',
        staffId: 'doc-1', staffName: 'Dr. Beatrice Vance', staffRole: 'Doctor',
        assignedBy: 'admin-1', assignedByName: 'Dr. Adrian Sterling',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'asgn-2', shiftId: 'shift-1', shiftTitle: 'Morning Shift', shiftDate: today,
        shiftStart: '06:00', shiftEnd: '14:00', department: 'Emergency',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        assignedBy: 'admin-1', assignedByName: 'Dr. Adrian Sterling',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'asgn-3', shiftId: 'shift-2', shiftTitle: 'Afternoon Shift', shiftDate: today,
        shiftStart: '14:00', shiftEnd: '22:00', department: 'Cardiology',
        staffId: 'doc-1', staffName: 'Dr. Beatrice Vance', staffRole: 'Doctor',
        assignedBy: 'hr-1', assignedByName: 'Harriet Ross',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'asgn-4', shiftId: 'shift-4', shiftTitle: 'Morning Shift', shiftDate: tomorrow,
        shiftStart: '06:00', shiftEnd: '14:00', department: 'Cardiology',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        assignedBy: 'hr-1', assignedByName: 'Harriet Ross',
        createdAt: new Date().toISOString()
      }
    ];
    let result = getStore<ShiftAssignment[]>('shms_shift_assignments', defaultAssignments);
    if (shiftId) result = result.filter(a => a.shiftId === shiftId);
    if (staffId) result = result.filter(a => a.staffId === staffId);
    // Enrich with current profile names
    return result.map(a => {
      const profile = profiles.find(p => p.id === a.staffId);
      return { ...a, staffName: profile?.fullName || a.staffName, staffRole: profile?.role || a.staffRole };
    });
  },

  async assignStaffToShift(assignment: Omit<ShiftAssignment, 'id' | 'createdAt'>): Promise<ShiftAssignment> {
    const assignments = getStore<ShiftAssignment[]>('shms_shift_assignments', []);
    // Check if already assigned
    const alreadyAssigned = assignments.find(a => a.shiftId === assignment.shiftId && a.staffId === assignment.staffId);
    if (alreadyAssigned) throw new Error('This staff member is already assigned to this shift.');
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const profile = profiles.find(p => p.id === assignment.staffId);
    const newAssignment: ShiftAssignment = {
      ...assignment,
      staffName: profile?.fullName || assignment.staffName,
      staffRole: profile?.role || assignment.staffRole,
      id: `asgn-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    assignments.push(newAssignment);
    saveStore('shms_shift_assignments', assignments);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'shift_assignments', newAssignment.id, null, newAssignment);
    // Notify the assigned staff member
    await MockAuthService.createInAppNotification(
      assignment.staffId,
      '📅 New Shift Assigned',
      `You have been assigned to the ${assignment.shiftTitle || 'shift'} on ${assignment.shiftDate} (${assignment.shiftStart} – ${assignment.shiftEnd}).`
    );
    return newAssignment;
  },

  async removeStaffFromShift(assignmentId: string): Promise<void> {
    const assignments = getStore<ShiftAssignment[]>('shms_shift_assignments', []);
    const old = assignments.find(a => a.id === assignmentId);
    saveStore('shms_shift_assignments', assignments.filter(a => a.id !== assignmentId));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'shift_assignments', assignmentId, old, null);
  },

  async getPatientDutyAssignments(filters?: { patientId?: string; staffId?: string; date?: string }): Promise<PatientDutyAssignment[]> {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const defaultDutyAssignments: PatientDutyAssignment[] = [
      {
        id: 'pda-1',
        patientId: 'patient-1', patientName: 'Emma Watson',
        ward: 'Ward A', bedNumber: 'Bed 12',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        assignedDate: today, dutyTimeStart: '06:00', dutyTimeEnd: '14:00',
        dutyType: 'medication',
        notes: 'Administer morning meds: Paracetamol 500mg + Benylin Syrup 10ml',
        assignedBy: 'admin-1', assignedByName: 'Dr. Adrian Sterling',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'pda-2',
        patientId: 'patient-1', patientName: 'Emma Watson',
        ward: 'Ward A', bedNumber: 'Bed 12',
        staffId: 'doc-1', staffName: 'Dr. Beatrice Vance', staffRole: 'Doctor',
        assignedDate: today, dutyTimeStart: '09:00', dutyTimeEnd: '10:00',
        dutyType: 'treatment',
        notes: 'Morning ward round — review lipid profile results',
        assignedBy: 'admin-1', assignedByName: 'Dr. Adrian Sterling',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'pda-3',
        patientId: 'patient-1', patientName: 'Emma Watson',
        ward: 'Ward A', bedNumber: 'Bed 12',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        assignedDate: tomorrow, dutyTimeStart: '06:00', dutyTimeEnd: '14:00',
        dutyType: 'observation',
        notes: 'Vitals monitoring every 2 hours — blood pressure focus',
        assignedBy: 'hr-1', assignedByName: 'Harriet Ross',
        createdAt: new Date().toISOString()
      }
    ];
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    let result = getStore<PatientDutyAssignment[]>('shms_patient_duty_assignments', defaultDutyAssignments);
    if (filters?.patientId) result = result.filter(d => d.patientId === filters.patientId);
    if (filters?.staffId) result = result.filter(d => d.staffId === filters.staffId);
    if (filters?.date) result = result.filter(d => d.assignedDate === filters.date);
    return result.map(d => {
      const profile = profiles.find(p => p.id === d.staffId);
      return { ...d, staffName: profile?.fullName || d.staffName, staffRole: profile?.role || d.staffRole };
    }).sort((a, b) => a.assignedDate.localeCompare(b.assignedDate) || a.dutyTimeStart.localeCompare(b.dutyTimeStart));
  },

  async createPatientDutyAssignment(assignment: Omit<PatientDutyAssignment, 'id' | 'createdAt'>): Promise<PatientDutyAssignment> {
    const assignments = getStore<PatientDutyAssignment[]>('shms_patient_duty_assignments', []);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const profile = profiles.find(p => p.id === assignment.staffId);
    const newAssignment: PatientDutyAssignment = {
      ...assignment,
      staffName: profile?.fullName || assignment.staffName,
      staffRole: profile?.role || assignment.staffRole,
      id: `pda-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    assignments.push(newAssignment);
    saveStore('shms_patient_duty_assignments', assignments);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'patient_duty_assignments', newAssignment.id, null, newAssignment);
    // Notify the assigned staff
    await MockAuthService.createInAppNotification(
      assignment.staffId,
      '🏥 Patient Duty Assigned',
      `You are assigned to attend to ${assignment.patientName || 'a patient'} in ${assignment.ward}, ${assignment.bedNumber} on ${assignment.assignedDate} (${assignment.dutyTimeStart}–${assignment.dutyTimeEnd}) — ${assignment.dutyType}.`
    );
    return newAssignment;
  },

  async updatePatientDutyAssignment(id: string, updates: Partial<PatientDutyAssignment>): Promise<PatientDutyAssignment> {
    const assignments = getStore<PatientDutyAssignment[]>('shms_patient_duty_assignments', []);
    const idx = assignments.findIndex(a => a.id === id);
    if (idx === -1) throw new Error('Patient duty assignment not found');
    const old = { ...assignments[idx] };
    assignments[idx] = { ...assignments[idx], ...updates };
    saveStore('shms_patient_duty_assignments', assignments);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'patient_duty_assignments', id, old, assignments[idx]);
    return assignments[idx];
  },

  async deletePatientDutyAssignment(id: string): Promise<void> {
    const assignments = getStore<PatientDutyAssignment[]>('shms_patient_duty_assignments', []);
    const old = assignments.find(a => a.id === id);
    saveStore('shms_patient_duty_assignments', assignments.filter(a => a.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'patient_duty_assignments', id, old, null);
  },

  async getMedicationTimeSlots(patientId?: string, staffId?: string): Promise<MedicationTimeSlot[]> {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const defaultSlots: MedicationTimeSlot[] = [
      {
        id: 'med-1', patientId: 'patient-1', patientName: 'Emma Watson',
        medicationName: 'Paracetamol 500mg', dosage: '1 tablet',
        scheduledDate: today, scheduledTime: '06:00',
        dutyAssignmentId: 'pda-1', staffId: 'nurse-1',
        staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        notes: 'Take with 200ml water', isAdministered: false,
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'med-2', patientId: 'patient-1', patientName: 'Emma Watson',
        medicationName: 'Benylin Syrup', dosage: '10ml',
        scheduledDate: today, scheduledTime: '08:00',
        dutyAssignmentId: 'pda-1', staffId: 'nurse-1',
        staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        notes: 'Administer after breakfast', isAdministered: false,
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'med-3', patientId: 'patient-1', patientName: 'Emma Watson',
        medicationName: 'Paracetamol 500mg', dosage: '1 tablet',
        scheduledDate: today, scheduledTime: '18:00',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        notes: 'Evening dose — monitor for fever', isAdministered: false,
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'med-4', patientId: 'patient-1', patientName: 'Emma Watson',
        medicationName: 'Amlodipine 5mg', dosage: '1 tablet',
        scheduledDate: tomorrow, scheduledTime: '07:00',
        staffId: 'nurse-1', staffName: 'Nurse Charles Dinsmore', staffRole: 'Nurse',
        notes: 'Morning antihypertensive — check BP before administering', isAdministered: false,
        createdAt: new Date().toISOString()
      }
    ];
    let result = getStore<MedicationTimeSlot[]>('shms_medication_slots', defaultSlots);
    if (patientId) result = result.filter(s => s.patientId === patientId);
    if (staffId) result = result.filter(s => s.staffId === staffId);
    return result.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.scheduledTime.localeCompare(b.scheduledTime));
  },

  async createMedicationTimeSlot(slot: Omit<MedicationTimeSlot, 'id' | 'createdAt'>): Promise<MedicationTimeSlot> {
    const slots = getStore<MedicationTimeSlot[]>('shms_medication_slots', []);
    const newSlot: MedicationTimeSlot = {
      ...slot,
      id: `med-${Math.random().toString(36).substring(2, 9)}`,
      createdAt: new Date().toISOString()
    };
    slots.push(newSlot);
    saveStore('shms_medication_slots', slots);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'medication_time_slots', newSlot.id, null, newSlot);
    return newSlot;
  },

  async updateMedicationTimeSlot(id: string, updates: Partial<MedicationTimeSlot>): Promise<MedicationTimeSlot> {
    const slots = getStore<MedicationTimeSlot[]>('shms_medication_slots', []);
    const idx = slots.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Medication time slot not found');
    const old = { ...slots[idx] };
    slots[idx] = { ...slots[idx], ...updates };
    saveStore('shms_medication_slots', slots);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'medication_time_slots', id, old, slots[idx]);
    return slots[idx];
  },

  async deleteMedicationTimeSlot(id: string): Promise<void> {
    const slots = getStore<MedicationTimeSlot[]>('shms_medication_slots', []);
    const old = slots.find(s => s.id === id);
    saveStore('shms_medication_slots', slots.filter(s => s.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'medication_time_slots', id, old, null);
  },

  async markMedicationAdministered(id: string): Promise<void> {
    const slots = getStore<MedicationTimeSlot[]>('shms_medication_slots', []);
    const idx = slots.findIndex(s => s.id === id);
    if (idx !== -1) {
      const old = { ...slots[idx] };
      slots[idx].isAdministered = true;
      slots[idx].administeredAt = new Date().toISOString();
      saveStore('shms_medication_slots', slots);
      const currentUser = await MockAuthService.getCurrentUser();
      writeAudit(currentUser?.id || 'system', 'UPDATE', 'medication_time_slots', id, old, slots[idx]);
    }
  },

  async triggerEmergencyAlarm(patientId: string, patientName: string, ward: string, bedNumber: string): Promise<EmergencyAlarm> {
    const alarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    const newAlarm: EmergencyAlarm = {
      id: `alarm-${Math.random().toString(36).substring(2, 9)}`,
      patientId,
      patientName,
      ward,
      bedNumber,
      triggeredAt: new Date().toISOString(),
      status: 'active',
      notifiedStaff: []
    };
    alarms.push(newAlarm);
    saveStore('shms_emergency_alarms', alarms);
    writeAudit(patientId, 'INSERT', 'emergency_alarms', newAlarm.id, null, newAlarm);

    // Find all staff currently on duty (shift covering current time)
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
    const todayStr = now.toISOString().split('T')[0];

    const assignments = getStore<ShiftAssignment[]>('shms_shift_assignments', []);
    const onDutyStaffIds = new Set<string>();
    assignments.forEach(a => {
      if (a.shiftDate !== todayStr) return;
      // Compare times
      const startParts = (a.shiftStart || '00:00').split(':').map(Number);
      const endParts = (a.shiftEnd || '23:59').split(':').map(Number);
      const currentTotalMins = currentHour * 60 + currentMin;
      const startTotalMins = startParts[0] * 60 + startParts[1];
      let endTotalMins = endParts[0] * 60 + endParts[1];
      // Handle overnight shifts
      if (endTotalMins < startTotalMins) endTotalMins += 24 * 60;
      if (currentTotalMins >= startTotalMins && currentTotalMins <= endTotalMins) {
        onDutyStaffIds.add(a.staffId);
      }
    });

    // Also add staff with patient duty assignments for this patient right now
    const dutyAssignments = getStore<PatientDutyAssignment[]>('shms_patient_duty_assignments', []);
    dutyAssignments.forEach(d => {
      if (d.patientId !== patientId || d.assignedDate !== todayStr) return;
      const startParts = d.dutyTimeStart.split(':').map(Number);
      const endParts = d.dutyTimeEnd.split(':').map(Number);
      const currentTotalMins = currentHour * 60 + currentMin;
      const startTotalMins = startParts[0] * 60 + startParts[1];
      const endTotalMins = endParts[0] * 60 + endParts[1];
      if (currentTotalMins >= startTotalMins && currentTotalMins <= endTotalMins) {
        onDutyStaffIds.add(d.staffId);
      }
    });

    // If no one found on shift, notify ALL doctors and nurses as fallback
    let staffToNotify = Array.from(onDutyStaffIds);
    if (staffToNotify.length === 0) {
      const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
      staffToNotify = profiles.filter(p => p.role === 'Doctor' || p.role === 'Nurse').map(p => p.id);
    }

    newAlarm.notifiedStaff = staffToNotify;
    // Update alarm with notified staff
    const updatedAlarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    const alarmIdx = updatedAlarms.findIndex(a => a.id === newAlarm.id);
    if (alarmIdx !== -1) {
      updatedAlarms[alarmIdx].notifiedStaff = staffToNotify;
      saveStore('shms_emergency_alarms', updatedAlarms);
    }

    for (const staffId of staffToNotify) {
      await MockAuthService.createInAppNotification(
        staffId,
        `🚨 EMERGENCY ALERT — ${ward}`,
        `Patient ${patientName} in ${ward}, ${bedNumber} has triggered an emergency alarm! Respond immediately.`
      );
    }

    return newAlarm;
  },

  async acknowledgeEmergencyAlarm(alarmId: string, staffId: string, _staffName: string): Promise<void> {
    const alarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    const idx = alarms.findIndex(a => a.id === alarmId);
    if (idx !== -1) {
      const old = { ...alarms[idx] };
      alarms[idx].status = 'acknowledged';
      saveStore('shms_emergency_alarms', alarms);
      writeAudit(staffId, 'UPDATE', 'emergency_alarms', alarmId, old, alarms[idx]);
    }
  },

  async resolveEmergencyAlarm(alarmId: string, resolvedBy: string, resolvedByName: string): Promise<void> {
    const alarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    const idx = alarms.findIndex(a => a.id === alarmId);
    if (idx !== -1) {
      const old = { ...alarms[idx] };
      alarms[idx].status = 'resolved';
      alarms[idx].resolvedAt = new Date().toISOString();
      alarms[idx].resolvedBy = resolvedBy;
      alarms[idx].resolvedByName = resolvedByName;
      saveStore('shms_emergency_alarms', alarms);
      writeAudit(resolvedBy, 'UPDATE', 'emergency_alarms', alarmId, old, alarms[idx]);
    }
  },

  async deleteEmergencyAlarm(alarmId: string): Promise<void> {
    const alarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    const old = alarms.find(a => a.id === alarmId);
    saveStore('shms_emergency_alarms', alarms.filter(a => a.id !== alarmId));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'emergency_alarms', alarmId, old, null);
  },

  async getActiveEmergencyAlarms(): Promise<EmergencyAlarm[]> {
    const alarms = getStore<EmergencyAlarm[]>('shms_emergency_alarms', []);
    return alarms.filter(a => a.status === 'active' || a.status === 'acknowledged')
      .sort((a, b) => new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime());
  }
};

export const MockSupportService = {
  async getTickets(): Promise<SupportTicket[]> {
    return getStore<SupportTicket[]>('shms_support_tickets', []);
  },

  async getMessages(ticketId: string): Promise<SupportMessage[]> {
    const msgs = getStore<SupportMessage[]>('shms_support_messages', []);
    return msgs.filter(m => m.ticketId === ticketId);
  },

  async createTicket(patientId: string, category: 'medical' | 'billing' | 'technical'): Promise<SupportTicket> {
    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const patientName = profiles.find(p => p.id === patientId)?.fullName || 'Patient';
    const newTicket: SupportTicket = {
      id: `tk-${Math.random().toString(36).substring(2, 9)}`,
      patientId,
      patientName,
      category,
      status: 'open',
      updatedAt: new Date().toISOString()
    };
    tickets.push(newTicket);
    saveStore('shms_support_tickets', tickets);
    writeAudit(patientId, 'INSERT', 'support_tickets', newTicket.id, null, newTicket);
    return newTicket;
  },

  async updateTicket(id: string, updates: Partial<SupportTicket>): Promise<SupportTicket> {
    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const idx = tickets.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Support ticket not found');
    const old = { ...tickets[idx] };
    tickets[idx] = { ...tickets[idx], ...updates, updatedAt: new Date().toISOString() };
    saveStore('shms_support_tickets', tickets);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'support_tickets', id, old, tickets[idx]);
    return tickets[idx];
  },

  async deleteTicket(id: string): Promise<void> {
    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const old = tickets.find(t => t.id === id);
    saveStore('shms_support_tickets', tickets.filter(t => t.id !== id));
    const msgs = getStore<SupportMessage[]>('shms_support_messages', []);
    saveStore('shms_support_messages', msgs.filter(m => m.ticketId !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'support_tickets', id, old, null);
  },

  async sendMessage(ticketId: string, senderId: string, message: string): Promise<SupportMessage> {
    const msgs = getStore<SupportMessage[]>('shms_support_messages', []);
    const profiles = getStore<UserProfile[]>('shms_profiles', initialProfiles);
    const senderName = profiles.find(p => p.id === senderId)?.fullName || 'User';
    const newMsg: SupportMessage = {
      id: `msg-${Math.random().toString(36).substring(2, 9)}`,
      ticketId,
      senderId,
      senderName,
      message,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    msgs.push(newMsg);
    saveStore('shms_support_messages', msgs);

    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const idx = tickets.findIndex(t => t.id === ticketId);
    if (idx !== -1) {
      tickets[idx].updatedAt = new Date().toISOString();
      saveStore('shms_support_tickets', tickets);
    }

    return newMsg;
  },

  async updateMessage(id: string, message: string): Promise<SupportMessage> {
    const msgs = getStore<SupportMessage[]>('shms_support_messages', []);
    const idx = msgs.findIndex(m => m.id === id);
    if (idx === -1) throw new Error('Message not found');
    const old = { ...msgs[idx] };
    msgs[idx] = { ...msgs[idx], message };
    saveStore('shms_support_messages', msgs);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'support_messages', id, old, msgs[idx]);
    return msgs[idx];
  },

  async deleteMessage(id: string): Promise<void> {
    const msgs = getStore<SupportMessage[]>('shms_support_messages', []);
    const old = msgs.find(m => m.id === id);
    saveStore('shms_support_messages', msgs.filter(m => m.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'support_messages', id, old, null);
  },

  async escalateTicket(id: string): Promise<void> {
    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const idx = tickets.findIndex(t => t.id === id);
    if (idx !== -1) {
      const old = { ...tickets[idx] };
      tickets[idx].status = 'escalated';
      tickets[idx].updatedAt = new Date().toISOString();
      saveStore('shms_support_tickets', tickets);
      writeAudit('system', 'UPDATE', 'support_tickets', id, old, tickets[idx]);
    }
  },

  async closeTicket(id: string): Promise<void> {
    const tickets = getStore<SupportTicket[]>('shms_support_tickets', []);
    const idx = tickets.findIndex(t => t.id === id);
    if (idx !== -1) {
      const old = { ...tickets[idx] };
      tickets[idx].status = 'closed';
      tickets[idx].updatedAt = new Date().toISOString();
      saveStore('shms_support_tickets', tickets);
      writeAudit('system', 'UPDATE', 'support_tickets', id, old, tickets[idx]);
    }
  }
};

export const MockAmbulanceService = {
  async getAmbulances(): Promise<Ambulance[]> {
    return getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
  },

  async createAmbulance(ambulance: Omit<Ambulance, 'id' | 'lastUpdated'>): Promise<Ambulance> {
    const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
    const newAmbulance: Ambulance = {
      ...ambulance,
      id: `amb-${Math.random().toString(36).substring(2, 9)}`,
      lastUpdated: new Date().toISOString()
    };
    ambulances.push(newAmbulance);
    saveStore('shms_ambulances', ambulances);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'INSERT', 'ambulances', newAmbulance.id, null, newAmbulance);
    return newAmbulance;
  },

  async updateAmbulance(id: string, updates: Partial<Ambulance>): Promise<Ambulance> {
    const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
    const idx = ambulances.findIndex(a => a.id === id);
    if (idx === -1) throw new Error('Ambulance unit not found');
    const old = { ...ambulances[idx] };
    ambulances[idx] = { ...ambulances[idx], ...updates, lastUpdated: new Date().toISOString() };
    saveStore('shms_ambulances', ambulances);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'ambulances', id, old, ambulances[idx]);
    return ambulances[idx];
  },

  async deleteAmbulance(id: string): Promise<void> {
    const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
    const old = ambulances.find(a => a.id === id);
    saveStore('shms_ambulances', ambulances.filter(a => a.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'ambulances', id, old, null);
  },

  async getDispatches(): Promise<EmergencyDispatch[]> {
    return getStore<EmergencyDispatch[]>('shms_dispatches', []);
  },

  async dispatchAmbulance(ambulanceId: string, caller: string, address: string, notes: string): Promise<EmergencyDispatch> {
    const dispatches = getStore<EmergencyDispatch[]>('shms_dispatches', []);
    const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);

    const ambIdx = ambulances.findIndex(a => a.id === ambulanceId);
    if (ambIdx !== -1) {
      ambulances[ambIdx].status = 'dispatched';
      saveStore('shms_ambulances', ambulances);
    }

    const newDispatch: EmergencyDispatch = {
      id: `disp-${Math.random().toString(36).substring(2, 9)}`,
      ambulanceId,
      plateNumber: ambulances[ambIdx]?.plateNumber || 'MED-001-TX',
      callerName: caller,
      pickupAddress: address,
      triageNotes: notes,
      status: 'en-route',
      createdAt: new Date().toISOString()
    };

    dispatches.push(newDispatch);
    saveStore('shms_dispatches', dispatches);

    writeAudit('system', 'INSERT', 'emergency_dispatches', newDispatch.id, null, newDispatch);
    return newDispatch;
  },

  async updateDispatch(id: string, updates: Partial<EmergencyDispatch>): Promise<EmergencyDispatch> {
    const dispatches = getStore<EmergencyDispatch[]>('shms_dispatches', []);
    const idx = dispatches.findIndex(d => d.id === id);
    if (idx === -1) throw new Error('Dispatch record not found');
    const old = { ...dispatches[idx] };
    dispatches[idx] = { ...dispatches[idx], ...updates };
    saveStore('shms_dispatches', dispatches);
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'UPDATE', 'emergency_dispatches', id, old, dispatches[idx]);
    return dispatches[idx];
  },

  async deleteDispatch(id: string): Promise<void> {
    const dispatches = getStore<EmergencyDispatch[]>('shms_dispatches', []);
    const old = dispatches.find(d => d.id === id);
    if (old && old.status !== 'completed') {
      const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
      const ambIdx = ambulances.findIndex(a => a.id === old.ambulanceId);
      if (ambIdx !== -1 && ambulances[ambIdx].status === 'dispatched') {
        ambulances[ambIdx].status = 'available';
        saveStore('shms_ambulances', ambulances);
      }
    }
    saveStore('shms_dispatches', dispatches.filter(d => d.id !== id));
    const currentUser = await MockAuthService.getCurrentUser();
    writeAudit(currentUser?.id || 'system', 'DELETE', 'emergency_dispatches', id, old, null);
  },

  async updateDispatchStatus(id: string, status: EmergencyDispatch['status'], paramedicNotes?: any): Promise<void> {
    const dispatches = getStore<EmergencyDispatch[]>('shms_dispatches', []);
    const idx = dispatches.findIndex(d => d.id === id);
    if (idx !== -1) {
      const old = { ...dispatches[idx] };
      dispatches[idx].status = status;
      if (paramedicNotes) {
        dispatches[idx].paramedicNotes = paramedicNotes;
      }
      saveStore('shms_dispatches', dispatches);

      // If completed, make ambulance available again
      if (status === 'completed') {
        const ambulances = getStore<Ambulance[]>('shms_ambulances', initialAmbulances);
        const ambIdx = ambulances.findIndex(a => a.id === dispatches[idx].ambulanceId);
        if (ambIdx !== -1) {
          ambulances[ambIdx].status = 'available';
          saveStore('shms_ambulances', ambulances);
        }
      }

      writeAudit('system', 'UPDATE', 'emergency_dispatches', id, old, dispatches[idx]);
    }
  }
};

export const MockReportingService = {
  async getAuditLogs(): Promise<AuditLog[]> {
    return getStore<AuditLog[]>('shms_audit_logs', []);
  },

  async getIncomeStatement(): Promise<{ date: string; amount: number }[] | any> {
    // Return sample visual income analytics
    const logs = getStore<any[]>('shms_payment_logs', []);
    const result: Record<string, number> = {};

    // Default days
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const str = d.toISOString().split('T')[0];
      result[str] = 0;
    }

    logs.forEach(l => {
      const dateStr = l.createdAt.split('T')[0];
      if (result[dateStr] !== undefined) {
        result[dateStr] += l.amount;
      }
    });

    return Object.keys(result).map(key => ({
      date: key,
      amount: result[key] || 150.00 // Default default seed value to render nicely in UI
    }));
  },

  async getOperationalMetrics(): Promise<{ bedOccupancy: number; waitTime: number; peakHours: string }> {
    return {
      bedOccupancy: 78,
      waitTime: 14,
      peakHours: '09:00 - 11:00'
    };
  }
};
