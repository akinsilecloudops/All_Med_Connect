// MODINSClinic Common API Service Definitions & Client Factory

// Roles Definition
export type UserRole =
  | 'Admin'
  | 'Doctor'
  | 'Nurse'
  | 'Lab Tech'
  | 'Pharmacist'
  | 'Bursar'
  | 'HR'
  | 'Support'
  | 'Patient'
  | 'Auditor'
  | 'Dispatcher'
  | 'Registrar'
  | (string & {});

export interface CustomRole {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
}

export interface RolePermission {
  role: string;
  permission: string;
  enabled: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  department?: string;
  phone?: string;
  avatarUrl?: string;
  isApproved?: boolean;
  createdAt?: string;
}

export interface InAppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PatientProfile extends UserProfile {
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  genotype?: string;
  allergies?: string[];
  address?: string;
  lga?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelationship?: string;
  ussdPin?: string;
  telemedicineConsent: boolean;
  consentDate?: string;
}

export interface AIClerkingRecord {
  id: string;
  patientId: string;
  patientName?: string;
  channel: 'web' | 'ussd' | 'clinician';
  chiefComplaint: string;
  symptomDuration: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical';
  associatedSymptoms: string[];
  medicalHistoryNotes?: string;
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
  status: 'submitted' | 'imported_to_soap' | 'reviewed';
  createdAt: string;
}

export interface ClinicalRecord {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  recordType: 'consultation' | 'vitals' | 'soap_note' | 'discharge';
  vitals?: {
    bp: string;
    hr: number;
    temp: number;
    weight: number;
    rr: number;
  };
  diagnosis?: string;
  treatmentPlan?: string;
  soapNotes?: {
    subjective: string;
    objective: string;
    assessment: string;
    plan: string;
  };
  createdAt: string;
}

export interface DiagnosticRequest {
  id: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  testType: 'lab' | 'xray';
  testName: string;
  clinicalNotes?: string;
  estimatedCost: number;
  finalCost: number;
  labTechId?: string;
  status: 'pending' | 'pricing' | 'completed' | 'billing_approved';
  resultsData?: string;
  attachmentUrl?: string;
  isAbnormal?: boolean;
  isLocked: boolean;
  createdAt: string;
  specimen?: string;
  moiDate?: string;
  labNo?: string;
  dateReceived?: string;
  dateDispatched?: string;
  technologistName?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  batchNumber?: string;
  expiryDate?: string;
  stockLevel: number;
  reorderThreshold: number;
  unitPrice: number;
  category: 'tablet' | 'syrup' | 'consumable' | 'equipment';
  updatedAt: string;
}

export interface PurchaseOrder {
  id: string;
  vendorName: string;
  items: Array<{ itemId: string; name: string; quantity: number; unitCost: number }>;
  totalCost: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'received';
  createdBy: string;
  createdByName?: string;
  approvedBy?: string;
  createdAt: string;
}

export interface BillingDossier {
  id: string;
  patientId: string;
  patientName?: string;
  totalAmount: number;
  insuranceProvider?: string;
  insuranceClaimStatus?: 'none' | 'submitted' | 'approved' | 'rejected';
  status: 'pending' | 'approved' | 'paid';
  items: BillingItem[];
  createdAt: string;
}

export interface BillingItem {
  id: string;
  dossierId: string;
  itemType: 'consultation' | 'lab' | 'pharmacy' | 'ward';
  referenceId: string;
  description: string;
  cost: number;
  createdAt: string;
}

export interface Invoice {
  amount: number;
  id: string;
  dossierId: string;
  patientId: string;
  patientName?: string;
  paymentLink?: string;
  dueDate: string;
  status: 'unpaid' | 'paid' | 'partially_paid';
  createdAt: string;
}

export interface Timesheet {
  id: string;
  staffId: string;
  staffName?: string;
  clockIn: string;
  clockOut?: string;
  status: 'on_time' | 'late' | 'early_departure' | 'absent' | 'overtime' | 'incomplete';
  gpsCoords?: { lat: number; lng: number; accuracy?: number };
  comments?: string;
  createdAt: string;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName?: string;
  startDate: string;
  endDate: string;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  patientId: string;
  patientName?: string;
  handlerId?: string;
  handlerName?: string;
  category: 'medical' | 'billing' | 'technical';
  status: 'open' | 'escalated' | 'closed';
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName?: string;
  message: string;
  attachments?: string[];
  isRead: boolean;
  createdAt: string;
}

