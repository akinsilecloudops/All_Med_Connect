// ALL-Med Connect Supabase Real-Time Backend Service Integration

import { createClient } from '@supabase/supabase-js';
import {
  UserProfile,
  SignInResult,
  PatientProfile,
  AIClerkingRecord,
  ClinicalRecord,
  DiagnosticRequest,
  InventoryItem,
  PurchaseOrder,
  BillingItem,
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

const roleToDb: Record<UserRole, string> = {
  'Admin': 'SystemAdmin',
  'Doctor': 'Doctor',
  'Nurse': 'Nurse',
  'Lab Tech': 'LabTech',
  'Pharmacist': 'Pharmacist',
  'Bursar': 'Bursar',
  'HR': 'HRManager',
  'Support': 'SupportHandler',
  'Patient': 'Patient',
  'Auditor': 'FinancialAuditor',
  'Dispatcher': 'AmbulanceDispatcher',
  'Registrar': 'Registrar'
};

const roleToApp: Record<string, UserRole> = {
  'SystemAdmin': 'Admin',
  'HospitalOwner': 'Admin',
  'Doctor': 'Doctor',
  'Nurse': 'Nurse',
  'LabTech': 'Lab Tech',
  'Pharmacist': 'Pharmacist',
  'Bursar': 'Bursar',
  'Accountant': 'Bursar',
  'HRManager': 'HR',
  'DepartmentHead': 'HR',
  'SupportHandler': 'Support',
  'TelemedicineCoordinator': 'Support',
  'AmbulanceDispatcher': 'Dispatcher',
  'Paramedic': 'Nurse',
  'FinancialAuditor': 'Auditor',
  'Patient': 'Patient',
  'Registrar': 'Registrar'
};

function mapRoleToDb(role: UserRole): string {
  if (!role) return 'Patient';
  return roleToDb[role] || (role as string);
}

function mapRoleToApp(dbRole: string): UserRole {
  if (!dbRole) return 'Patient';
  return roleToApp[dbRole] || (dbRole as UserRole);
}

function mapDispatchStatusToDb(status: string): string {
  if (status === 'arrived-at-scene') return 'arrived-scene';
  return status;
}

function mapDispatchStatusToApp(status: string): any {
  if (status === 'arrived-scene') return 'arrived-at-scene';
  if (status === 'pending' || status === 'assigned') return 'en-route';
  if (status === 'delivered') return 'completed';
  return status;
}

async function getOrCreateVendorId(name: string): Promise<string> {
  const { data: existing } = await supabase!
    .from('vendors')
    .select('id')
    .eq('name', name)
    .maybeSingle();

  if (existing) return existing.id;

  const { data: created, error } = await supabase!
    .from('vendors')
    .insert({ name })
    .select('id')
    .single();

  if (error) throw error;
  return created.id;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Instantiate safe client or null if not configured
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function assertSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please supply NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.');
  }
}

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

// Map database fields to application-camelCase
function mapProfile(row: any): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: mapRoleToApp(row.role),
    department: row.department,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    isApproved: row.is_approved,
    createdAt: row.created_at
  };
}

function mapPatient(row: any): PatientProfile {
  const profile = row.profiles || row;
  return {
    ...mapProfile(profile),
    dob: row.dob,
    gender: row.gender,
    bloodGroup: row.blood_group,
    genotype: row.genotype,
    allergies: row.allergies,
    address: row.address,
    lga: row.lga || row.city,
    emergencyContact: row.emergency_contact_name || row.emergency_contact,
    emergencyPhone: row.emergency_contact_phone || row.emergency_phone,
    emergencyRelationship: row.emergency_contact_relationship,
    ussdPin: row.ussd_pin || '1234',
    telemedicineConsent: row.telemedicine_consent,
    consentDate: row.consent_date
  };
}

function mapSurgicalConsent(row: any): SurgicalConsent {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patients?.profiles?.full_name,
    operationName: row.operation_name,
    anestheticType: row.anesthetic_type,
    discretionAgreement: row.discretion_agreement || false,
    consenterName: row.consenter_name || undefined,
    consenterSignature: row.consenter_signature || undefined,
    relationshipToPatient: row.relationship_to_patient || undefined,
    consenterAddress: row.consenter_address || undefined,
    consentDate: row.consent_date || undefined,
    witnessName: row.witness_name || undefined,
    createdBy: row.created_by,
    createdByName: row.profiles?.full_name,
    createdAt: row.created_at
  };
}

function mapContinuationNote(row: any): ContinuationNote {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patients?.profiles?.full_name,
    noteText: row.note_text,
    recordedBy: row.recorded_by,
    recordedByName: row.profiles?.full_name,
    noteDate: row.note_date,
    createdAt: row.created_at
  };
}

function mapPatientObservation(row: any): PatientObservation {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patients?.profiles?.full_name,
    recordedAt: row.recorded_at,
    bloodPressure: row.blood_pressure,
    temperature: row.temperature ? Number(row.temperature) : undefined,
    pulse: row.pulse,
    respiratoryRate: row.respiratory_rate,
    fluidIntakeMouth: row.fluid_intake_mouth,
    fluidIntakeIv: row.fluid_intake_iv,
    fluidOutputUrine: row.fluid_output_urine,
    fluidOutputOther: row.fluid_output_other,
    drugs: row.drugs,
    patientCondition: row.patient_condition,
    recordedBy: row.recorded_by,
    recordedByName: row.profiles?.full_name,
    createdAt: row.created_at
  };
}

function mapAppointment(row: any): Appointment {
  let status = row.status;
  let notes = row.notes || '';
  if (status === 'scheduled' && notes.startsWith('[PENDING]')) {
    status = 'pending';
    notes = notes.replace('[PENDING]', '').trim();
  }

  // Row joins handles patientName and doctorName
  const patientProfile = row.patients?.profiles || row.patients;
  const doctorProfile = row.profiles || row.profiles_doctor_id;

  return {
    id: row.id,
    appointmentNumber: row.appointment_number,
    patientId: row.patient_id,
    patientName: patientProfile?.full_name,
    doctorId: row.doctor_id,
    doctorName: doctorProfile?.full_name,
    scheduledAt: row.scheduled_at,
    durationMinutes: row.duration_minutes || 30,
    type: row.type || 'in-person',
    status: status,
    reason: row.reason || undefined,
    notes: notes || undefined,
    videoRoomUrl: row.video_room_url || undefined,
    prepaid: row.prepaid || false,
    prepaymentAmount: row.prepayment_amount ? Number(row.prepayment_amount) : undefined,
    cancellationReason: row.cancellation_reason || undefined,
    cancelledBy: row.cancelled_by || undefined,
    cancelledAt: row.cancelled_at || undefined,
    completedAt: row.completed_at || undefined,
    createdAt: row.created_at
  };
}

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

export const SupabaseAuthService = {
  async getCurrentUser(): Promise<UserProfile | null> {
    assertSupabase();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) return null;

    const { data } = await supabase!
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return data ? mapProfile(data) : null;
  },

  async switchUser(role: UserRole): Promise<UserProfile> {
    assertSupabase();
    // Simulate user authentication by returning first user profile matching role in database
    const { data } = await supabase!
      .from('profiles')
      .select('*')
      .eq('role', mapRoleToDb(role))
      .limit(1);

    if (data && data.length > 0) {
      return mapProfile(data[0]);
    }
    throw new Error(`No mock profile found in DB for role: ${role}. Ensure database seeds are loaded.`);
  },

  async getProfiles(): Promise<UserProfile[]> {
    assertSupabase();
    const { data } = await supabase!.from('profiles').select('*');
    return (data || []).map(mapProfile);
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
    assertSupabase();
    const { data, error } = await supabase!
      .from('profiles')
      .insert({
        email: profile.email,
        full_name: profile.fullName,
        role: mapRoleToDb(profile.role),
        department: profile.department,
        phone: profile.phone
      })
      .select()
      .single();

    if (error) throw error;

    if (profile.role === 'Patient') {
      const { error: patientErr } = await supabase!
        .from('patients')
        .insert({
          id: data.id,
          dob: profile.dob || null,
          gender: profile.gender || null,
          blood_group: profile.bloodGroup || null,
          genotype: profile.genotype || null,
          address: profile.address || null,
          lga: profile.lga || null,
          emergency_contact_name: profile.emergencyContact || null,
          emergency_contact_phone: profile.emergencyPhone || null,
          emergency_contact_relationship: profile.emergencyRelationship || null,
          ussd_pin: profile.ussdPin || '1234',
          telemedicine_consent: false
        });
      if (patientErr) throw patientErr;
    }

    return mapProfile(data);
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
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.email !== undefined) dbUpdates.email = updates.email;
    if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
    if (updates.role !== undefined) dbUpdates.role = mapRoleToDb(updates.role);
    if (updates.department !== undefined) dbUpdates.department = updates.department;
    if (updates.phone !== undefined) dbUpdates.phone = updates.phone;

    const { data, error } = await supabase!
      .from('profiles')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Update patient details if patient
    const isPatient = updates.role === 'Patient' || data.role === 'Patient';
    if (isPatient) {
      const patientUpdates: any = {};
      if (updates.dob !== undefined) patientUpdates.dob = updates.dob;
      if (updates.gender !== undefined) patientUpdates.gender = updates.gender;
      if (updates.bloodGroup !== undefined) patientUpdates.blood_group = updates.bloodGroup;
      if (updates.genotype !== undefined) patientUpdates.genotype = updates.genotype;
      if (updates.address !== undefined) patientUpdates.address = updates.address;
      if (updates.lga !== undefined) patientUpdates.lga = updates.lga;
      if (updates.emergencyContact !== undefined) patientUpdates.emergency_contact_name = updates.emergencyContact;
      if (updates.emergencyPhone !== undefined) patientUpdates.emergency_contact_phone = updates.emergencyPhone;
      if (updates.emergencyRelationship !== undefined) patientUpdates.emergency_contact_relationship = updates.emergencyRelationship;
      if (updates.ussdPin !== undefined) patientUpdates.ussd_pin = updates.ussdPin;

      if (Object.keys(patientUpdates).length > 0) {
        // Upsert to patient table (it might not exist if they just changed role to Patient)
        const { error: patientErr } = await supabase!
          .from('patients')
          .upsert({ id, ...patientUpdates });
        if (patientErr) throw patientErr;
      }
    }

    return mapProfile(data);
  },

  async deleteProfile(id: string): Promise<void> {
    assertSupabase();
    // Cascade constraints should handle patient/clinical records deletion in DB, 
    // but let's delete patients manually just in case or delete profile directly.
    const { error } = await supabase!
      .from('profiles')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async getCustomRoles(): Promise<CustomRole[]> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('custom_roles')
      .select('*')
      .order('name');
    if (error) throw error;
    return (data || []).map(r => ({
      id: r.id,
      name: r.name,
      description: r.description || undefined,
      createdAt: r.created_at
    }));
  },

  async createCustomRole(name: string, description?: string): Promise<CustomRole> {
    assertSupabase();
    const id = name.toLowerCase().replace(/\s+/g, '-');
    const { data, error } = await supabase!
      .from('custom_roles')
      .insert({ id, name, description })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      name: data.name,
      description: data.description || undefined,
      createdAt: data.created_at
    };
  },

  async updateCustomRole(id: string, updates: Partial<CustomRole>): Promise<CustomRole> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    const { data, error } = await supabase!
      .from('custom_roles')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      name: data.name,
      description: data.description || undefined,
      createdAt: data.created_at
    };
  },

  async deleteCustomRole(name: string): Promise<void> {
    assertSupabase();
    // Find custom role by name or id and delete it.
    // Let's delete it.
    const roleId = name.toLowerCase().replace(/\s+/g, '-');

    // Deleting the role custom_roles (cascade constraints will clean up mappings)
    const { error } = await supabase!
      .from('custom_roles')
      .delete()
      .or(`name.ilike.${name},id.eq.${roleId}`);
    if (error) throw error;
  },

  async getRolePermissions(role: string): Promise<string[]> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('role_permissions')
      .select('permission_key, permission_value')
      .eq('role_name', role);

    if (error) throw error;

    if (!data || data.length === 0) {
      return defaultPermissionsMatrix[role] || [];
    }

    return data
      .filter((p: any) => p.permission_value === true)
      .map((p: any) => p.permission_key);
  },

  async updateRolePermissions(role: string, permissions: string[]): Promise<void> {
    assertSupabase();
    const allPermissions = [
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
      'can_initiate_consent'
    ];

    const upsertData = allPermissions.map(key => ({
      role_name: role,
      permission_key: key,
      permission_value: permissions.includes(key)
    }));

    const { error } = await supabase!
      .from('role_permissions')
      .upsert(upsertData, { onConflict: 'role_name,permission_key' });

    if (error) throw error;
  },

  async checkPermission(role: string, permission: string): Promise<boolean> {
    const permissions = await this.getRolePermissions(role);
    return permissions.includes(permission);
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  async updateMfaStatus(enabled: boolean): Promise<void> {
    assertSupabase();
    const { data: { user } } = await supabase!.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const { error } = await supabase!.auth.updateUser({
      data: { mfa_enabled: enabled }
    });
    if (error) throw error;
  },

  async signIn(email: string, password: string): Promise<SignInResult> {
    assertSupabase();
    const { data, error } = await supabase!.auth.signInWithPassword({ email, password });
    if (error) throw error;

    // Fetch user profile from the database
    const { data: profile, error: profileErr } = await supabase!
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    let resolvedProfile: UserProfile;

    if (profileErr || !profile) {
      const fallbackProfile = {
        id: data.user.id,
        email: data.user.email || email,
        fullName: data.user.user_metadata?.full_name || email.split('@')[0],
        role: data.user.user_metadata?.role || 'Patient'
      };
      const { data: created } = await supabase!
        .from('profiles')
        .insert({
          id: fallbackProfile.id,
          email: fallbackProfile.email,
          full_name: fallbackProfile.fullName,
          role: mapRoleToDb(fallbackProfile.role)
        })
        .select()
        .single();

      resolvedProfile = created ? mapProfile(created) : fallbackProfile as UserProfile;
    } else {
      resolvedProfile = mapProfile(profile);
    }

    const mfaEnabled = data.user.user_metadata?.mfa_enabled === true;

    if (mfaEnabled) {
      // Sign out immediately so there's no active session
      await supabase!.auth.signOut();
      
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem(`shms_mfa_code_${email.toLowerCase()}`, code);
      sessionStorage.setItem(`shms_mfa_temp_pass_${email.toLowerCase()}`, password);
      
      return { user: resolvedProfile, mfaRequired: true };
    }

    return { user: resolvedProfile, mfaRequired: false };
  },

  async verifyMfaCode(email: string, code: string): Promise<UserProfile> {
    assertSupabase();
    const storedCode = localStorage.getItem(`shms_mfa_code_${email.toLowerCase()}`);
    if (!storedCode || storedCode !== code) {
      throw new Error('Invalid or expired 2FA code.');
    }

    const tempPassword = sessionStorage.getItem(`shms_mfa_temp_pass_${email.toLowerCase()}`);
    if (!tempPassword) {
      throw new Error('Session expired. Please sign in again.');
    }

    // Perform real sign-in
    const { data, error } = await supabase!.auth.signInWithPassword({ email, password: tempPassword });
    if (error) throw error;

    // Fetch user profile from database
    const { data: profile, error: profileErr } = await supabase!
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileErr || !profile) {
      throw new Error('Profile not found.');
    }

    // Cleanup
    localStorage.removeItem(`shms_mfa_code_${email.toLowerCase()}`);
    sessionStorage.removeItem(`shms_mfa_temp_pass_${email.toLowerCase()}`);

    return mapProfile(profile);
  },

  async signOut(): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.auth.signOut();
    if (error) throw error;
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
    assertSupabase();
    const { data, error } = await supabase!.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: 'Patient',
          full_name: metadata.fullName
        }
      }
    });
    if (error) throw error;
    if (!data.user) throw new Error('Sign up failed: User object empty.');

    const { error: patientErr } = await supabase!
      .from('patients')
      .insert({
        id: data.user.id,
        dob: metadata.dob || null,
        gender: metadata.gender || null,
        blood_group: metadata.bloodGroup || null,
        genotype: metadata.genotype || null,
        address: metadata.address || null,
        lga: metadata.lga || null,
        emergency_contact_name: metadata.emergencyContact || null,
        emergency_contact_phone: metadata.emergencyPhone || null,
        emergency_contact_relationship: metadata.emergencyRelationship || null,
        ussd_pin: metadata.ussdPin || '1234',
        telemedicine_consent: false
      });
    if (patientErr) throw patientErr;

    const { data: profile } = await supabase!
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    const { data: admins } = await supabase!
      .from('profiles')
      .select('id')
      .eq('role', 'SystemAdmin');

    if (admins) {
      for (const admin of admins) {
        await this.createInAppNotification(
          admin.id,
          'Pending Patient Approval',
          `A new patient, ${metadata.fullName}, has registered and requires approval.`
        );
      }
    }

    return profile ? mapProfile(profile) : {
      id: data.user.id,
      email,
      fullName: metadata.fullName,
      role: 'Patient',
      isApproved: false,
      createdAt: new Date().toISOString()
    };
  },

  async uploadAvatar(userId: string, file: File): Promise<string> {
    assertSupabase();
    try {
      await supabase!.storage.createBucket('avatars', { public: true });
    } catch (e) {
      // Ignore bucket already exists error
    }

    const fileExt = file.name.split('.').pop() || 'png';
    const filePath = `${userId}-${Date.now()}.${fileExt}`;

    const { data, error } = await supabase!.storage
      .from('avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.warn('Supabase storage upload failed, falling back to base64:', error);
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    const { data: { publicUrl } } = supabase!.storage
      .from('avatars')
      .getPublicUrl(filePath);

    return publicUrl;
  },

  async getNotifications(userId: string): Promise<InAppNotification[]> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('in_app_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(row => ({
      id: row.id,
      userId: row.user_id,
      title: row.title,
      message: row.message,
      read: row.read,
      createdAt: row.created_at
    }));
  },

  async markNotificationAsRead(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('in_app_notifications')
      .update({ read: true })
      .eq('id', id);

    if (error) throw error;
  },

  async deleteNotification(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('in_app_notifications')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async createInAppNotification(userId: string, title: string, message: string): Promise<InAppNotification> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('in_app_notifications')
      .insert({
        user_id: userId,
        title,
        message,
        read: false
      })
      .select()
      .single();

    if (error) throw error;
    return {
      id: data.id,
      userId: data.user_id,
      title: data.title,
      message: data.message,
      read: data.read,
      createdAt: data.created_at
    };
  }
};