export interface Ambulance {
  id: string;
  plateNumber: string;
  status: 'available' | 'dispatched' | 'maintenance';
  driverId?: string;
  paramedicId?: string;
  currentGps?: { lat: number; lng: number };
  lastUpdated: string;
}

export interface EmergencyDispatch {
  id: string;
  ambulanceId: string;
  plateNumber?: string;
  callerName?: string;
  pickupAddress: string;
  triageNotes?: string;
  paramedicNotes?: {
    vitals?: { bp: string; hr: number; temp: number };
    interventions?: string;
  };
  status: 'en-route' | 'arrived-at-scene' | 'transporting' | 'completed';
  createdAt: string;
}

export interface AuditLog {
  id: number;
  userId?: string;
  userEmail?: string;
  action: string;
  tableName: string;
  recordId?: string;
  oldData?: any;
  newData?: any;
  timestamp: string;
}

export interface Appointment {
  id: string;
  appointmentNumber: string;
  patientId: string;
  patientName?: string;
  doctorId: string;
  doctorName?: string;
  scheduledAt: string;
  durationMinutes: number;
  type: 'in-person' | 'virtual';
  status: 'pending' | 'scheduled' | 'waiting_room' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';
  reason?: string;
  notes?: string;
  videoRoomUrl?: string;
  prepaid?: boolean;
  prepaymentAmount?: number;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  completedAt?: string;
  createdAt?: string;
}

// -------------------------------------------------------------
// MEDICAL SHEET DATA STRUCTURES
// -------------------------------------------------------------
export interface SurgicalConsent {
  id: string;
  patientId: string;
  patientName?: string;
  operationName: string;
  anestheticType?: string;
  discretionAgreement?: boolean;
  consenterName?: string;
  consenterSignature?: string;
  relationshipToPatient?: string;
  consenterAddress?: string;
  consentDate?: string;
  witnessName?: string;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
}

export interface ContinuationNote {
  id: string;
  patientId: string;
  patientName?: string;
  noteText: string;
  recordedBy: string;
  recordedByName?: string;
  noteDate: string;
  createdAt: string;
}

export interface PatientObservation {
  id: string;
  patientId: string;
  patientName?: string;
  recordedAt: string;
  bloodPressure?: string;
  temperature?: number;
  pulse?: number;
  respiratoryRate?: number;
  fluidIntakeMouth?: string;
  fluidIntakeIv?: string;
  fluidOutputUrine?: string;
  fluidOutputOther?: string;
  drugs?: string;
  patientCondition?: string;
  recordedBy: string;
  recordedByName?: string;
  createdAt: string;
}

// -------------------------------------------------------------
// WORK SCHEDULE & DUTY MANAGEMENT
// -------------------------------------------------------------

export interface WorkShift {
  id: string;
  title: string;
  department: string;
  shiftDate: string; // YYYY-MM-DD
  shiftStart: string; // HH:MM
  shiftEnd: string;   // HH:MM
  isOnCall: boolean;
  notes?: string;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
}

export interface ShiftAssignment {
  id: string;
  shiftId: string;
  shiftTitle?: string;
  shiftDate?: string;
  shiftStart?: string;
  shiftEnd?: string;
  department?: string;
  staffId: string;
  staffName?: string;
  staffRole?: string;
  assignedBy: string;
  assignedByName?: string;
  createdAt: string;
}

export interface PatientDutyAssignment {
  id: string;
  patientId: string;
  patientName?: string;
  ward: string;          // free-text: e.g. "Ward A"
  bedNumber: string;     // free-text: e.g. "Bed 12"
  staffId: string;
  staffName?: string;
  staffRole?: string;
  assignedDate: string;  // YYYY-MM-DD
  dutyTimeStart: string; // HH:MM
  dutyTimeEnd: string;   // HH:MM
  dutyType: 'medication' | 'treatment' | 'observation' | 'general';
  notes?: string;
  assignedBy: string;
  assignedByName?: string;
  createdAt: string;
}

export interface MedicationTimeSlot {
  id: string;
  patientId: string;
  patientName?: string;
  medicationName: string;
  dosage: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  dutyAssignmentId?: string;
  staffId?: string;
  staffName?: string;
  staffRole?: string;
  notes?: string;
  isAdministered: boolean;
  administeredAt?: string;
  createdAt: string;
}

export interface EmergencyAlarm {
  id: string;
  patientId: string;
  patientName?: string;
  ward: string;
  bedNumber: string;
  triggeredAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolvedByName?: string;
  status: 'active' | 'acknowledged' | 'resolved';
  notifiedStaff?: string[]; // array of staff IDs notified
}

// -------------------------------------------------------------
// CORE SERVICE INTERFACES
// -------------------------------------------------------------
export interface SignInResult {
  user: UserProfile;
  mfaRequired: boolean;
}

export interface IAuthService {
  getCurrentUser(): Promise<UserProfile | null>;
  switchUser(role: UserRole): Promise<UserProfile>;
  getProfiles(): Promise<UserProfile[]>;
  createProfile(profile: Omit<UserProfile, 'id'> & {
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
  }): Promise<UserProfile>;
  updateProfile(id: string, updates: Partial<UserProfile> & {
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
  }): Promise<UserProfile>;
  deleteProfile(id: string): Promise<void>;
  getCustomRoles(): Promise<CustomRole[]>;
  createCustomRole(name: string, description?: string): Promise<CustomRole>;
  updateCustomRole(id: string, updates: Partial<CustomRole>): Promise<CustomRole>;
  deleteCustomRole(name: string): Promise<void>;
  getRolePermissions(role: string): Promise<string[]>;
  updateRolePermissions(role: string, permissions: string[]): Promise<void>;
  checkPermission(role: string, permission: string): Promise<boolean>;
  changePassword(oldPassword: string, newPassword: string): Promise<void>;
  updateMfaStatus(enabled: boolean): Promise<void>;
  uploadAvatar(userId: string, file: File): Promise<string>;
  signIn(email: string, password: string): Promise<SignInResult>;
  verifyMfaCode(email: string, code: string): Promise<UserProfile>;
  signOut(): Promise<void>;
  signUp(email: string, password: string, metadata: {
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
  }): Promise<UserProfile>;
  getNotifications(userId: string): Promise<InAppNotification[]>;
  markNotificationAsRead(id: string): Promise<void>;
  deleteNotification(id: string): Promise<void>;
  createInAppNotification(userId: string, title: string, message: string): Promise<InAppNotification>;
}

export interface IClinicalService {
  getPatients(): Promise<PatientProfile[]>;
  getPatientById(id: string): Promise<PatientProfile | null>;
  updatePatientBiodata(patientId: string, updates: Partial<PatientProfile>): Promise<PatientProfile>;
  savePatientConsent(id: string): Promise<void>;
  getRecordsByPatient(patientId: string): Promise<ClinicalRecord[]>;
  createClinicalRecord(record: Omit<ClinicalRecord, 'id' | 'createdAt'>): Promise<ClinicalRecord>;
  updateClinicalRecord(id: string, updates: Partial<ClinicalRecord>): Promise<ClinicalRecord>;
  deleteClinicalRecord(id: string): Promise<void>;
  createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest>;

  // AI Clerking & Triage Intake Methods
  getAIClerkingRecords(patientId?: string): Promise<AIClerkingRecord[]>;
  createAIClerkingRecord(record: Omit<AIClerkingRecord, 'id' | 'createdAt' | 'status'>): Promise<AIClerkingRecord>;
  updateAIClerkingRecord(id: string, updates: Partial<AIClerkingRecord>): Promise<AIClerkingRecord>;
  deleteAIClerkingRecord(id: string): Promise<void>;
  markAIClerkingImported(id: string): Promise<void>;

  // New Digitalized Sheet Methods
  getSurgicalConsents(patientId: string): Promise<SurgicalConsent[]>;
  createSurgicalConsent(consent: Omit<SurgicalConsent, 'id' | 'createdAt'>): Promise<SurgicalConsent>;
  updateSurgicalConsent(id: string, updates: Partial<SurgicalConsent>): Promise<SurgicalConsent>;
  deleteSurgicalConsent(id: string): Promise<void>;
  signSurgicalConsent(id: string, signatureData: {
    consenterName: string;
    consenterSignature: string;
    relationshipToPatient: string;
    consenterAddress?: string;
    witnessName?: string;
    discretionAgreement: boolean;
  }): Promise<SurgicalConsent>;
  getContinuationNotes(patientId: string): Promise<ContinuationNote[]>;
  createContinuationNote(note: Omit<ContinuationNote, 'id' | 'createdAt'>): Promise<ContinuationNote>;
  updateContinuationNote(id: string, updates: Partial<ContinuationNote>): Promise<ContinuationNote>;
  deleteContinuationNote(id: string): Promise<void>;
  getPatientObservations(patientId: string): Promise<PatientObservation[]>;
  createPatientObservation(obs: Omit<PatientObservation, 'id' | 'createdAt'>): Promise<PatientObservation>;
  updatePatientObservation(id: string, updates: Partial<PatientObservation>): Promise<PatientObservation>;
  deletePatientObservation(id: string): Promise<void>;