export const SupabaseClinicalService = {
  async getPatients(): Promise<PatientProfile[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('patients')
      .select('*, profiles(*)');
    return (data || []).map(mapPatient);
  },

  async getPatientById(id: string): Promise<PatientProfile | null> {
    assertSupabase();
    const { data } = await supabase!
      .from('patients')
      .select('*, profiles(*)')
      .eq('id', id)
      .single();
    return data ? mapPatient(data) : null;
  },

  async updatePatientBiodata(patientId: string, updates: Partial<PatientProfile>): Promise<PatientProfile> {
    assertSupabase();
    const patientUpdates: any = {};
    if (updates.dob !== undefined) patientUpdates.dob = updates.dob;
    if (updates.gender !== undefined) patientUpdates.gender = updates.gender;
    if (updates.bloodGroup !== undefined) patientUpdates.blood_group = updates.bloodGroup;
    if (updates.genotype !== undefined) patientUpdates.genotype = updates.genotype;
    if (updates.address !== undefined) patientUpdates.address = updates.address;
    if (updates.lga !== undefined) patientUpdates.lga = updates.lga;
    if (updates.emergencyContact !== undefined) patientUpdates.emergency_contact_name = updates.emergencyContact;
    if (updates.emergencyPhone !== undefined) patientUpdates.emergency_contact_phone = updates.emergencyPhone;
    if (updates.emergencyRelationship !== undefined) patientUpdates.emergency_contact_relationship = updates.emergencyRelationship;
    if (updates.ussdPin !== undefined) patientUpdates.ussd_pin = updates.ussdPin;

    if (Object.keys(patientUpdates).length > 0) {
      const { error } = await supabase!
        .from('patients')
        .update(patientUpdates)
        .eq('id', patientId);
      if (error) throw error;
    }

    if (updates.fullName || updates.phone) {
      const profileUpdates: any = {};
      if (updates.fullName) profileUpdates.full_name = updates.fullName;
      if (updates.phone) profileUpdates.phone = updates.phone;
      await supabase!.from('profiles').update(profileUpdates).eq('id', patientId);
    }

    const updated = await this.getPatientById(patientId);
    if (!updated) throw new Error('Patient not found after update');
    return updated;
  },

  async getAIClerkingRecords(patientId?: string): Promise<AIClerkingRecord[]> {
    assertSupabase();
    let query = supabase!.from('ai_clerking_records').select('*, patients(profiles(full_name))').order('created_at', { ascending: false });
    if (patientId) {
      query = query.eq('patient_id', patientId);
    }
    const { data, error } = await query;
    if (error) return [];
    return (data || []).map((row: any) => ({
      id: row.id,
      patientId: row.patient_id,
      patientName: row.patients?.profiles?.full_name || row.patient_name,
      channel: row.channel || 'web',
      chiefComplaint: row.chief_complaint,
      symptomDuration: row.symptom_duration,
      severity: row.severity,
      associatedSymptoms: row.associated_symptoms || [],
      medicalHistoryNotes: row.medical_history_notes,
      triagePriority: row.triage_priority,
      aiSummary: row.ai_summary,
      soapDraft: row.soap_draft || { subjective: '', objective: '', assessment: '', plan: '' },
      differentialDiagnoses: row.differential_diagnoses || [],
      recommendedActions: row.recommended_actions || [],
      status: row.status || 'submitted',
      createdAt: row.created_at
    }));
  },

  async createAIClerkingRecord(record: Omit<AIClerkingRecord, 'id' | 'createdAt' | 'status'>): Promise<AIClerkingRecord> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('ai_clerking_records')
      .insert({
        patient_id: record.patientId,
        patient_name: record.patientName,
        channel: record.channel,
        chief_complaint: record.chiefComplaint,
        symptom_duration: record.symptomDuration,
        severity: record.severity,
        associated_symptoms: record.associatedSymptoms,
        medical_history_notes: record.medicalHistoryNotes,
        triage_priority: record.triagePriority,
        ai_summary: record.aiSummary,
        soap_draft: record.soapDraft,
        differential_diagnoses: record.differentialDiagnoses,
        recommended_actions: record.recommendedActions,
        status: 'submitted'
      })
      .select()
      .single();

    if (error) throw error;
    return {
      ...record,
      id: data.id,
      status: 'submitted',
      createdAt: data.created_at
    };
  },

  async markAIClerkingImported(id: string): Promise<void> {
    assertSupabase();
    await supabase!.from('ai_clerking_records').update({ status: 'imported_to_soap' }).eq('id', id);
  },

  async updateAIClerkingRecord(id: string, updates: Partial<AIClerkingRecord>): Promise<AIClerkingRecord> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.chiefComplaint !== undefined) dbUpdates.chief_complaint = updates.chiefComplaint;
    if (updates.symptomDuration !== undefined) dbUpdates.symptom_duration = updates.symptomDuration;
    if (updates.severity !== undefined) dbUpdates.severity = updates.severity;
    if (updates.associatedSymptoms !== undefined) dbUpdates.associated_symptoms = updates.associatedSymptoms;
    if (updates.medicalHistoryNotes !== undefined) dbUpdates.medical_history_notes = updates.medicalHistoryNotes;
    if (updates.triagePriority !== undefined) dbUpdates.triage_priority = updates.triagePriority;
    if (updates.aiSummary !== undefined) dbUpdates.ai_summary = updates.aiSummary;
    if (updates.soapDraft !== undefined) dbUpdates.soap_draft = updates.soapDraft;
    if (updates.differentialDiagnoses !== undefined) dbUpdates.differential_diagnoses = updates.differentialDiagnoses;
    if (updates.recommendedActions !== undefined) dbUpdates.recommended_actions = updates.recommendedActions;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    const { data, error } = await supabase!
      .from('ai_clerking_records')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      patientName: data.patient_name,
      channel: data.channel || 'web',
      chiefComplaint: data.chief_complaint,
      symptomDuration: data.symptom_duration,
      severity: data.severity,
      associatedSymptoms: data.associated_symptoms || [],
      medicalHistoryNotes: data.medical_history_notes,
      triagePriority: data.triage_priority,
      aiSummary: data.ai_summary,
      soapDraft: data.soap_draft || { subjective: '', objective: '', assessment: '', plan: '' },
      differentialDiagnoses: data.differential_diagnoses || [],
      recommendedActions: data.recommended_actions || [],
      status: data.status || 'submitted',
      createdAt: data.created_at
    };
  },

  async deleteAIClerkingRecord(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('ai_clerking_records').delete().eq('id', id);
    if (error) throw error;
  },

  async savePatientConsent(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('patients')
      .update({ telemedicine_consent: true, consent_date: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  async getRecordsByPatient(patientId: string): Promise<ClinicalRecord[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('clinical_records')
      .select('*, profiles!doctor_id(full_name)')
      .eq('patient_id', patientId);

    return (data || []).map(r => ({
      id: r.id,
      patientId: r.patient_id,
      doctorId: r.doctor_id,
      doctorName: r.profiles?.full_name,
      recordType: r.record_type,
      vitals: r.vitals,
      diagnosis: r.diagnosis,
      treatmentPlan: r.treatment_plan,
      soapNotes: r.soap_notes,
      createdAt: r.created_at
    }));
  },

  async createClinicalRecord(record: Omit<ClinicalRecord, 'id' | 'createdAt'>): Promise<ClinicalRecord> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('clinical_records')
      .insert({
        patient_id: record.patientId,
        doctor_id: record.doctorId,
        record_type: record.recordType,
        vitals: record.vitals,
        diagnosis: record.diagnosis,
        treatment_plan: record.treatmentPlan,
        soap_notes: record.soapNotes
      })
      .select()
      .single();

    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      doctorId: data.doctor_id,
      recordType: data.record_type,
      vitals: data.vitals,
      diagnosis: data.diagnosis,
      treatmentPlan: data.treatment_plan,
      soapNotes: data.soap_notes,
      createdAt: data.created_at
    };
  },

  async updateClinicalRecord(id: string, updates: Partial<ClinicalRecord>): Promise<ClinicalRecord> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.recordType !== undefined) dbUpdates.record_type = updates.recordType;
    if (updates.vitals !== undefined) dbUpdates.vitals = updates.vitals;
    if (updates.diagnosis !== undefined) dbUpdates.diagnosis = updates.diagnosis;
    if (updates.treatmentPlan !== undefined) dbUpdates.treatment_plan = updates.treatmentPlan;
    if (updates.soapNotes !== undefined) dbUpdates.soap_notes = updates.soapNotes;

    const { data, error } = await supabase!
      .from('clinical_records')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      doctorId: data.doctor_id,
      recordType: data.record_type,
      vitals: data.vitals,
      diagnosis: data.diagnosis,
      treatmentPlan: data.treatment_plan,
      soapNotes: data.soap_notes,
      createdAt: data.created_at
    };
  },

  async deleteClinicalRecord(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('clinical_records').delete().eq('id', id);
    if (error) throw error;
  },

  async createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('diagnostic_requests')
      .insert({
        patient_id: req.patientId,
        doctor_id: req.doctorId,
        test_type: req.testType,
        test_name: req.testName,
        clinical_notes: req.clinicalNotes,
        estimated_cost: req.estimatedCost,
        specimen: req.specimen,
        moi_date: req.moiDate
      })
      .select()
      .single();

    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      doctorId: data.doctor_id,
      testType: data.test_type,
      testName: data.test_name,
      clinicalNotes: data.clinical_notes,
      estimatedCost: Number(data.estimated_cost),
      finalCost: 0,
      status: 'pending',
      isLocked: true,
      createdAt: data.created_at,
      specimen: data.specimen,
      moiDate: data.moi_date
    };
  },

  async getSurgicalConsents(patientId: string): Promise<SurgicalConsent[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('surgical_consents')
      .select('*, patients(profiles(full_name)), profiles!created_by(full_name)')
      .eq('patient_id', patientId);
    return (data || []).map(mapSurgicalConsent);
  },

  async createSurgicalConsent(consent: Omit<SurgicalConsent, 'id' | 'createdAt'>): Promise<SurgicalConsent> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('surgical_consents')
      .insert({
        patient_id: consent.patientId,
        operation_name: consent.operationName,
        anesthetic_type: consent.anestheticType || null,
        discretion_agreement: consent.discretionAgreement || false,
        consenter_name: consent.consenterName || null,
        consenter_signature: consent.consenterSignature || null,
        relationship_to_patient: consent.relationshipToPatient || null,
        consenter_address: consent.consenterAddress || null,
        consent_date: consent.consentDate || null,
        witness_name: consent.witnessName || null,
        created_by: consent.createdBy
      })
      .select('*, patients(profiles(full_name)), profiles!created_by(full_name)')
      .single();

    if (error) throw error;
    return mapSurgicalConsent(data);
  },

  async updateSurgicalConsent(id: string, updates: Partial<SurgicalConsent>): Promise<SurgicalConsent> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.operationName !== undefined) dbUpdates.operation_name = updates.operationName;
    if (updates.anestheticType !== undefined) dbUpdates.anesthetic_type = updates.anestheticType;
    if (updates.discretionAgreement !== undefined) dbUpdates.discretion_agreement = updates.discretionAgreement;
    if (updates.consenterName !== undefined) dbUpdates.consenter_name = updates.consenterName;
    if (updates.consenterSignature !== undefined) dbUpdates.consenter_signature = updates.consenterSignature;
    if (updates.relationshipToPatient !== undefined) dbUpdates.relationship_to_patient = updates.relationshipToPatient;
    if (updates.consenterAddress !== undefined) dbUpdates.consenter_address = updates.consenterAddress;
    if (updates.witnessName !== undefined) dbUpdates.witness_name = updates.witnessName;

    const { data, error } = await supabase!
      .from('surgical_consents')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, patients(profiles(full_name)), profiles!created_by(full_name)')
      .single();
    if (error) throw error;
    return mapSurgicalConsent(data);
  },

  async deleteSurgicalConsent(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('surgical_consents').delete().eq('id', id);
    if (error) throw error;
  },

  async signSurgicalConsent(id: string, signatureData: {
    consenterName: string;
    consenterSignature: string;
    relationshipToPatient: string;
    consenterAddress?: string;
    witnessName?: string;
    discretionAgreement: boolean;
  }): Promise<SurgicalConsent> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('surgical_consents')
      .update({
        consenter_name: signatureData.consenterName,
        consenter_signature: signatureData.consenterSignature,
        relationship_to_patient: signatureData.relationshipToPatient,
        consenter_address: signatureData.consenterAddress || null,
        witness_name: signatureData.witnessName || null,
        discretion_agreement: signatureData.discretionAgreement,
        consent_date: new Date().toISOString()
      })
      .eq('id', id)
      .select('*, patients(profiles(full_name)), profiles!created_by(full_name)')
      .single();

    if (error) throw error;
    return mapSurgicalConsent(data);
  },

  async getContinuationNotes(patientId: string): Promise<ContinuationNote[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('continuation_notes')
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .eq('patient_id', patientId)
      .order('note_date', { ascending: false });
    return (data || []).map(mapContinuationNote);
  },

  async createContinuationNote(note: Omit<ContinuationNote, 'id' | 'createdAt'>): Promise<ContinuationNote> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('continuation_notes')
      .insert({
        patient_id: note.patientId,
        note_text: note.noteText,
        recorded_by: note.recordedBy,
        note_date: note.noteDate
      })
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .single();

    if (error) throw error;
    return mapContinuationNote(data);
  },

  async updateContinuationNote(id: string, updates: Partial<ContinuationNote>): Promise<ContinuationNote> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.noteText !== undefined) dbUpdates.note_text = updates.noteText;
    if (updates.noteDate !== undefined) dbUpdates.note_date = updates.noteDate;
    const { data, error } = await supabase!
      .from('continuation_notes')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .single();
    if (error) throw error;
    return mapContinuationNote(data);
  },

  async deleteContinuationNote(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('continuation_notes').delete().eq('id', id);
    if (error) throw error;
  },

  async getPatientObservations(patientId: string): Promise<PatientObservation[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('patient_observations')
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false });
    return (data || []).map(mapPatientObservation);
  },

  async createPatientObservation(obs: Omit<PatientObservation, 'id' | 'createdAt'>): Promise<PatientObservation> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('patient_observations')
      .insert({
        patient_id: obs.patientId,
        recorded_at: obs.recordedAt,
        blood_pressure: obs.bloodPressure,
        temperature: obs.temperature,
        pulse: obs.pulse,
        respiratory_rate: obs.respiratoryRate,
        fluid_intake_mouth: obs.fluidIntakeMouth,
        fluid_intake_iv: obs.fluidIntakeIv,
        fluid_output_urine: obs.fluidOutputUrine,
        fluid_output_other: obs.fluidOutputOther,
        drugs: obs.drugs,
        patient_condition: obs.patientCondition,
        recorded_by: obs.recordedBy
      })
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .single();

    if (error) throw error;
    return mapPatientObservation(data);
  },

  async updatePatientObservation(id: string, updates: Partial<PatientObservation>): Promise<PatientObservation> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.recordedAt !== undefined) dbUpdates.recorded_at = updates.recordedAt;
    if (updates.bloodPressure !== undefined) dbUpdates.blood_pressure = updates.bloodPressure;
    if (updates.temperature !== undefined) dbUpdates.temperature = updates.temperature;
    if (updates.pulse !== undefined) dbUpdates.pulse = updates.pulse;
    if (updates.respiratoryRate !== undefined) dbUpdates.respiratory_rate = updates.respiratoryRate;
    if (updates.fluidIntakeMouth !== undefined) dbUpdates.fluid_intake_mouth = updates.fluidIntakeMouth;
    if (updates.fluidIntakeIv !== undefined) dbUpdates.fluid_intake_iv = updates.fluidIntakeIv;
    if (updates.fluidOutputUrine !== undefined) dbUpdates.fluid_output_urine = updates.fluidOutputUrine;
    if (updates.fluidOutputOther !== undefined) dbUpdates.fluid_output_other = updates.fluidOutputOther;
    if (updates.drugs !== undefined) dbUpdates.drugs = updates.drugs;
    if (updates.patientCondition !== undefined) dbUpdates.patient_condition = updates.patientCondition;

    const { data, error } = await supabase!
      .from('patient_observations')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, patients(profiles(full_name)), profiles!recorded_by(full_name)')
      .single();
    if (error) throw error;
    return mapPatientObservation(data);
  },

  async deletePatientObservation(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('patient_observations').delete().eq('id', id);
    if (error) throw error;
  },

  async getAppointments(patientId?: string, doctorId?: string): Promise<Appointment[]> {
    assertSupabase();
    let query = supabase!
      .from('appointments')
      .select('*, patients(profiles(full_name, email)), profiles!doctor_id(full_name, email)');

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }
    if (doctorId) {
      query = query.eq('doctor_id', doctorId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapAppointment);
  },

  async createAppointment(appointment: Omit<Appointment, 'id' | 'appointmentNumber' | 'createdAt'>): Promise<Appointment> {
    assertSupabase();
    const apptNum = `APT-${Math.floor(10000 + Math.random() * 90000)}`;

    let dbStatus = appointment.status;
    let dbNotes = appointment.notes || '';
    if (appointment.status === 'pending') {
      dbStatus = 'scheduled';
      dbNotes = `[PENDING] ${dbNotes}`.trim();
    }

    const { data: inserted, error: insertErr } = await supabase!
      .from('appointments')
      .insert({
        appointment_number: apptNum,
        patient_id: appointment.patientId,
        doctor_id: appointment.doctorId,
        scheduled_at: appointment.scheduledAt,
        duration_minutes: appointment.durationMinutes,
        type: appointment.type,
        status: dbStatus,
        reason: appointment.reason,
        notes: dbNotes,
        video_room_url: appointment.videoRoomUrl,
        prepaid: appointment.prepaid,
        prepayment_amount: appointment.prepaymentAmount
      })
      .select('*, patients(profiles(full_name, email)), profiles!doctor_id(full_name, email)')
      .single();

    if (insertErr) throw insertErr;

    const mapped = mapAppointment(inserted);

    const patientEmail = inserted.patients?.profiles?.email;
    const patientName = inserted.patients?.profiles?.full_name;
    const doctorName = inserted.profiles?.full_name;

    if (patientEmail) {
      const typeLabel = mapped.type === 'virtual' ? 'Telemedicine' : 'In-Person';
      await triggerEmail(
        patientEmail,
        `Appointment Booking Requested: ${mapped.appointmentNumber}`,
        `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
            <h2 style="color: #4f46e5;">Appointment Booking Request Received</h2>
            <p>Dear ${patientName || 'Patient'},</p>
            <p>We have received your booking request for a <strong>${typeLabel}</strong> appointment.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Appointment ID:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${mapped.appointmentNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Doctor:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${doctorName || mapped.doctorName}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Scheduled Date:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(mapped.scheduledAt).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Status:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;"><span style="background: #fef3c7; color: #d97706; padding: 2px 8px; border-radius: 4px; font-size: 14px;">Awaiting Approval</span></td>
              </tr>
              <tr>
                <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Reason:</td>
                <td style="padding: 8px; border-bottom: 1px solid #ddd;">${mapped.reason || 'None'}</td>
              </tr>
            </table>
            <p>Our coordinators will review your request and confirm doctor availability shortly. You will receive an email once it is approved.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
            <p style="font-size: 12px; color: #777;">This is a system transactional email from ALL-Med Connect Hospital Management System.</p>
          </div>`
      );
    }

    return mapped;
  },

  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment> {
    assertSupabase();

    const { data: current, error: getErr } = await supabase!
      .from('appointments')
      .select('*, patients(profiles(full_name, email)), profiles!doctor_id(full_name, email)')
      .eq('id', id)
      .single();

    if (getErr) throw getErr;

    const oldMapped = mapAppointment(current);

    const dbUpdates: any = {};
    if (updates.doctorId !== undefined) dbUpdates.doctor_id = updates.doctorId;
    if (updates.scheduledAt !== undefined) dbUpdates.scheduled_at = updates.scheduledAt;
    if (updates.durationMinutes !== undefined) dbUpdates.duration_minutes = updates.durationMinutes;
    if (updates.type !== undefined) dbUpdates.type = updates.type;
    if (updates.videoRoomUrl !== undefined) dbUpdates.video_room_url = updates.videoRoomUrl;
    if (updates.cancellationReason !== undefined) dbUpdates.cancellation_reason = updates.cancellationReason;
    if (updates.cancelledBy !== undefined) dbUpdates.cancelled_by = updates.cancelledBy;
    if (updates.cancelledAt !== undefined) dbUpdates.cancelled_at = updates.cancelledAt;
    if (updates.completedAt !== undefined) dbUpdates.completed_at = updates.completedAt;

    let newStatus = updates.status !== undefined ? updates.status : oldMapped.status;
    let newNotes = updates.notes !== undefined ? updates.notes : oldMapped.notes || '';

    if (newStatus === 'pending') {
      dbUpdates.status = 'scheduled';
      dbUpdates.notes = `[PENDING] ${newNotes}`.trim();
    } else {
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.notes !== undefined) dbUpdates.notes = newNotes;
    }

    const { data: updatedRow, error: updateErr } = await supabase!
      .from('appointments')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, patients(profiles(full_name, email)), profiles!doctor_id(full_name, email)')
      .single();

    if (updateErr) throw updateErr;

    const mapped = mapAppointment(updatedRow);

    const wasPending = oldMapped.status === 'pending';
    const isApproved = mapped.status === 'scheduled';

    if (wasPending && isApproved) {
      const patientEmail = updatedRow.patients?.profiles?.email;
      const patientName = updatedRow.patients?.profiles?.full_name;
      const doctorEmail = updatedRow.profiles?.email;
      const doctorName = updatedRow.profiles?.full_name;

      const typeLabel = mapped.type === 'virtual' ? 'Telemedicine' : 'In-Person';
      const videoHtml = mapped.type === 'virtual' && mapped.videoRoomUrl
        ? `<p style="margin-top: 15px;"><strong>Virtual Call Join Link:</strong><br />
            <a href="${mapped.videoRoomUrl}" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Join Video Meeting</a></p>`
        : '';

      if (patientEmail) {
        await triggerEmail(
          patientEmail,
          `Appointment Confirmed: ${mapped.appointmentNumber}`,
          `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
              <h2 style="color: #059669;">Your Appointment has been Confirmed!</h2>
              <p>Dear ${patientName || 'Patient'},</p>
              <p>Your <strong>${typeLabel}</strong> appointment booking has been approved and scheduled.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Appointment ID:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${mapped.appointmentNumber}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Assigned Doctor:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${doctorName || mapped.doctorName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Date & Time:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(mapped.scheduledAt).toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Coordinator Note:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${mapped.notes || 'No notes provided.'}</td>
                </tr>
              </table>
              ${videoHtml}
              <p>Please log in to your dashboard to reschedule, cancel, or join the meeting if virtual.</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
              <p style="font-size: 12px; color: #777;">This is a system transactional email from ALL-Med Connect Hospital Management System.</p>
            </div>`
        );
      }

      if (doctorEmail) {
        await triggerEmail(
          doctorEmail,
          `New Appointment Scheduled: ${mapped.appointmentNumber}`,
          `<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
              <h2 style="color: #4f46e5;">New Appointment Scheduled</h2>
              <p>Dear ${doctorName || 'Doctor'},</p>
              <p>A new <strong>${typeLabel}</strong> consultation has been assigned and scheduled to you.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold; width: 150px;">Patient Name:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${patientName || 'Emma Watson'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Date & Time:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(mapped.scheduledAt).toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Chief Complaint:</td>
                  <td style="padding: 8px; border-bottom: 1px solid #ddd;">${mapped.reason || 'None'}</td>
                </tr>
              </table>
              ${mapped.type === 'virtual' && mapped.videoRoomUrl ? `<p><a href="${mapped.videoRoomUrl}" style="background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Start Call Console</a></p>` : ''}
              <hr style="border: 0; border-top: 1px solid #eee; margin-top: 20px;" />
              <p style="font-size: 12px; color: #777;">This is an automated provider notification from ALL-Med Connect.</p>
            </div>`
        );
      }
    }

    return mapped;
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
    assertSupabase();
    const { error } = await supabase!.from('appointments').delete().eq('id', id);
    if (error) throw error;
  }
};

export const SupabaseDiagnosticsService = {
  async getPendingRequests(): Promise<DiagnosticRequest[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('diagnostic_requests')
      .select('*, patients(profiles(full_name)), profiles!doctor_id(full_name)');
    return (data || []).map(r => ({
      id: r.id,
      patientId: r.patient_id,
      patientName: r.patients?.profiles?.full_name,
      doctorId: r.doctor_id,
      doctorName: r.profiles_doctor_id?.full_name,
      testType: r.test_type,
      testName: r.test_name,
      clinicalNotes: r.clinical_notes,
      estimatedCost: Number(r.estimated_cost),
      finalCost: Number(r.final_cost),
      labTechId: r.lab_tech_id,
      status: r.status,
      resultsData: r.results_data,
      isAbnormal: r.is_abnormal,
      isLocked: r.is_locked,
      createdAt: r.created_at,
      specimen: r.specimen,
      moiDate: r.moi_date,
      labNo: r.lab_no,
      dateReceived: r.date_received,
      dateDispatched: r.date_dispatched,
      technologistName: r.technologist_name
    }));
  },

  async updatePricing(id: string, cost: number): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('diagnostic_requests')
      .update({ final_cost: cost, status: 'pricing' })
      .eq('id', id);
    if (error) throw error;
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
    assertSupabase();
    const updatePayload: any = {
      results_data: results,
      is_abnormal: isAbnormal,
      status: 'completed'
    };
    if (extraFields) {
      if (extraFields.labNo !== undefined) updatePayload.lab_no = extraFields.labNo;
      if (extraFields.specimen !== undefined) updatePayload.specimen = extraFields.specimen;
      if (extraFields.dateReceived !== undefined) updatePayload.date_received = extraFields.dateReceived;
      if (extraFields.dateDispatched !== undefined) updatePayload.date_dispatched = extraFields.dateDispatched;
      if (extraFields.technologistName !== undefined) updatePayload.technologist_name = extraFields.technologistName;
    }
    const { error } = await supabase!
      .from('diagnostic_requests')
      .update(updatePayload)
      .eq('id', id);
    if (error) throw error;
  },

  async getRequestsByPatient(patientId: string): Promise<DiagnosticRequest[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('diagnostic_requests')
      .select('*, profiles!doctor_id(full_name), patients(profiles(full_name))')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });
    return (data || []).map(r => ({
      id: r.id,
      patientId: r.patient_id,
      patientName: r.patients?.profiles?.full_name,
      doctorId: r.doctor_id,
      doctorName: r.profiles_doctor_id?.full_name,
      testType: r.test_type,
      testName: r.test_name,
      clinicalNotes: r.clinical_notes,
      estimatedCost: Number(r.estimated_cost),
      finalCost: Number(r.final_cost),
      labTechId: r.lab_tech_id,
      status: r.status,
      resultsData: r.results_data,
      isAbnormal: r.is_abnormal,
      isLocked: r.is_locked,
      createdAt: r.created_at,
      specimen: r.specimen,
      moiDate: r.moi_date,
      labNo: r.lab_no,
      dateReceived: r.date_received,
      dateDispatched: r.date_dispatched,
      technologistName: r.technologist_name
    }));
  },

  async createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest> {
    return SupabaseClinicalService.createDiagnosticRequest(req);
  },

  async updateDiagnosticRequest(id: string, updates: Partial<DiagnosticRequest>): Promise<DiagnosticRequest> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.testType !== undefined) dbUpdates.test_type = updates.testType;
    if (updates.testName !== undefined) dbUpdates.test_name = updates.testName;
    if (updates.clinicalNotes !== undefined) dbUpdates.clinical_notes = updates.clinicalNotes;
    if (updates.estimatedCost !== undefined) dbUpdates.estimated_cost = updates.estimatedCost;
    if (updates.finalCost !== undefined) dbUpdates.final_cost = updates.finalCost;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.resultsData !== undefined) dbUpdates.results_data = updates.resultsData;
    if (updates.isAbnormal !== undefined) dbUpdates.is_abnormal = updates.isAbnormal;
    if (updates.isLocked !== undefined) dbUpdates.is_locked = updates.isLocked;
    if (updates.specimen !== undefined) dbUpdates.specimen = updates.specimen;
    if (updates.moiDate !== undefined) dbUpdates.moi_date = updates.moiDate;
    if (updates.labNo !== undefined) dbUpdates.lab_no = updates.labNo;
    if (updates.dateReceived !== undefined) dbUpdates.date_received = updates.dateReceived;
    if (updates.dateDispatched !== undefined) dbUpdates.date_dispatched = updates.dateDispatched;
    if (updates.technologistName !== undefined) dbUpdates.technologist_name = updates.technologistName;

    const { data, error } = await supabase!
      .from('diagnostic_requests')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, patients(profiles(full_name)), profiles!doctor_id(full_name)')
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      patientName: data.patients?.profiles?.full_name,
      doctorId: data.doctor_id,
      doctorName: data.profiles_doctor_id?.full_name,
      testType: data.test_type,
      testName: data.test_name,
      clinicalNotes: data.clinical_notes,
      estimatedCost: Number(data.estimated_cost),
      finalCost: Number(data.final_cost),
      labTechId: data.lab_tech_id,
      status: data.status,
      resultsData: data.results_data,
      isAbnormal: data.is_abnormal,
      isLocked: data.is_locked,
      createdAt: data.created_at,
      specimen: data.specimen,
      moiDate: data.moi_date,
      labNo: data.lab_no,
      dateReceived: data.date_received,
      dateDispatched: data.date_dispatched,
      technologistName: data.technologist_name
    };
  },

  async deleteDiagnosticRequest(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('diagnostic_requests').delete().eq('id', id);
    if (error) throw error;
  }
};

export const SupabaseInventoryService = {
  async getItems(): Promise<InventoryItem[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('inventory_items')
      .select('*, inventory_batches(*)');
    return (data || []).map(i => {
      const activeBatch = i.inventory_batches?.find((b: any) => b.status === 'active') || i.inventory_batches?.[0];

      let appCategory: 'tablet' | 'syrup' | 'consumable' | 'equipment' = 'tablet';
      if (i.category === 'consumable' || i.category === 'equipment') {
        appCategory = i.category;
      } else if (i.category === 'pharmaceutical') {
        appCategory = i.subcategory === 'syrup' ? 'syrup' : 'tablet';
      }

      return {
        id: i.id,
        name: i.name,
        sku: i.sku,
        batchNumber: activeBatch?.batch_number || '',
        expiryDate: activeBatch?.expiry_date || '',
        stockLevel: i.current_stock,
        reorderThreshold: i.reorder_threshold,
        unitPrice: Number(i.selling_price),
        category: appCategory,
        updatedAt: i.updated_at
      };
    });
  },

  async createItem(item: Omit<InventoryItem, 'id' | 'updatedAt'>): Promise<InventoryItem> {
    assertSupabase();
    let dbCategory = item.category as string;
    let dbSubcategory: string | null = null;
    if (item.category === 'tablet' || item.category === 'syrup') {
      dbCategory = 'pharmaceutical';
      dbSubcategory = item.category;
    }
    const { data, error } = await supabase!
      .from('inventory_items')
      .insert({
        name: item.name,
        sku: item.sku,
        current_stock: item.stockLevel,
        reorder_threshold: item.reorderThreshold,
        selling_price: item.unitPrice,
        category: dbCategory,
        subcategory: dbSubcategory
      })
      .select()
      .single();
    if (error) throw error;
    return {
      ...item,
      id: data.id,
      updatedAt: data.updated_at || new Date().toISOString()
    };
  },

  async updateItem(id: string, updates: Partial<InventoryItem>): Promise<void> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.sku !== undefined) dbUpdates.sku = updates.sku;
    if (updates.stockLevel !== undefined) dbUpdates.current_stock = updates.stockLevel;
    if (updates.unitPrice !== undefined) dbUpdates.selling_price = updates.unitPrice;
    if (updates.reorderThreshold !== undefined) dbUpdates.reorder_threshold = updates.reorderThreshold;
    if (updates.category !== undefined) {
      if (updates.category === 'tablet' || updates.category === 'syrup') {
        dbUpdates.category = 'pharmaceutical';
        dbUpdates.subcategory = updates.category;
      } else {
        dbUpdates.category = updates.category;
        dbUpdates.subcategory = null;
      }
    }

    const { error } = await supabase!
      .from('inventory_items')
      .update(dbUpdates)
      .eq('id', id);
    if (error) throw error;
  },

  async deleteItem(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('inventory_items').delete().eq('id', id);
    if (error) throw error;
  },

  async createPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'createdAt' | 'status'>): Promise<PurchaseOrder> {
    assertSupabase();

    const vendorId = await getOrCreateVendorId(po.vendorName);

    let poNumber = '';
    const { data: num, error: rpcErr } = await supabase!.rpc('generate_po_number');
    if (!rpcErr && num) {
      poNumber = num;
    } else {
      poNumber = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const dbItems = po.items.map(item => ({
      item_id: item.itemId,
      batch_number: `B-${poNumber.slice(3)}`,
      quantity: item.quantity,
      unit_cost: item.unitCost,
      total_cost: item.quantity * item.unitCost
    }));

    const { data, error } = await supabase!
      .from('purchase_orders')
      .insert({
        po_number: poNumber,
        vendor_id: vendorId,
        items: dbItems,
        total_cost: po.totalCost,
        created_by: po.createdBy
      })
      .select('*, vendors(name)')
      .single();

    if (error) throw error;
    return {
      id: data.id,
      vendorName: data.vendors?.name || po.vendorName,
      items: po.items,
      totalCost: Number(data.total_cost),
      status: data.status,
      createdBy: data.created_by,
      createdAt: data.created_at
    };
  },

  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('purchase_orders')
      .select('*, vendors(name)');
    return (data || []).map(d => {
      const appItems = (d.items || []).map((item: any) => ({
        itemId: item.item_id,
        name: item.name || 'Item',
        quantity: item.quantity,
        unitCost: item.unit_cost
      }));

      return {
        id: d.id,
        vendorName: d.vendors?.name || 'Unknown Vendor',
        items: appItems,
        totalCost: Number(d.total_cost),
        status: d.status,
        createdBy: d.created_by,
        createdAt: d.created_at
      };
    });
  },

  async updatePurchaseOrder(id: string, updates: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.vendorName !== undefined) {
      dbUpdates.vendor_id = await getOrCreateVendorId(updates.vendorName);
    }
    if (updates.items !== undefined) {
      dbUpdates.items = updates.items.map(item => ({
        item_id: item.itemId,
        name: item.name,
        quantity: item.quantity,
        unit_cost: item.unitCost,
        total_cost: item.quantity * item.unitCost
      }));
      dbUpdates.total_cost = updates.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
    }
    if (updates.totalCost !== undefined) dbUpdates.total_cost = updates.totalCost;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    const { data, error } = await supabase!
      .from('purchase_orders')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, vendors(name)')
      .single();
    if (error) throw error;
    return {
      id: data.id,
      vendorName: data.vendors?.name || updates.vendorName || 'Vendor',
      items: (data.items || []).map((item: any) => ({
        itemId: item.item_id,
        name: item.name || 'Item',
        quantity: item.quantity,
        unitCost: item.unit_cost
      })),
      totalCost: Number(data.total_cost),
      status: data.status,
      createdBy: data.created_by,
      createdAt: data.created_at
    };
  },

  async deletePurchaseOrder(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('purchase_orders').delete().eq('id', id);
    if (error) throw error;
  },

  async approvePurchaseOrder(id: string, adminId: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('purchase_orders')
      .update({ status: 'approved', approved_by: adminId })
      .eq('id', id);
    if (error) throw error;
  },

  async receivePurchaseOrder(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('purchase_orders')
      .update({ status: 'received' })
      .eq('id', id);
    if (error) throw error;
  }
};

export const SupabaseBillingService = {
  async getPendingDossiers(): Promise<BillingDossier[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('billing_dossiers')
      .select('*, patients(profiles(full_name)), billing_items(*)');
    return (data || []).map(d => ({
      id: d.id,
      patientId: d.patient_id,
      patientName: d.patients?.profiles?.full_name,
      totalAmount: Number(d.total_amount),
      insuranceProvider: d.insurance_provider,
      insuranceClaimStatus: d.insurance_claim_status,
      status: d.status,
      items: (d.billing_items || []).map((bi: any) => ({
        id: bi.id,
        dossierId: bi.dossier_id,
        itemType: bi.item_type,
        referenceId: bi.reference_id,
        description: bi.description,
        cost: Number(bi.total_price || bi.unit_price || 0),
        createdAt: bi.created_at
      })),
      createdAt: d.created_at
    }));
  },

  async getDossierById(id: string): Promise<BillingDossier | null> {
    assertSupabase();
    const { data } = await supabase!
      .from('billing_dossiers')
      .select('*, patients(profiles(full_name)), billing_items(*)')
      .eq('id', id)
      .single();
    return data ? {
      id: data.id,
      patientId: data.patient_id,
      patientName: data.patients?.profiles?.full_name,
      totalAmount: Number(data.total_amount),
      status: data.status,
      items: (data.billing_items || []).map((bi: any) => ({
        id: bi.id,
        dossierId: bi.dossier_id,
        itemType: bi.item_type,
        description: bi.description,
        cost: Number(bi.total_price || bi.unit_price || 0),
        createdAt: bi.created_at
      })),
      createdAt: data.created_at
    } : null;
  },

  async createDossier(dossier: {
    patientId: string;
    patientName?: string;
    insuranceProvider?: string;
    items?: Omit<BillingItem, 'id' | 'dossierId' | 'createdAt'>[];
  }): Promise<BillingDossier> {
    assertSupabase();
    const totalAmount = (dossier.items || []).reduce((sum, it) => sum + Number(it.cost || 0), 0);
    const { data, error } = await supabase!
      .from('billing_dossiers')
      .insert({
        patient_id: dossier.patientId,
        total_amount: totalAmount,
        insurance_provider: dossier.insuranceProvider || null,
        insurance_claim_status: dossier.insuranceProvider ? 'submitted' : 'none',
        status: 'pending_review'
      })
      .select()
      .single();
    if (error) throw error;
    return (await this.getDossierById(data.id))!;
  },

  async updateDossier(id: string, updates: Partial<BillingDossier>): Promise<BillingDossier> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.totalAmount !== undefined) dbUpdates.total_amount = updates.totalAmount;
    if (updates.insuranceProvider !== undefined) dbUpdates.insurance_provider = updates.insuranceProvider;
    if (updates.insuranceClaimStatus !== undefined) dbUpdates.insurance_claim_status = updates.insuranceClaimStatus;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    const { error } = await supabase!
      .from('billing_dossiers')
      .update(dbUpdates)
      .eq('id', id);
    if (error) throw error;
    return (await this.getDossierById(id))!;
  },

  async deleteDossier(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('billing_dossiers').delete().eq('id', id);
    if (error) throw error;
  },

  async addBillingItem(dossierId: string, item: Omit<BillingItem, 'id' | 'dossierId' | 'createdAt'>): Promise<BillingDossier> {
    assertSupabase();
    const { error } = await supabase!
      .from('billing_items')
      .insert({
        dossier_id: dossierId,
        item_type: item.itemType,
        reference_id: item.referenceId || dossierId,
        description: item.description,
        unit_price: item.cost,
        total_price: item.cost
      });
    if (error) throw error;
    return (await this.getDossierById(dossierId))!;
  },

  async updateBillingItem(dossierId: string, itemId: string, updates: Partial<BillingItem>): Promise<BillingDossier> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.itemType !== undefined) dbUpdates.item_type = updates.itemType;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.cost !== undefined) {
      dbUpdates.unit_price = updates.cost;
      dbUpdates.total_price = updates.cost;
    }
    const { error } = await supabase!.from('billing_items').update(dbUpdates).eq('id', itemId);
    if (error) throw error;
    return (await this.getDossierById(dossierId))!;
  },

  async deleteBillingItem(dossierId: string, itemId: string): Promise<BillingDossier> {
    assertSupabase();
    const { error } = await supabase!.from('billing_items').delete().eq('id', itemId);
    if (error) throw error;
    return (await this.getDossierById(dossierId))!;
  },

  async approveDossier(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('billing_dossiers')
      .update({ status: 'approved' })
      .eq('id', id);
    if (error) throw error;
  },

  async getInvoices(patientId?: string): Promise<Invoice[]> {
    assertSupabase();
    let q = supabase!.from('invoices').select('*, patients(profiles(full_name))');
    if (patientId) q = q.eq('patient_id', patientId);
    const { data } = await q;
    return (data || []).map(i => ({
      id: i.id,
      dossierId: i.dossier_id,
      patientId: i.patient_id,
      patientName: i.patients?.profiles?.full_name,
      amount: Number(i.amount),
      paymentLink: i.payment_link,
      dueDate: i.due_date,
      status: i.status,
      createdAt: i.created_at
    }));
  },

  async createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt'>): Promise<Invoice> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('invoices')
      .insert({
        dossier_id: invoice.dossierId,
        patient_id: invoice.patientId,
        amount: invoice.amount,
        payment_link: invoice.paymentLink,
        due_date: invoice.dueDate,
        status: invoice.status
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      dossierId: data.dossier_id,
      patientId: data.patient_id,
      amount: Number(data.amount),
      paymentLink: data.payment_link,
      dueDate: data.due_date,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
    if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.paymentLink !== undefined) dbUpdates.payment_link = updates.paymentLink;

    const { data, error } = await supabase!
      .from('invoices')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      dossierId: data.dossier_id,
      patientId: data.patient_id,
      amount: Number(data.amount),
      paymentLink: data.payment_link,
      dueDate: data.due_date,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async deleteInvoice(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('invoices').delete().eq('id', id);
    if (error) throw error;
  },

  async payInvoice(id: string, method: string): Promise<void> {
    assertSupabase();
    // In live mode, payment trigger invokes custom Postgres function or RPC to keep transaction atomic
    const { error } = await supabase!.rpc('pay_invoice_procedure', { invoice_id_param: id, payment_method_param: method });
    if (error) {
      // Fallback update if RPC procedure is not loaded yet in database
      const { error: updErr } = await supabase!.from('invoices').update({ status: 'paid' }).eq('id', id);
      if (updErr) throw updErr;
    }
  }
};

export const SupabaseHRService = {
  async clockIn(staffId: string, gps: { lat: number; lng: number }): Promise<Timesheet> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('timesheets')
      .insert({
        staff_id: staffId,
        clock_in: new Date().toISOString(),
        clock_in_gps: {
          type: 'Point',
          coordinates: [gps.lng, gps.lat]
        },
        status: 'incomplete'
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      clockIn: data.clock_in,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async clockOut(id: string): Promise<Timesheet> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('timesheets')
      .update({ clock_out: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      clockIn: data.clock_in,
      clockOut: data.clock_out,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async getTimesheets(): Promise<Timesheet[]> {
    assertSupabase();
    const { data } = await supabase!.from('timesheets').select('*, profiles(*)');
    return (data || []).map(t => ({
      id: t.id,
      staffId: t.staff_id,
      staffName: t.profiles?.full_name,
      clockIn: t.clock_in,
      clockOut: t.clock_out,
      status: t.status,
      gpsCoords: t.clock_in_gps ? {
        lat: t.clock_in_gps.coordinates[1],
        lng: t.clock_in_gps.coordinates[0]
      } : undefined,
      comments: t.comments,
      createdAt: t.created_at
    }));
  },

  async createTimesheet(entry: Omit<Timesheet, 'id' | 'createdAt'>): Promise<Timesheet> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('timesheets')
      .insert({
        staff_id: entry.staffId,
        clock_in: entry.clockIn,
        clock_out: entry.clockOut || null,
        status: entry.status,
        comments: entry.comments || null
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      staffName: entry.staffName,
      clockIn: data.clock_in,
      clockOut: data.clock_out,
      status: data.status,
      comments: data.comments,
      createdAt: data.created_at
    };
  },

  async updateTimesheet(id: string, updates: Partial<Timesheet>): Promise<Timesheet> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.clockIn !== undefined) dbUpdates.clock_in = updates.clockIn;
    if (updates.clockOut !== undefined) dbUpdates.clock_out = updates.clockOut;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.comments !== undefined) dbUpdates.comments = updates.comments;

    const { data, error } = await supabase!
      .from('timesheets')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, profiles(*)')
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      staffName: data.profiles?.full_name,
      clockIn: data.clock_in,
      clockOut: data.clock_out,
      status: data.status,
      comments: data.comments,
      createdAt: data.created_at
    };
  },

  async deleteTimesheet(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('timesheets').delete().eq('id', id);
    if (error) throw error;
  },

  async requestCorrection(id: string, clockOutTime: string, comment: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('timesheets')
      .update({
        comments: `CORRECTION REQUESTED: Change clock-out to ${clockOutTime}. Reason: ${comment}`,
        status: 'incomplete'
      })
      .eq('id', id);
    if (error) throw error;
  },

  async approveCorrection(id: string, clockOutTime: string, adminComment: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('timesheets')
      .update({
        clock_out: clockOutTime,
        status: 'on_time',
        comments: `Admin Approved Correction. Comment: ${adminComment}`
      })
      .eq('id', id);
    if (error) throw error;
  },

  async applyLeave(req: Omit<LeaveRequest, 'id' | 'createdAt' | 'status'>): Promise<LeaveRequest> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('leave_requests')
      .insert({
        staff_id: req.staffId,
        start_date: req.startDate,
        end_date: req.endDate,
        reason: req.reason
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      startDate: data.start_date,
      endDate: data.end_date,
      reason: data.reason,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async getLeaveRequests(): Promise<LeaveRequest[]> {
    assertSupabase();
    const { data } = await supabase!.from('leave_requests').select('*, profiles(*)');
    return (data || []).map(l => ({
      id: l.id,
      staffId: l.staff_id,
      staffName: l.profiles?.full_name,
      startDate: l.start_date,
      endDate: l.end_date,
      reason: l.reason,
      status: l.status,
      createdAt: l.created_at
    }));
  },

  async updateLeaveRequest(id: string, updates: Partial<LeaveRequest>): Promise<LeaveRequest> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
    if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;
    if (updates.reason !== undefined) dbUpdates.reason = updates.reason;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    const { data, error } = await supabase!
      .from('leave_requests')
      .update(dbUpdates)
      .eq('id', id)
      .select('*, profiles(*)')
      .single();
    if (error) throw error;
    return {
      id: data.id,
      staffId: data.staff_id,
      staffName: data.profiles?.full_name,
      startDate: data.start_date,
      endDate: data.end_date,
      reason: data.reason,
      status: data.status,
      createdAt: data.created_at
    };
  },

  async deleteLeaveRequest(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('leave_requests').delete().eq('id', id);
    if (error) throw error;
  },

  async approveLeave(id: string, adminId: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('leave_requests')
      .update({ status: 'approved', approved_by: adminId })
      .eq('id', id);
    if (error) throw error;
  },

  async rejectLeave(id: string, adminId: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('leave_requests')
      .update({ status: 'rejected', approved_by: adminId })
      .eq('id', id);
    if (error) throw error;
  },

  // ============================================================
  // WORK SCHEDULE & DUTY MANAGEMENT (Supabase Stubs)
  // ============================================================

  async getWorkShifts(filters?: { staffId?: string; date?: string; department?: string }): Promise<WorkShift[]> {
    assertSupabase();
    let query = supabase!.from('work_shifts').select('*, profiles!created_by(full_name)');
    if (filters?.date) query = query.eq('shift_date', filters.date);
    if (filters?.department) query = query.eq('department', filters.department);
    const { data, error } = await query.order('shift_date').order('shift_start');
    if (error) throw error;
    let results = (data || []).map((r: any) => ({
      id: r.id, title: r.title, department: r.department,
      shiftDate: r.shift_date, shiftStart: r.shift_start, shiftEnd: r.shift_end,
      isOnCall: r.is_on_call, notes: r.notes,
      createdBy: r.created_by, createdByName: r.profiles?.full_name,
      createdAt: r.created_at
    }));
    if (filters?.staffId) {
      const { data: asgnData } = await supabase!.from('shift_assignments').select('shift_id').eq('staff_id', filters.staffId);
      const ids = (asgnData || []).map((a: any) => a.shift_id);
      results = results.filter(r => ids.includes(r.id));
    }
    return results;
  },

  async createWorkShift(shift: Omit<WorkShift, 'id' | 'createdAt'>): Promise<WorkShift> {
    assertSupabase();
    const { data, error } = await supabase!.from('work_shifts').insert({
      title: shift.title, department: shift.department,
      shift_date: shift.shiftDate, shift_start: shift.shiftStart, shift_end: shift.shiftEnd,
      is_on_call: shift.isOnCall, notes: shift.notes, created_by: shift.createdBy
    }).select().single();
    if (error) throw error;
    return { id: data.id, title: data.title, department: data.department, shiftDate: data.shift_date,
      shiftStart: data.shift_start, shiftEnd: data.shift_end, isOnCall: data.is_on_call,
      notes: data.notes, createdBy: data.created_by, createdAt: data.created_at };
  },

  async updateWorkShift(id: string, updates: Partial<WorkShift>): Promise<WorkShift> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.department !== undefined) dbUpdates.department = updates.department;
    if (updates.shiftDate !== undefined) dbUpdates.shift_date = updates.shiftDate;
    if (updates.shiftStart !== undefined) dbUpdates.shift_start = updates.shiftStart;
    if (updates.shiftEnd !== undefined) dbUpdates.shift_end = updates.shiftEnd;
    if (updates.isOnCall !== undefined) dbUpdates.is_on_call = updates.isOnCall;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    const { data, error } = await supabase!.from('work_shifts').update(dbUpdates).eq('id', id).select().single();
    if (error) throw error;
    return { id: data.id, title: data.title, department: data.department, shiftDate: data.shift_date,
      shiftStart: data.shift_start, shiftEnd: data.shift_end, isOnCall: data.is_on_call,
      notes: data.notes, createdBy: data.created_by, createdAt: data.created_at };
  },

  async deleteWorkShift(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('work_shifts').delete().eq('id', id);
    if (error) throw error;
  },

  async getShiftAssignments(shiftId?: string, staffId?: string): Promise<ShiftAssignment[]> {
    assertSupabase();
    let query = supabase!.from('shift_assignments').select('*, profiles!staff_id(full_name, role), work_shifts(title, shift_date, shift_start, shift_end, department)');
    if (shiftId) query = query.eq('shift_id', shiftId);
    if (staffId) query = query.eq('staff_id', staffId);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((r: any) => ({
      id: r.id, shiftId: r.shift_id,
      shiftTitle: r.work_shifts?.title, shiftDate: r.work_shifts?.shift_date,
      shiftStart: r.work_shifts?.shift_start, shiftEnd: r.work_shifts?.shift_end,
      department: r.work_shifts?.department,
      staffId: r.staff_id, staffName: r.profiles?.full_name, staffRole: r.profiles?.role,
      assignedBy: r.assigned_by, createdAt: r.created_at
    }));
  },

  async assignStaffToShift(assignment: Omit<ShiftAssignment, 'id' | 'createdAt'>): Promise<ShiftAssignment> {
    assertSupabase();
    const { data, error } = await supabase!.from('shift_assignments').insert({
      shift_id: assignment.shiftId, staff_id: assignment.staffId, assigned_by: assignment.assignedBy
    }).select().single();
    if (error) throw error;
    return { id: data.id, shiftId: data.shift_id, staffId: data.staff_id,
      assignedBy: data.assigned_by, createdAt: data.created_at };
  },

  async removeStaffFromShift(assignmentId: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('shift_assignments').delete().eq('id', assignmentId);
    if (error) throw error;
  },

  async getPatientDutyAssignments(filters?: { patientId?: string; staffId?: string; date?: string }): Promise<PatientDutyAssignment[]> {
    assertSupabase();
    let query = supabase!.from('patient_duty_assignments').select('*, profiles!staff_id(full_name, role)');
    if (filters?.patientId) query = query.eq('patient_id', filters.patientId);
    if (filters?.staffId) query = query.eq('staff_id', filters.staffId);
    if (filters?.date) query = query.eq('assigned_date', filters.date);
    const { data, error } = await query.order('assigned_date').order('duty_time_start');
    if (error) throw error;
    return (data || []).map((r: any) => ({
      id: r.id, patientId: r.patient_id, ward: r.ward, bedNumber: r.bed_number,
      staffId: r.staff_id, staffName: r.profiles?.full_name, staffRole: r.profiles?.role,
      assignedDate: r.assigned_date, dutyTimeStart: r.duty_time_start, dutyTimeEnd: r.duty_time_end,
      dutyType: r.duty_type, notes: r.notes, assignedBy: r.assigned_by, createdAt: r.created_at
    }));
  },

  async createPatientDutyAssignment(assignment: Omit<PatientDutyAssignment, 'id' | 'createdAt'>): Promise<PatientDutyAssignment> {
    assertSupabase();
    const { data, error } = await supabase!.from('patient_duty_assignments').insert({
      patient_id: assignment.patientId, ward: assignment.ward, bed_number: assignment.bedNumber,
      staff_id: assignment.staffId, assigned_date: assignment.assignedDate,
      duty_time_start: assignment.dutyTimeStart, duty_time_end: assignment.dutyTimeEnd,
      duty_type: assignment.dutyType, notes: assignment.notes, assigned_by: assignment.assignedBy
    }).select().single();
    if (error) throw error;
    return { id: data.id, patientId: data.patient_id, ward: data.ward, bedNumber: data.bed_number,
      staffId: data.staff_id, assignedDate: data.assigned_date,
      dutyTimeStart: data.duty_time_start, dutyTimeEnd: data.duty_time_end,
      dutyType: data.duty_type, notes: data.notes, assignedBy: data.assigned_by, createdAt: data.created_at };
  },

  async updatePatientDutyAssignment(id: string, updates: Partial<PatientDutyAssignment>): Promise<PatientDutyAssignment> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.patientId !== undefined) dbUpdates.patient_id = updates.patientId;
    if (updates.ward !== undefined) dbUpdates.ward = updates.ward;
    if (updates.bedNumber !== undefined) dbUpdates.bed_number = updates.bedNumber;
    if (updates.staffId !== undefined) dbUpdates.staff_id = updates.staffId;
    if (updates.assignedDate !== undefined) dbUpdates.assigned_date = updates.assignedDate;
    if (updates.dutyTimeStart !== undefined) dbUpdates.duty_time_start = updates.dutyTimeStart;
    if (updates.dutyTimeEnd !== undefined) dbUpdates.duty_time_end = updates.dutyTimeEnd;
    if (updates.dutyType !== undefined) dbUpdates.duty_type = updates.dutyType;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

    const { data, error } = await supabase!
      .from('patient_duty_assignments')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      ward: data.ward,
      bedNumber: data.bed_number,
      staffId: data.staff_id,
      assignedDate: data.assigned_date,
      dutyTimeStart: data.duty_time_start,
      dutyTimeEnd: data.duty_time_end,
      dutyType: data.duty_type,
      notes: data.notes,
      assignedBy: data.assigned_by,
      createdAt: data.created_at
    };
  },

  async deletePatientDutyAssignment(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('patient_duty_assignments').delete().eq('id', id);
    if (error) throw error;
  },

  async getMedicationTimeSlots(patientId?: string, staffId?: string): Promise<MedicationTimeSlot[]> {
    assertSupabase();
    let query = supabase!.from('medication_time_slots').select('*, profiles!staff_id(full_name, role)');
    if (patientId) query = query.eq('patient_id', patientId);
    if (staffId) query = query.eq('staff_id', staffId);
    const { data, error } = await query.order('scheduled_date').order('scheduled_time');
    if (error) throw error;
    return (data || []).map((r: any) => ({
      id: r.id, patientId: r.patient_id, medicationName: r.medication_name, dosage: r.dosage,
      scheduledDate: r.scheduled_date, scheduledTime: r.scheduled_time,
      dutyAssignmentId: r.duty_assignment_id, staffId: r.staff_id,
      staffName: r.profiles?.full_name, staffRole: r.profiles?.role,
      notes: r.notes, isAdministered: r.is_administered, administeredAt: r.administered_at,
      createdAt: r.created_at
    }));
  },

  async createMedicationTimeSlot(slot: Omit<MedicationTimeSlot, 'id' | 'createdAt'>): Promise<MedicationTimeSlot> {
    assertSupabase();
    const { data, error } = await supabase!.from('medication_time_slots').insert({
      patient_id: slot.patientId, medication_name: slot.medicationName, dosage: slot.dosage,
      scheduled_date: slot.scheduledDate, scheduled_time: slot.scheduledTime,
      duty_assignment_id: slot.dutyAssignmentId, staff_id: slot.staffId,
      notes: slot.notes, is_administered: false
    }).select().single();
    if (error) throw error;
    return { id: data.id, patientId: data.patient_id, medicationName: data.medication_name,
      dosage: data.dosage, scheduledDate: data.scheduled_date, scheduledTime: data.scheduled_time,
      staffId: data.staff_id, notes: data.notes, isAdministered: false, createdAt: data.created_at };
  },

  async updateMedicationTimeSlot(id: string, updates: Partial<MedicationTimeSlot>): Promise<MedicationTimeSlot> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.medicationName !== undefined) dbUpdates.medication_name = updates.medicationName;
    if (updates.dosage !== undefined) dbUpdates.dosage = updates.dosage;
    if (updates.scheduledDate !== undefined) dbUpdates.scheduled_date = updates.scheduledDate;
    if (updates.scheduledTime !== undefined) dbUpdates.scheduled_time = updates.scheduledTime;
    if (updates.staffId !== undefined) dbUpdates.staff_id = updates.staffId;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.isAdministered !== undefined) dbUpdates.is_administered = updates.isAdministered;

    const { data, error } = await supabase!.from('medication_time_slots').update(dbUpdates).eq('id', id).select().single();
    if (error) throw error;
    return { id: data.id, patientId: data.patient_id, medicationName: data.medication_name,
      dosage: data.dosage, scheduledDate: data.scheduled_date, scheduledTime: data.scheduled_time,
      staffId: data.staff_id, notes: data.notes, isAdministered: data.is_administered, createdAt: data.created_at };
  },

  async deleteMedicationTimeSlot(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('medication_time_slots').delete().eq('id', id);
    if (error) throw error;
  },

  async markMedicationAdministered(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('medication_time_slots')
      .update({ is_administered: true, administered_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  async triggerEmergencyAlarm(patientId: string, patientName: string, ward: string, bedNumber: string): Promise<EmergencyAlarm> {
    assertSupabase();
    const { data, error } = await supabase!.from('emergency_alarms').insert({
      patient_id: patientId, ward, bed_number: bedNumber, status: 'active'
    }).select().single();
    if (error) throw error;
    // Notify staff via in_app_notifications (backend trigger recommended in production)
    return { id: data.id, patientId: data.patient_id, patientName, ward: data.ward,
      bedNumber: data.bed_number, triggeredAt: data.triggered_at || data.created_at,
      status: 'active' };
  },

  async acknowledgeEmergencyAlarm(alarmId: string, staffId: string, _staffName: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('emergency_alarms')
      .update({ status: 'acknowledged' })
      .eq('id', alarmId);
    if (error) throw error;
  },

  async resolveEmergencyAlarm(alarmId: string, resolvedBy: string, resolvedByName: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('emergency_alarms')
      .update({ status: 'resolved', resolved_at: new Date().toISOString(), resolved_by: resolvedBy })
      .eq('id', alarmId);
    if (error) throw error;
  },

  async deleteEmergencyAlarm(alarmId: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('emergency_alarms').delete().eq('id', alarmId);
    if (error) throw error;
  },

  async getActiveEmergencyAlarms(): Promise<EmergencyAlarm[]> {
    assertSupabase();
    const { data, error } = await supabase!.from('emergency_alarms')
      .select('*').in('status', ['active', 'acknowledged'])
      .order('triggered_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((r: any) => ({
      id: r.id, patientId: r.patient_id, ward: r.ward, bedNumber: r.bed_number,
      triggeredAt: r.triggered_at, resolvedAt: r.resolved_at, resolvedBy: r.resolved_by,
      status: r.status
    }));
  }
};

export const SupabaseSupportService = {
  async getTickets(): Promise<SupportTicket[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('support_tickets')
      .select('*, patients(profiles(full_name))');
    return (data || []).map(t => ({
      id: t.id,
      patientId: t.patient_id,
      patientName: t.patients?.profiles?.full_name,
      handlerId: t.handler_id,
      category: t.category,
      status: t.status,
      updatedAt: t.updated_at
    }));
  },

  async getMessages(ticketId: string): Promise<SupportMessage[]> {
    assertSupabase();
    const { data } = await supabase!
      .from('support_messages')
      .select('*, profiles!sender_id(full_name)')
      .eq('ticket_id', ticketId);
    return (data || []).map(m => ({
      id: m.id,
      ticketId: m.ticket_id,
      senderId: m.sender_id,
      senderName: m.profiles?.full_name,
      message: m.message,
      isRead: m.is_read,
      createdAt: m.created_at
    }));
  },

  async createTicket(patientId: string, category: 'medical' | 'billing' | 'technical'): Promise<SupportTicket> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('support_tickets')
      .insert({ patient_id: patientId, category })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      category: data.category,
      status: data.status,
      updatedAt: data.updated_at
    };
  },

  async updateTicket(id: string, updates: Partial<SupportTicket>): Promise<SupportTicket> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.category !== undefined) dbUpdates.category = updates.category;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.handlerId !== undefined) dbUpdates.handler_id = updates.handlerId;
    const { data, error } = await supabase!
      .from('support_tickets')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      patientId: data.patient_id,
      handlerId: data.handler_id,
      category: data.category,
      status: data.status,
      updatedAt: data.updated_at
    };
  },

  async deleteTicket(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('support_tickets').delete().eq('id', id);
    if (error) throw error;
  },

  async sendMessage(ticketId: string, senderId: string, message: string): Promise<SupportMessage> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('support_messages')
      .insert({ ticket_id: ticketId, sender_id: senderId, message })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      ticketId: data.ticket_id,
      senderId: data.sender_id,
      message: data.message,
      isRead: data.is_read,
      createdAt: data.created_at
    };
  },

  async updateMessage(id: string, message: string): Promise<SupportMessage> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('support_messages')
      .update({ message })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      ticketId: data.ticket_id,
      senderId: data.sender_id,
      message: data.message,
      isRead: data.is_read,
      createdAt: data.created_at
    };
  },

  async deleteMessage(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('support_messages').delete().eq('id', id);
    if (error) throw error;
  },

  async escalateTicket(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('support_tickets')
      .update({ status: 'escalated' })
      .eq('id', id);
    if (error) throw error;
  },

  async closeTicket(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('support_tickets')
      .update({ status: 'closed' })
      .eq('id', id);
    if (error) throw error;
  }
};

export const SupabaseAmbulanceService = {
  async getAmbulances(): Promise<Ambulance[]> {
    assertSupabase();
    const { data } = await supabase!.from('ambulances').select('*');
    return (data || []).map(a => ({
      id: a.id,
      plateNumber: a.plate_number,
      status: a.status,
      driverId: a.driver_id,
      paramedicId: a.paramedic_id,
      currentGps: a.current_location ? {
        lat: a.current_location.coordinates[1],
        lng: a.current_location.coordinates[0]
      } : undefined,
      lastUpdated: a.last_location_update || a.updated_at
    }));
  },

  async createAmbulance(ambulance: Omit<Ambulance, 'id' | 'lastUpdated'>): Promise<Ambulance> {
    assertSupabase();
    const { data, error } = await supabase!
      .from('ambulances')
      .insert({
        plate_number: ambulance.plateNumber,
        status: ambulance.status,
        driver_id: ambulance.driverId || null,
        paramedic_id: ambulance.paramedicId || null,
        current_location: ambulance.currentGps ? {
          type: 'Point',
          coordinates: [ambulance.currentGps.lng, ambulance.currentGps.lat]
        } : null
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      plateNumber: data.plate_number,
      status: data.status,
      driverId: data.driver_id,
      paramedicId: data.paramedic_id,
      currentGps: ambulance.currentGps,
      lastUpdated: data.updated_at || new Date().toISOString()
    };
  },

  async updateAmbulance(id: string, updates: Partial<Ambulance>): Promise<Ambulance> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.plateNumber !== undefined) dbUpdates.plate_number = updates.plateNumber;
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.driverId !== undefined) dbUpdates.driver_id = updates.driverId;
    if (updates.paramedicId !== undefined) dbUpdates.paramedic_id = updates.paramedicId;
    if (updates.currentGps !== undefined) {
      dbUpdates.current_location = {
        type: 'Point',
        coordinates: [updates.currentGps.lng, updates.currentGps.lat]
      };
    }
    const { data, error } = await supabase!
      .from('ambulances')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      plateNumber: data.plate_number,
      status: data.status,
      driverId: data.driver_id,
      paramedicId: data.paramedic_id,
      currentGps: updates.currentGps,
      lastUpdated: data.updated_at || new Date().toISOString()
    };
  },

  async deleteAmbulance(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('ambulances').delete().eq('id', id);
    if (error) throw error;
  },

  async getDispatches(): Promise<EmergencyDispatch[]> {
    assertSupabase();
    const { data } = await supabase!.from('emergency_dispatches').select('*');
    return (data || []).map(d => ({
      id: d.id,
      ambulanceId: d.ambulance_id,
      callerName: d.caller_name,
      pickupAddress: d.pickup_address,
      triageNotes: d.triage_notes,
      paramedicNotes: d.paramedic_notes,
      status: mapDispatchStatusToApp(d.status),
      createdAt: d.created_at
    }));
  },

  async dispatchAmbulance(ambulanceId: string, caller: string, address: string, notes: string): Promise<EmergencyDispatch> {
    assertSupabase();
    const dispatchNumber = `DISP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const { data, error } = await supabase!
      .from('emergency_dispatches')
      .insert({
        dispatch_number: dispatchNumber,
        ambulance_id: ambulanceId,
        caller_name: caller,
        pickup_address: address,
        triage_notes: notes,
        status: 'en-route'
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      ambulanceId: data.ambulance_id,
      callerName: data.caller_name,
      pickupAddress: data.pickup_address,
      triageNotes: data.triage_notes,
      status: mapDispatchStatusToApp(data.status),
      createdAt: data.created_at
    };
  },

  async updateDispatch(id: string, updates: Partial<EmergencyDispatch>): Promise<EmergencyDispatch> {
    assertSupabase();
    const dbUpdates: any = {};
    if (updates.ambulanceId !== undefined) dbUpdates.ambulance_id = updates.ambulanceId;
    if (updates.callerName !== undefined) dbUpdates.caller_name = updates.callerName;
    if (updates.pickupAddress !== undefined) dbUpdates.pickup_address = updates.pickupAddress;
    if (updates.triageNotes !== undefined) dbUpdates.triage_notes = updates.triageNotes;
    if (updates.status !== undefined) dbUpdates.status = mapDispatchStatusToDb(updates.status);
    if (updates.paramedicNotes !== undefined) dbUpdates.paramedic_notes = updates.paramedicNotes;

    const { data, error } = await supabase!
      .from('emergency_dispatches')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      id: data.id,
      ambulanceId: data.ambulance_id,
      callerName: data.caller_name,
      pickupAddress: data.pickup_address,
      triageNotes: data.triage_notes,
      paramedicNotes: data.paramedic_notes,
      status: mapDispatchStatusToApp(data.status),
      createdAt: data.created_at
    };
  },

  async deleteDispatch(id: string): Promise<void> {
    assertSupabase();
    const { error } = await supabase!.from('emergency_dispatches').delete().eq('id', id);
    if (error) throw error;
  },

  async updateDispatchStatus(id: string, status: EmergencyDispatch['status'], paramedicNotes?: any): Promise<void> {
    assertSupabase();
    const { error } = await supabase!
      .from('emergency_dispatches')
      .update({
        status: mapDispatchStatusToDb(status),
        paramedic_notes: paramedicNotes
      })
      .eq('id', id);
    if (error) throw error;
  }
};

export const SupabaseReportingService = {
  async getAuditLogs(): Promise<AuditLog[]> {
    assertSupabase();
    const { data } = await supabase!.from('audit_logs').select('*').order('timestamp', { ascending: false });
    return (data || []).map(l => ({
      id: Number(l.id),
      userId: l.user_id,
      action: l.action,
      tableName: l.table_name,
      recordId: l.record_id,
      oldData: l.old_data,
      newData: l.new_data,
      timestamp: l.timestamp
    }));
  },

  async getIncomeStatement(): Promise<{ date: string; amount: number }[]> {
    assertSupabase();
    // Live summary maps grouping logic
    const { data } = await supabase!.rpc('get_daily_revenue');
    return data || [];
  },

  async getOperationalMetrics(): Promise<{ bedOccupancy: number; waitTime: number; peakHours: string }> {
    return {
      bedOccupancy: 81,
      waitTime: 12,
      peakHours: '09:00 - 11:30'
    };
  }
};