  // Telemedicine & Appointment Methods
  getAppointments(patientId?: string, doctorId?: string): Promise<Appointment[]>;
  createAppointment(appointment: Omit<Appointment, 'id' | 'appointmentNumber' | 'createdAt'>): Promise<Appointment>;
  updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment>;
  cancelAppointment(id: string, reason: string, cancelledBy: string): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;
}

export interface IDiagnosticsService {
  getPendingRequests(): Promise<DiagnosticRequest[]>;
  getRequestsByPatient(patientId: string): Promise<DiagnosticRequest[]>;
  createDiagnosticRequest(req: Omit<DiagnosticRequest, 'id' | 'createdAt' | 'status' | 'isLocked' | 'finalCost'>): Promise<DiagnosticRequest>;
  updateDiagnosticRequest(id: string, updates: Partial<DiagnosticRequest>): Promise<DiagnosticRequest>;
  deleteDiagnosticRequest(id: string): Promise<void>;
  updatePricing(id: string, cost: number): Promise<void>;
  uploadResults(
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
  ): Promise<void>;
}

export interface IInventoryService {
  getItems(): Promise<InventoryItem[]>;
  createItem(item: Omit<InventoryItem, 'id' | 'updatedAt'>): Promise<InventoryItem>;
  updateItem(id: string, updates: Partial<InventoryItem>): Promise<void>;
  deleteItem(id: string): Promise<void>;
  createPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'createdAt' | 'status'>): Promise<PurchaseOrder>;
  getPurchaseOrders(): Promise<PurchaseOrder[]>;
  updatePurchaseOrder(id: string, updates: Partial<PurchaseOrder>): Promise<PurchaseOrder>;
  deletePurchaseOrder(id: string): Promise<void>;
  approvePurchaseOrder(id: string, adminId: string): Promise<void>;
  receivePurchaseOrder(id: string): Promise<void>;
}

export interface IBillingService {
  getPendingDossiers(): Promise<BillingDossier[]>;
  getDossierById(id: string): Promise<BillingDossier | null>;
  createDossier(dossier: {
    patientId: string;
    patientName?: string;
    insuranceProvider?: string;
    items?: Omit<BillingItem, 'id' | 'dossierId' | 'createdAt'>[];
  }): Promise<BillingDossier>;
  updateDossier(id: string, updates: Partial<BillingDossier>): Promise<BillingDossier>;
  deleteDossier(id: string): Promise<void>;
  addBillingItem(dossierId: string, item: Omit<BillingItem, 'id' | 'dossierId' | 'createdAt'>): Promise<BillingDossier>;
  updateBillingItem(dossierId: string, itemId: string, updates: Partial<BillingItem>): Promise<BillingDossier>;
  deleteBillingItem(dossierId: string, itemId: string): Promise<BillingDossier>;
  approveDossier(id: string): Promise<void>;
  getInvoices(patientId?: string): Promise<Invoice[]>;
  createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt'>): Promise<Invoice>;
  updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice>;
  deleteInvoice(id: string): Promise<void>;
  payInvoice(id: string, method: string): Promise<void>;
}

export interface IHRService {
  clockIn(staffId: string, gps: { lat: number; lng: number }): Promise<Timesheet>;
  clockOut(id: string): Promise<Timesheet>;
  getTimesheets(): Promise<Timesheet[]>;
  createTimesheet(entry: Omit<Timesheet, 'id' | 'createdAt'>): Promise<Timesheet>;
  updateTimesheet(id: string, updates: Partial<Timesheet>): Promise<Timesheet>;
  deleteTimesheet(id: string): Promise<void>;
  requestCorrection(id: string, clockOutTime: string, comment: string): Promise<void>;
  approveCorrection(id: string, clockOutTime: string, adminComment: string): Promise<void>;
  applyLeave(req: Omit<LeaveRequest, 'id' | 'createdAt' | 'status'>): Promise<LeaveRequest>;
  getLeaveRequests(): Promise<LeaveRequest[]>;
  updateLeaveRequest(id: string, updates: Partial<LeaveRequest>): Promise<LeaveRequest>;
  deleteLeaveRequest(id: string): Promise<void>;
  approveLeave(id: string, adminId: string): Promise<void>;
  rejectLeave(id: string, adminId: string): Promise<void>;

  // Work Schedule & Duty Management
  getWorkShifts(filters?: { staffId?: string; date?: string; department?: string }): Promise<WorkShift[]>;
  createWorkShift(shift: Omit<WorkShift, 'id' | 'createdAt'>): Promise<WorkShift>;
  updateWorkShift(id: string, updates: Partial<WorkShift>): Promise<WorkShift>;
  deleteWorkShift(id: string): Promise<void>;
  getShiftAssignments(shiftId?: string, staffId?: string): Promise<ShiftAssignment[]>;
  assignStaffToShift(assignment: Omit<ShiftAssignment, 'id' | 'createdAt'>): Promise<ShiftAssignment>;
  removeStaffFromShift(assignmentId: string): Promise<void>;
  getPatientDutyAssignments(filters?: { patientId?: string; staffId?: string; date?: string }): Promise<PatientDutyAssignment[]>;
  createPatientDutyAssignment(assignment: Omit<PatientDutyAssignment, 'id' | 'createdAt'>): Promise<PatientDutyAssignment>;
  updatePatientDutyAssignment(id: string, updates: Partial<PatientDutyAssignment>): Promise<PatientDutyAssignment>;
  deletePatientDutyAssignment(id: string): Promise<void>;
  getMedicationTimeSlots(patientId?: string, staffId?: string): Promise<MedicationTimeSlot[]>;
  createMedicationTimeSlot(slot: Omit<MedicationTimeSlot, 'id' | 'createdAt'>): Promise<MedicationTimeSlot>;
  updateMedicationTimeSlot(id: string, updates: Partial<MedicationTimeSlot>): Promise<MedicationTimeSlot>;
  deleteMedicationTimeSlot(id: string): Promise<void>;
  markMedicationAdministered(id: string): Promise<void>;
  triggerEmergencyAlarm(patientId: string, patientName: string, ward: string, bedNumber: string): Promise<EmergencyAlarm>;
  acknowledgeEmergencyAlarm(alarmId: string, staffId: string, staffName: string): Promise<void>;
  resolveEmergencyAlarm(alarmId: string, resolvedBy: string, resolvedByName: string): Promise<void>;
  deleteEmergencyAlarm(alarmId: string): Promise<void>;
  getActiveEmergencyAlarms(): Promise<EmergencyAlarm[]>;
}


export interface ISupportService {
  getTickets(): Promise<SupportTicket[]>;
  getMessages(ticketId: string): Promise<SupportMessage[]>;
  createTicket(patientId: string, category: 'medical' | 'billing' | 'technical'): Promise<SupportTicket>;
  updateTicket(id: string, updates: Partial<SupportTicket>): Promise<SupportTicket>;
  deleteTicket(id: string): Promise<void>;
  sendMessage(ticketId: string, senderId: string, message: string): Promise<SupportMessage>;
  updateMessage(id: string, message: string): Promise<SupportMessage>;
  deleteMessage(id: string): Promise<void>;
  escalateTicket(id: string): Promise<void>;
  closeTicket(id: string): Promise<void>;
}

export interface IAmbulanceService {
  getAmbulances(): Promise<Ambulance[]>;
  createAmbulance(ambulance: Omit<Ambulance, 'id' | 'lastUpdated'>): Promise<Ambulance>;
  updateAmbulance(id: string, updates: Partial<Ambulance>): Promise<Ambulance>;
  deleteAmbulance(id: string): Promise<void>;
  getDispatches(): Promise<EmergencyDispatch[]>;
  dispatchAmbulance(ambulanceId: string, caller: string, address: string, notes: string): Promise<EmergencyDispatch>;
  updateDispatch(id: string, updates: Partial<EmergencyDispatch>): Promise<EmergencyDispatch>;
  deleteDispatch(id: string): Promise<void>;
  updateDispatchStatus(id: string, status: EmergencyDispatch['status'], paramedicNotes?: any): Promise<void>;
}

export interface IReportingService {
  getAuditLogs(): Promise<AuditLog[]>;
  getIncomeStatement(): Promise<{ date: string; amount: number }[]>;
  getOperationalMetrics(): Promise<{ bedOccupancy: number; waitTime: number; peakHours: string }>;
}

// -------------------------------------------------------------
// CLIENT FACTORY ROUTING
// -------------------------------------------------------------
export type DataSourceType = 'mock' | 'live';

export function getDataSource(): DataSourceType {
  if (typeof window === 'undefined') return 'mock';
  const val = localStorage.getItem('modinsclinic_datasource');
  return (val as DataSourceType) || 'mock';
}

export function setDataSource(source: DataSourceType) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('modinsclinic_datasource', source);
    window.location.reload();
  }
}
