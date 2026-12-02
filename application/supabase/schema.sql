-- MODINSClinic Core Database Schema
-- Version: 2.0
-- Date: June 17, 2026

-- Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- For geofencing calculations
CREATE EXTENSION IF NOT EXISTS "pg_cron"; -- For scheduled jobs (notifications, reminders)

-- ============================================================================
-- 1. ENUMS & CUSTOM TYPES
-- ============================================================================

CREATE TYPE user_role AS ENUM (
  'SystemAdmin',
  'HospitalOwner',
  'Doctor',
  'Nurse',
  'LabTech',
  'Radiologist',
  'Pharmacist',
  'StoreManager',
  'Bursar',
  'Accountant',
  'HRManager',
  'DepartmentHead',
  'SupportHandler',
  'TelemedicineCoordinator',
  'AmbulanceDispatcher',
  'Paramedic',
  'FinancialAuditor',
  'Patient',
  'Registrar'
);

CREATE TYPE appointment_type AS ENUM ('in-person', 'virtual');
CREATE TYPE appointment_status AS ENUM ('scheduled', 'waiting_room', 'in-progress', 'completed', 'cancelled', 'no-show');
CREATE TYPE consultation_type AS ENUM ('in-person', 'virtual');
CREATE TYPE telemedicine_status AS ENUM ('scheduled', 'waiting', 'in-call', 'completed', 'cancelled');
CREATE TYPE diagnostic_status AS ENUM ('pending', 'in-progress', 'pricing', 'completed', 'billing_approved', 'released');
CREATE TYPE inventory_category AS ENUM ('pharmaceutical', 'consumable', 'equipment', 'surgical');
CREATE TYPE po_status AS ENUM ('draft', 'pending_approval', 'approved', 'sent_to_vendor', 'partially_received', 'completed', 'cancelled');
CREATE TYPE billing_status AS ENUM ('pending', 'approved', 'invoiced', 'partially_paid', 'paid', 'cancelled', 'credit');
CREATE TYPE payment_method AS ENUM ('cash', 'card', 'mobile_money', 'insurance', 'credit', 'bank_transfer');
CREATE TYPE insurance_claim_status AS ENUM ('none', 'draft', 'submitted', 'under_review', 'approved', 'rejected', 'paid');
CREATE TYPE credit_status AS ENUM ('active', 'suspended', 'blocked');
CREATE TYPE support_category AS ENUM ('medical_query', 'billing_admin', 'technical_issue', 'emergency');
CREATE TYPE support_status AS ENUM ('open', 'in-progress', 'escalated', 'waiting_patient', 'closed');
CREATE TYPE attendance_status AS ENUM ('on_time', 'late', 'early_departure', 'absent', 'overtime', 'incomplete', 'off_site');
CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE ambulance_status AS ENUM ('available', 'dispatched', 'en-route', 'on-scene', 'transporting', 'maintenance', 'offline');
CREATE TYPE dispatch_status AS ENUM ('pending', 'assigned', 'en-route', 'arrived-scene', 'transporting', 'delivered', 'completed');
CREATE TYPE notification_type AS ENUM ('appointment_reminder', 'medication_reminder', 'payment_due', 'test_result_ready', 'new_message', 'system_alert', 'inventory_alert');
CREATE TYPE notification_channel AS ENUM ('push', 'email', 'sms', 'in_app');
CREATE TYPE module_name AS ENUM (
  'patient_management',
  'clinical_workflow',
  'telemedicine',
  'diagnostics',
  'pharmacy',
  'inventory',
  'procurement',
  'billing',
  'insurance',
  'credit_management',
  'ambulance',
  'ai_clerking',
  'ussd_portal',
  'support_centre',
  'hr_attendance',
  'reporting'
);

-- ============================================================================
-- 2. CORE PROFILES & AUTHENTICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Patient',
  department TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS custom_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_name TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  permission_value BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(role_name, permission_key)
);

CREATE TABLE IF NOT EXISTS in_app_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS modules_enabled (
  id SERIAL PRIMARY KEY,
  module_name module_name UNIQUE NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hospital_settings (
  id SERIAL PRIMARY KEY,
  hospital_name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  gps_coords GEOGRAPHY(POINT), -- For geofencing
  geofence_radius_meters INTEGER DEFAULT 100,
  timezone TEXT DEFAULT 'UTC',
  currency TEXT DEFAULT 'USD',
  emergency_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. PATIENTS PORTAL
-- ============================================================================

CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  dob DATE,
  gender TEXT,
  blood_group TEXT,
  genotype TEXT,
  allergies TEXT[],
  chronic_conditions TEXT[],
  address TEXT,
  lga TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  postal_code TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  emergency_contact_relationship TEXT,
  ussd_pin VARCHAR(10) DEFAULT '1234',
  ussd_pin_hash TEXT,
  preferred_language VARCHAR(10) DEFAULT 'en', -- 'en' (English) | 'yo' (Yorùbá) | 'ha' (Hausa) | 'ig' (Igbo)
  ussd_failed_attempts INTEGER NOT NULL DEFAULT 0,
  ussd_locked_until TIMESTAMP WITH TIME ZONE,
  onboarded_via TEXT DEFAULT 'web', -- 'web' | 'ussd' | 'staff'
  telemedicine_consent BOOLEAN NOT NULL DEFAULT FALSE,
  consent_date TIMESTAMP WITH TIME ZONE,
  consent_ip_address INET,
  notification_preferences JSONB DEFAULT '{"push": true, "email": true, "sms": false}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_insurance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  provider_name TEXT NOT NULL,
  policy_number TEXT NOT NULL,
  group_number TEXT,
  coverage_type TEXT, -- 'individual', 'family', 'corporate'
  start_date DATE,
  end_date DATE,
  is_primary BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_credit_accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  credit_limit NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  current_balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status credit_status NOT NULL DEFAULT 'active',
  approved_by UUID REFERENCES profiles(id),
  approval_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. CLINICAL/EHR MODULE
-- ============================================================================

CREATE TABLE IF NOT EXISTS clinical_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES profiles(id),
  record_type TEXT NOT NULL, -- 'consultation', 'vitals', 'soap_note', 'discharge', 'progress_note'
  vitals JSONB, -- {bp_systolic, bp_diastolic, heart_rate, temperature, weight, height, bmi, respiratory_rate, oxygen_saturation}
  chief_complaint TEXT,
  diagnosis TEXT[],
  icd_codes TEXT[], -- ICD-10 codes
  treatment_plan TEXT,
  soap_notes JSONB, -- {subjective, objective, assessment, plan}
  ai_summary TEXT,
  attachments TEXT[], -- URLs to files
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinical_record_id UUID REFERENCES clinical_records(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  doctor_id UUID NOT NULL REFERENCES profiles(id),
  medications JSONB NOT NULL, -- Array of {drug_id, drug_name, dosage, frequency, duration_days, instructions, refills}
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'dispensed', 'cancelled'
  pharmacy_notes TEXT,
  dispensed_at TIMESTAMP WITH TIME ZONE,
  dispensed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS medication_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  medication_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL, -- 'once_daily', 'twice_daily', 'every_8_hours', etc.
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  reminder_times TIME[], -- Array of times for push notifications
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 5. TELEMEDICINE MODULE
-- ============================================================================

CREATE TABLE IF NOT EXISTS telemedicine_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL, -- References appointments
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES profiles(id),
  video_room_id TEXT UNIQUE NOT NULL,
  video_provider TEXT DEFAULT 'daily', -- 'daily', 'twilio', 'agora'
  status telemedicine_status NOT NULL DEFAULT 'scheduled',
  joined_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER,
  recording_url TEXT,
  recording_consent BOOLEAN DEFAULT FALSE,
  quality_metrics JSONB, -- {avg_bitrate, packet_loss, jitter}
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS telemedicine_consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  consent_text TEXT NOT NULL,
  signature_data TEXT, -- Base64 encoded signature or digital signature hash
  ip_address INET,
  user_agent TEXT,
  signed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 6. DIAGNOSTICS (LAB & RADIOLOGY)
-- ============================================================================

CREATE TABLE IF NOT EXISTS diagnostic_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES profiles(id),
  test_type TEXT NOT NULL, -- 'lab', 'xray', 'mri', 'ultrasound', 'ct_scan'
  test_name TEXT NOT NULL,
  test_code TEXT, -- LOINC or internal code
  clinical_notes TEXT,
  priority TEXT DEFAULT 'routine', -- 'routine', 'urgent', 'stat'
  estimated_cost NUMERIC(12,2) DEFAULT 0.00,
  final_cost NUMERIC(12,2),
  lab_tech_id UUID REFERENCES profiles(id),
  radiologist_id UUID REFERENCES profiles(id),
  status diagnostic_status NOT NULL DEFAULT 'pending',
  results_data JSONB, -- Structured results {parameter, value, unit, reference_range}
  results_text TEXT, -- Free text results
  attachment_urls TEXT[], -- Result PDFs, Images
  is_abnormal BOOLEAN DEFAULT FALSE,
  abnormal_flags TEXT[], -- Which parameters are abnormal
  is_locked BOOLEAN NOT NULL DEFAULT TRUE, -- Locked until Bursar approves
  released_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lab_reference_ranges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_code TEXT NOT NULL,
  parameter TEXT NOT NULL,
  min_value NUMERIC,
  max_value NUMERIC,
  unit TEXT,
  age_min INTEGER, -- in years
  age_max INTEGER,
  gender TEXT, -- 'male', 'female', 'all'
  UNIQUE(test_code, parameter, age_min, age_max, gender)
);

-- ============================================================================
-- 7. PHARMACY, INVENTORY & PROCUREMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  barcode TEXT,
  category inventory_category NOT NULL,
  subcategory TEXT,
  description TEXT,
  unit_of_measure TEXT DEFAULT 'unit', -- 'tablet', 'bottle', 'box', 'piece'
  current_stock INTEGER NOT NULL DEFAULT 0,
  reorder_threshold INTEGER NOT NULL DEFAULT 10,
  reorder_quantity INTEGER NOT NULL DEFAULT 50,
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  selling_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN DEFAULT TRUE,
  requires_prescription BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  batch_number TEXT NOT NULL,
  supplier_name TEXT,
  quantity INTEGER NOT NULL,
  quantity_remaining INTEGER NOT NULL,
  unit_cost NUMERIC(12,2) NOT NULL,
  expiry_date DATE,
  received_date DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'active', -- 'active', 'expired', 'recalled'
  UNIQUE(item_id, batch_number)
);

-- ALL-Med Connect pharmacy inventory and medicines traceability.
CREATE TABLE IF NOT EXISTS allmed_pharmacy_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  strength TEXT NOT NULL,
  dosage_form TEXT NOT NULL,
  product_identifier TEXT NOT NULL,
  barcode TEXT NOT NULL,
  regulatory_registration_number TEXT NOT NULL,
  manufacturer_name TEXT NOT NULL,
  manufacturer_address TEXT,
  country_of_manufacture TEXT,
  manufacturing_registration TEXT,
  authorised_contact TEXT,
  importer_name TEXT,
  import_country TEXT,
  importer_authorisation TEXT,
  import_documents TEXT[],
  supplier_name TEXT,
  unit_of_measure TEXT NOT NULL DEFAULT 'unit',
  reorder_threshold INTEGER NOT NULL DEFAULT 10 CHECK (reorder_threshold >= 0),
  unit_cost_naira NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost_naira >= 0),
  selling_price_naira NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (selling_price_naira >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (pharmacy_id, product_identifier),
  UNIQUE (pharmacy_id, barcode)
);

CREATE TABLE IF NOT EXISTS allmed_pharmacy_medicine_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id TEXT NOT NULL,
  product_id UUID NOT NULL REFERENCES allmed_pharmacy_products(id) ON DELETE CASCADE,
  batch_number TEXT NOT NULL,
  manufacturing_date DATE,
  expiry_date DATE NOT NULL,
  production_location TEXT,
  quality_control_reference TEXT,
  supplier_name TEXT,
  importer_name TEXT,
  import_documents TEXT[],
  quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
  quantity_remaining INTEGER NOT NULL CHECK (quantity_remaining >= 0 AND quantity_remaining <= quantity_received),
  CHECK (manufacturing_date IS NULL OR manufacturing_date < expiry_date),
  unit_cost_naira NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost_naira >= 0),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'flagged', 'expired', 'recalled', 'quarantined')),
  verification_source TEXT,
  authoritative_verification BOOLEAN NOT NULL DEFAULT FALSE,
  received_by UUID REFERENCES profiles(id),
  received_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (pharmacy_id, product_id, batch_number)
);

CREATE INDEX IF NOT EXISTS allmed_batches_pharmacy_expiry_idx
  ON allmed_pharmacy_medicine_batches (pharmacy_id, expiry_date, verification_status);

CREATE TABLE IF NOT EXISTS allmed_medicine_traceability_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pharmacy_id TEXT NOT NULL,
  product_id UUID REFERENCES allmed_pharmacy_products(id),
  batch_id UUID REFERENCES allmed_pharmacy_medicine_batches(id),
  prescription_id UUID REFERENCES prescriptions(id),
  patient_id UUID REFERENCES patients(id),
  patient_number TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('stock_received', 'barcode_checked', 'dispensing_blocked', 'dispensed', 'stock_adjusted', 'quarantined', 'returned', 'expired', 'recalled')),
  quantity INTEGER NOT NULL DEFAULT 0,
  actor_id UUID REFERENCES profiles(id),
  actor_name TEXT NOT NULL,
  verification_result TEXT CHECK (verification_result IN ('verified', 'unverified', 'flagged', 'expired', 'recalled', 'quarantined', 'stock_updated')),
  verification_source TEXT,
  authoritative_source BOOLEAN NOT NULL DEFAULT FALSE,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS allmed_traceability_pharmacy_time_idx
  ON allmed_medicine_traceability_events (pharmacy_id, created_at DESC);
CREATE INDEX IF NOT EXISTS allmed_traceability_patient_idx
  ON allmed_medicine_traceability_events (patient_id, created_at DESC)
  WHERE patient_id IS NOT NULL;

COMMENT ON TABLE allmed_medicine_traceability_events IS
  'Append-only medicine receipt, verification, blocked attempt, and dispensing history. A barcode match alone is not proof of authenticity.';

CREATE OR REPLACE FUNCTION allmed_dispense_verified_batch(
  p_pharmacy_id TEXT,
  p_batch_id UUID,
  p_prescription_id UUID,
  p_patient_id UUID,
  p_patient_number TEXT,
  p_medicine_name TEXT,
  p_quantity INTEGER,
  p_actor_id UUID,
  p_actor_name TEXT
) RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE
  selected_batch allmed_pharmacy_medicine_batches%ROWTYPE;
  selected_product allmed_pharmacy_products%ROWTYPE;
  event_id UUID;
BEGIN
  IF p_quantity <= 0 THEN RAISE EXCEPTION 'Dispense quantity must be positive'; END IF;

  SELECT b.* INTO selected_batch
  FROM allmed_pharmacy_medicine_batches b
  WHERE b.id = p_batch_id AND b.pharmacy_id = p_pharmacy_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Batch does not belong to this pharmacy'; END IF;

  SELECT p.* INTO selected_product FROM allmed_pharmacy_products p WHERE p.id = selected_batch.product_id;
  IF lower(selected_product.product_name) <> lower(p_medicine_name) THEN RAISE EXCEPTION 'Batch product does not match prescription'; END IF;
  IF selected_batch.verification_status <> 'verified' OR NOT selected_batch.authoritative_verification THEN
    RAISE EXCEPTION 'Dispensing blocked: batch lacks authoritative verification';
  END IF;
  IF selected_batch.expiry_date < CURRENT_DATE THEN RAISE EXCEPTION 'Dispensing blocked: batch is expired'; END IF;
  IF selected_batch.quantity_remaining < p_quantity THEN RAISE EXCEPTION 'Dispensing blocked: insufficient batch stock'; END IF;

  UPDATE allmed_pharmacy_medicine_batches
  SET quantity_remaining = quantity_remaining - p_quantity
  WHERE id = p_batch_id;

  INSERT INTO allmed_medicine_traceability_events (
    pharmacy_id, product_id, batch_id, prescription_id, patient_id, patient_number,
    event_type, quantity, actor_id, actor_name, verification_result,
    verification_source, authoritative_source, details
  ) VALUES (
    p_pharmacy_id, selected_product.id, selected_batch.id, p_prescription_id, p_patient_id, p_patient_number,
    'dispensed', p_quantity, p_actor_id, p_actor_name, 'verified',
    selected_batch.verification_source, TRUE,
    jsonb_build_object('medicine_name', selected_product.product_name, 'batch_number', selected_batch.batch_number, 'expiry_date', selected_batch.expiry_date)
  ) RETURNING id INTO event_id;
  RETURN event_id;
END;
$$;

CREATE TABLE IF NOT EXISTS vendors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  tax_id TEXT,
  payment_terms TEXT, -- 'net_30', 'net_60', 'cod'
  rating INTEGER DEFAULT 5, -- 1-5 stars
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  po_number TEXT UNIQUE NOT NULL,
  vendor_id UUID NOT NULL REFERENCES vendors(id),
  items JSONB NOT NULL, -- [{item_id, batch_number, quantity, unit_cost, total_cost}]
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(12,2) DEFAULT 0.00,
  shipping_cost NUMERIC(12,2) DEFAULT 0.00,
  total_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status po_status NOT NULL DEFAULT 'draft',
  created_by UUID NOT NULL REFERENCES profiles(id),
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  sent_to_vendor_at TIMESTAMP WITH TIME ZONE,
  expected_delivery_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS goods_received_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id),
  received_by UUID NOT NULL REFERENCES profiles(id),
  received_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  items JSONB NOT NULL, -- [{item_id, batch_number, quantity_received, condition, notes}]
  condition_notes TEXT,
  is_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_maintenance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_id UUID NOT NULL REFERENCES inventory_items(id),
  equipment_id TEXT, -- Serial number or asset tag
  maintenance_type TEXT, -- 'preventive', 'corrective', 'calibration'
  scheduled_date DATE,
  completed_date DATE,
  service_provider TEXT,
  cost NUMERIC(12,2),
  notes TEXT,
  next_maintenance_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 8. BURSARY, BILLING, INSURANCE & CREDIT
-- ============================================================================

CREATE TABLE IF NOT EXISTS billing_dossiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_number TEXT UNIQUE NOT NULL,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(12,2) DEFAULT 0.00,
  discount_reason TEXT,
  insurance_amount NUMERIC(12,2) DEFAULT 0.00,
  patient_responsibility NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  insurance_provider TEXT,
  insurance_policy_number TEXT,
  insurance_claim_status insurance_claim_status DEFAULT 'none',
  insurance_claim_id TEXT, -- External claim reference
  status billing_status NOT NULL DEFAULT 'pending',
  payment_plan_id UUID,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS billing_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_id UUID NOT NULL REFERENCES billing_dossiers(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL, -- 'consultation', 'lab', 'xray', 'pharmacy', 'ward', 'procedure', 'ambulance'
  reference_id UUID NOT NULL, -- references diagnostic_requests, prescriptions, appointments, etc.
  reference_table TEXT NOT NULL,
  description TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  is_insurance_covered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_id UUID NOT NULL REFERENCES billing_dossiers(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  total_amount NUMERIC(12,2) NOT NULL,
  amount_paid NUMERIC(12,2) DEFAULT 0.00,
  balance NUMERIC(12,2) NOT NULL,
  installments JSONB NOT NULL, -- [{installment_number, amount, due_date, status}]
  status TEXT DEFAULT 'active', -- 'active', 'completed', 'defaulted'
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number TEXT UNIQUE NOT NULL,
  dossier_id UUID NOT NULL REFERENCES billing_dossiers(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id),
  amount NUMERIC(12,2) NOT NULL,
  amount_paid NUMERIC(12,2) DEFAULT 0.00,
  balance NUMERIC(12,2) NOT NULL,
  payment_link TEXT,
  payment_link_expires_at TIMESTAMP WITH TIME ZONE,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid', -- 'unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled'
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  payment_method payment_method NOT NULL,
  payment_gateway TEXT, -- 'stripe', 'paystack', 'flutterwave'
  transaction_ref TEXT UNIQUE NOT NULL,
  gateway_response JSONB,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'success', 'failed', 'refunded'
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS insurance_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dossier_id UUID NOT NULL REFERENCES billing_dossiers(id),
  patient_id UUID NOT NULL REFERENCES patients(id),
  insurance_provider TEXT NOT NULL,
  policy_number TEXT NOT NULL,
  claim_number TEXT, -- External claim number from insurer
  claim_amount NUMERIC(12,2) NOT NULL,
  approved_amount NUMERIC(12,2),
  rejected_amount NUMERIC(12,2),
  status insurance_claim_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMP WITH TIME ZONE,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  decision_notes TEXT,
  documents TEXT[], -- Claim forms, receipts
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 9. APPOINTMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_number TEXT UNIQUE NOT NULL,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES profiles(id),
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  type appointment_type NOT NULL DEFAULT 'in-person',
  status appointment_status NOT NULL DEFAULT 'scheduled',
  reason TEXT,
  notes TEXT,
  video_room_url TEXT,
  prepaid BOOLEAN DEFAULT FALSE,
  prepayment_amount NUMERIC(12,2) DEFAULT 0.00,
  reminder_sent_24h BOOLEAN DEFAULT FALSE,
  reminder_sent_1h BOOLEAN DEFAULT FALSE,
  cancelled_by UUID REFERENCES profiles(id),
  cancellation_reason TEXT,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 10. SUPPORT CENTRE & REAL-TIME COMMUNICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_number TEXT UNIQUE NOT NULL,
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE, -- Optional for internal staff tickets
  created_by UUID NOT NULL REFERENCES profiles(id),
  handler_id UUID REFERENCES profiles(id),
  escalated_to UUID REFERENCES profiles(id),
  category support_category NOT NULL,
  priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
  status support_status NOT NULL DEFAULT 'open',
  subject TEXT NOT NULL,
  related_patient_id UUID REFERENCES patients(id), -- For context
  related_dossier_id UUID REFERENCES billing_dossiers(id),
  related_appointment_id UUID REFERENCES appointments(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  message TEXT NOT NULL,
  attachments TEXT[], -- URLs to uploaded files
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS support_ticket_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'created', 'assigned', 'escalated', 'status_changed', 'closed'
  old_value TEXT,
  new_value TEXT,
  performed_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 11. HR, ATTENDANCE & TIMESHEETS
-- ============================================================================

CREATE TABLE IF NOT EXISTS staff_shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  department TEXT,
  is_on_call BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS timesheets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES staff_shifts(id),
  clock_in TIMESTAMP WITH TIME ZONE NOT NULL,
  clock_out TIMESTAMP WITH TIME ZONE,
  clock_in_gps GEOGRAPHY(POINT),
  clock_out_gps GEOGRAPHY(POINT),
  clock_in_accuracy NUMERIC, -- GPS accuracy in meters
  is_off_site BOOLEAN DEFAULT FALSE,
  status attendance_status NOT NULL,
  late_minutes INTEGER DEFAULT 0,
  overtime_minutes INTEGER DEFAULT 0,
  comments TEXT,
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL, -- 'annual', 'sick', 'maternity', 'paternity', 'unpaid', 'emergency'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days INTEGER NOT NULL,
  reason TEXT,
  supporting_document_url TEXT,
  status leave_status NOT NULL DEFAULT 'pending',
  approved_by UUID REFERENCES profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS staff_leave_balances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  annual_leave_total INTEGER DEFAULT 0,
  annual_leave_taken INTEGER DEFAULT 0,
  annual_leave_remaining INTEGER DEFAULT 0,
  sick_leave_total INTEGER DEFAULT 0,
  sick_leave_taken INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(staff_id, year)
);

-- ============================================================================
-- 12. AMBULANCE MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS ambulances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plate_number TEXT UNIQUE NOT NULL,
  vehicle_model TEXT,
  capacity INTEGER,
  equipment JSONB, -- List of equipment on board
  status ambulance_status NOT NULL DEFAULT 'available',
  driver_id UUID REFERENCES profiles(id),
  paramedic_id UUID REFERENCES profiles(id),
  current_location GEOGRAPHY(POINT),
  last_location_update TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS emergency_dispatches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dispatch_number TEXT UNIQUE NOT NULL,
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  caller_name TEXT,
  caller_phone TEXT,
  pickup_address TEXT NOT NULL,
  pickup_coords GEOGRAPHY(POINT),
  destination_address TEXT,
  destination_coords GEOGRAPHY(POINT),
  emergency_type TEXT, -- 'accident', 'cardiac', 'respiratory', 'trauma', 'other'
  priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'critical'
  triage_notes TEXT,
  paramedic_notes JSONB, -- {vitals, interventions, medications_given}
  patient_handover_notes TEXT,
  receiving_hospital TEXT,
  status dispatch_status NOT NULL DEFAULT 'pending',
  dispatched_at TIMESTAMP WITH TIME ZONE,
  arrived_scene_at TIMESTAMP WITH TIME ZONE,
  transporting_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ambulance_maintenance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  maintenance_type TEXT NOT NULL, -- 'routine', 'repair', 'inspection', 'fuel'
  description TEXT,
  cost NUMERIC(12,2),
  service_provider TEXT,
  next_due_date DATE,
  next_due_mileage INTEGER,
  performed_by UUID REFERENCES profiles(id),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 13. NOTIFICATIONS SYSTEM
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  type notification_type NOT NULL,
  subject_template TEXT,
  body_template TEXT NOT NULL,
  channels notification_channel[] NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_id UUID NOT NULL REFERENCES profiles(id),
  type notification_type NOT NULL,
  channel notification_channel NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  data JSONB, -- Contextual data for deep linking
  status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed'
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id BIGSERIAL PRIMARY KEY,
  notification_id UUID REFERENCES notifications_queue(id),
  recipient_id UUID NOT NULL,
  channel notification_channel NOT NULL,
  status TEXT NOT NULL,
  response_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 14. AUDIT LOGGING
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID,
  user_email TEXT,
  user_role user_role,
  action TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  user_agent TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for audit_logs
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_record_id ON audit_logs(record_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);

-- ============================================================================
-- 15. REPORTING & ANALYTICS
-- ============================================================================

CREATE TABLE IF NOT EXISTS saved_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  report_type TEXT NOT NULL, -- 'financial', 'clinical', 'operational', 'hr'
  query_config JSONB NOT NULL, -- Saved query parameters
  schedule_config JSONB, -- {frequency, time, recipients}
  created_by UUID NOT NULL REFERENCES profiles(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS report_execution_logs (
  id BIGSERIAL PRIMARY KEY,
  report_id UUID REFERENCES saved_reports(id),
  executed_by UUID REFERENCES profiles(id),
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  parameters JSONB,
  rows_returned INTEGER,
  execution_time_ms INTEGER,
  status TEXT DEFAULT 'success' -- 'success', 'failed'
);

-- ============================================================================
-- 16. SYSTEM CONFIGURATION & UTILITIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS system_config (
  id SERIAL PRIMARY KEY,
  config_key TEXT UNIQUE NOT NULL,
  config_value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS file_uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  uploaded_by UUID NOT NULL REFERENCES profiles(id),
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  public_url TEXT,
  is_encrypted BOOLEAN DEFAULT TRUE,
  related_table TEXT,
  related_record_id UUID,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Profiles
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_department ON profiles(department);

-- Patients
CREATE INDEX idx_patients_dob ON patients(dob);

-- Clinical Records
CREATE INDEX idx_clinical_records_patient_id ON clinical_records(patient_id);
CREATE INDEX idx_clinical_records_doctor_id ON clinical_records(doctor_id);
CREATE INDEX idx_clinical_records_created_at ON clinical_records(created_at DESC);

-- Prescriptions
CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_status ON prescriptions(status);

-- Diagnostic Requests
CREATE INDEX idx_diagnostic_requests_patient_id ON diagnostic_requests(patient_id);
CREATE INDEX idx_diagnostic_requests_status ON diagnostic_requests(status);
CREATE INDEX idx_diagnostic_requests_created_at ON diagnostic_requests(created_at DESC);

-- Inventory
CREATE INDEX idx_inventory_items_sku ON inventory_items(sku);
CREATE INDEX idx_inventory_items_category ON inventory_items(category);
CREATE INDEX idx_inventory_batches_expiry ON inventory_batches(expiry_date);
CREATE INDEX idx_inventory_batches_item_id ON inventory_batches(item_id);

-- Billing
CREATE INDEX idx_billing_dossiers_patient_id ON billing_dossiers(patient_id);
CREATE INDEX idx_billing_dossiers_status ON billing_dossiers(status);
CREATE INDEX idx_invoices_patient_id ON invoices(patient_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);

-- Appointments
CREATE INDEX idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_scheduled_at ON appointments(scheduled_at);
CREATE INDEX idx_appointments_status ON appointments(status);

-- Support
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
CREATE INDEX idx_support_tickets_created_at ON support_tickets(created_at DESC);
CREATE INDEX idx_support_messages_ticket_id ON support_messages(ticket_id);

-- Timesheets
CREATE INDEX idx_timesheets_staff_id ON timesheets(staff_id);
CREATE INDEX idx_timesheets_clock_in ON timesheets(clock_in DESC);
CREATE INDEX idx_timesheets_status ON timesheets(status);

-- Ambulances
CREATE INDEX idx_ambulances_status ON ambulances(status);
CREATE INDEX idx_emergency_dispatches_status ON emergency_dispatches(status);
CREATE INDEX idx_emergency_dispatches_created_at ON emergency_dispatches(created_at DESC);

-- Notifications
CREATE INDEX idx_notifications_queue_recipient_id ON notifications_queue(recipient_id);
CREATE INDEX idx_notifications_queue_scheduled_for ON notifications_queue(scheduled_for);
CREATE INDEX idx_notifications_queue_status ON notifications_queue(status);

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ambulances ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_uploads ENABLE ROW LEVEL SECURITY;

-- Helper function to get user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
DECLARE
  user_role_val user_role;
BEGIN
  SELECT role INTO user_role_val
  FROM profiles
  WHERE id = auth.uid();
  
  RETURN user_role_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user has permission
CREATE OR REPLACE FUNCTION has_permission(permission_key TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  user_role_val user_role;
  has_perm BOOLEAN;
BEGIN
  SELECT role INTO user_role_val
  FROM profiles
  WHERE id = auth.uid();
  
  SELECT permission_value INTO has_perm
  FROM role_permissions
  WHERE role_name = user_role_val::text AND permission_key = has_permission.permission_key;
  
  RETURN COALESCE(has_perm, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Admins and HR can view all profiles"
  ON profiles FOR SELECT
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'HRManager', 'DepartmentHead'));

CREATE POLICY "Doctors can view patient profiles"
  ON profiles FOR SELECT
  USING (
    get_user_role() = 'Doctor' AND 
    EXISTS (SELECT 1 FROM patients WHERE patients.id = profiles.id)
  );

-- Patients Policies
CREATE POLICY "Patients can view their own data"
  ON patients FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Clinical staff can view patient data"
  ON patients FOR SELECT
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Doctor', 'Nurse', 'LabTech', 'Radiologist', 'Pharmacist', 'Bursar'));

-- Clinical Records Policies
CREATE POLICY "Patients can view their own clinical records"
  ON clinical_records FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can view and create clinical records"
  ON clinical_records FOR ALL
  USING (
    get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Doctor') OR
    doctor_id = auth.uid()
  );

CREATE POLICY "Nurses can view clinical records"
  ON clinical_records FOR SELECT
  USING (get_user_role() = 'Nurse');

-- Prescriptions Policies
CREATE POLICY "Patients can view their own prescriptions"
  ON prescriptions FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can manage prescriptions"
  ON prescriptions FOR ALL
  USING (
    get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Doctor') OR
    doctor_id = auth.uid()
  );

CREATE POLICY "Pharmacists can view prescriptions"
  ON prescriptions FOR SELECT
  USING (get_user_role() IN ('Pharmacist', 'SystemAdmin', 'HospitalOwner'));

-- Diagnostic Requests Policies
CREATE POLICY "Patients can view their own diagnostics (when released)"
  ON diagnostic_requests FOR SELECT
  USING (
    patient_id = auth.uid() AND 
    is_locked = FALSE
  );

CREATE POLICY "Doctors can view and create diagnostic requests"
  ON diagnostic_requests FOR ALL
  USING (
    get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Doctor') OR
    doctor_id = auth.uid()
  );

CREATE POLICY "Lab techs can update diagnostics"
  ON diagnostic_requests FOR UPDATE
  USING (get_user_role() IN ('LabTech', 'Radiologist', 'SystemAdmin', 'HospitalOwner'));

-- Inventory Policies
CREATE POLICY "Staff can view inventory"
  ON inventory_items FOR SELECT
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Pharmacist', 'StoreManager', 'Bursar', 'Doctor'));

CREATE POLICY "Store managers can manage inventory"
  ON inventory_items FOR ALL
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'StoreManager'));

-- Billing Policies
CREATE POLICY "Patients can view their own billing"
  ON billing_dossiers FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "Bursars can manage billing"
  ON billing_dossiers FOR ALL
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'Bursar', 'Accountant'));

CREATE POLICY "Patients can view their own invoices"
  ON invoices FOR SELECT
  USING (patient_id = auth.uid());

-- Appointments Policies
CREATE POLICY "Patients can view their own appointments"
  ON appointments FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "Doctors can view and manage their appointments"
  ON appointments FOR ALL
  USING (
    get_user_role() IN ('SystemAdmin', 'HospitalOwner') OR
    doctor_id = auth.uid()
  );

-- Support Tickets Policies
CREATE POLICY "Patients can view their own support tickets"
  ON support_tickets FOR SELECT
  USING (patient_id = auth.uid() OR created_by = auth.uid());

CREATE POLICY "Support handlers can view all tickets"
  ON support_tickets FOR ALL
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'SupportHandler'));

CREATE POLICY "Users can send support messages"
  ON support_messages FOR INSERT
  WITH CHECK (sender_id = auth.uid());

-- Timesheets Policies
CREATE POLICY "Staff can view their own timesheets"
  ON timesheets FOR SELECT
  USING (staff_id = auth.uid());

CREATE POLICY "HR and Admins can manage timesheets"
  ON timesheets FOR ALL
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'HRManager', 'DepartmentHead'));

-- Ambulance Policies
CREATE POLICY "Dispatchers can manage ambulances"
  ON ambulances FOR ALL
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'AmbulanceDispatcher'));

CREATE POLICY "Paramedics can view ambulance details"
  ON ambulances FOR SELECT
  USING (get_user_role() IN ('Paramedic', 'SystemAdmin', 'HospitalOwner', 'AmbulanceDispatcher'));

-- Audit Logs Policies
CREATE POLICY "Only admins and auditors can view audit logs"
  ON audit_logs FOR SELECT
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner', 'FinancialAuditor'));

-- Notifications Policies
CREATE POLICY "Users can view their own notifications"
  ON notifications_queue FOR SELECT
  USING (recipient_id = auth.uid());

-- File Uploads Policies
CREATE POLICY "Users can view their own uploads"
  ON file_uploads FOR SELECT
  USING (uploaded_by = auth.uid());

CREATE POLICY "Staff can view relevant uploads"
  ON file_uploads FOR SELECT
  USING (
    get_user_role() IN ('SystemAdmin', 'HospitalOwner') OR
    (related_table IS NOT NULL AND has_permission('can_view_all_files'))
  );

-- Role Permissions Policies
CREATE POLICY "Allow read access to all authenticated users"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow write access to system admin and hospital owner"
  ON role_permissions FOR ALL
  TO authenticated
  USING (get_user_role() IN ('SystemAdmin', 'HospitalOwner'))
  WITH CHECK (get_user_role() IN ('SystemAdmin', 'HospitalOwner'));

-- ============================================================================
-- TRIGGERS FOR AUDIT LOGGING
-- ============================================================================

-- Create audit log trigger function
CREATE OR REPLACE FUNCTION log_audit_action()
RETURNS TRIGGER AS $$
DECLARE
  old_val JSONB := NULL;
  new_val JSONB := NULL;
  rec_id UUID := NULL;
  current_user_role user_role;
  current_user_email TEXT;
BEGIN
  -- Get current user info
  SELECT role, email INTO current_user_role, current_user_email
  FROM profiles
  WHERE id = auth.uid();
  
  IF (TG_OP = 'UPDATE') THEN
    old_val := to_jsonb(OLD);
    new_val := to_jsonb(NEW);
    rec_id := COALESCE(NEW.id::uuid, OLD.id::uuid);
  ELSIF (TG_OP = 'INSERT') THEN
    new_val := to_jsonb(NEW);
    rec_id := NEW.id::uuid;
  ELSIF (TG_OP = 'DELETE') THEN
    old_val := to_jsonb(OLD);
    rec_id := OLD.id::uuid;
  END IF;

  INSERT INTO audit_logs (user_id, user_email, user_role, action, table_name, record_id, old_data, new_data)
  VALUES (
    auth.uid(),
    current_user_email,
    current_user_role,
    TG_OP,
    TG_TABLE_NAME,
    rec_id,
    old_val,
    new_val
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit triggers to sensitive tables
CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON profiles
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_patients
  AFTER INSERT OR UPDATE OR DELETE ON patients
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_clinical_records
  AFTER INSERT OR UPDATE OR DELETE ON clinical_records
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_prescriptions
  AFTER INSERT OR UPDATE OR DELETE ON prescriptions
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_diagnostic_requests
  AFTER INSERT OR UPDATE OR DELETE ON diagnostic_requests
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_billing_dossiers
  AFTER INSERT OR UPDATE OR DELETE ON billing_dossiers
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_invoices
  AFTER INSERT OR UPDATE OR DELETE ON invoices
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_payment_logs
  AFTER INSERT OR UPDATE OR DELETE ON payment_logs
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_timesheets
  AFTER INSERT OR UPDATE OR DELETE ON timesheets
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

CREATE TRIGGER audit_inventory_items
  AFTER INSERT OR UPDATE OR DELETE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

-- ============================================================================
-- TRIGGERS FOR AUTOMATED UPDATES
-- ============================================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to tables with updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON patients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clinical_records_updated_at
  BEFORE UPDATE ON clinical_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_diagnostic_requests_updated_at
  BEFORE UPDATE ON diagnostic_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_items_updated_at
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_billing_dossiers_updated_at
  BEFORE UPDATE ON billing_dossiers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON support_tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timesheets_updated_at
  BEFORE UPDATE ON timesheets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ambulances_updated_at
  BEFORE UPDATE ON ambulances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_emergency_dispatches_updated_at
  BEFORE UPDATE ON emergency_dispatches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTIONS FOR BUSINESS LOGIC
-- ============================================================================

-- Function to check if patient is within geofence
CREATE OR REPLACE FUNCTION is_within_geofence(user_lat NUMERIC, user_lng NUMERIC)
RETURNS BOOLEAN AS $$
DECLARE
  hospital_location GEOGRAPHY(POINT);
  fence_radius INTEGER;
  user_location GEOGRAPHY(POINT);
  distance_meters NUMERIC;
BEGIN
  -- Get hospital location and radius
  SELECT gps_coords, geofence_radius_meters 
  INTO hospital_location, fence_radius
  FROM hospital_settings
  LIMIT 1;
  
  IF hospital_location IS NULL THEN
    RETURN TRUE; -- No geofence configured, allow all
  END IF;
  
  -- Create user location point
  user_location := ST_MakePoint(user_lng, user_lat)::GEOGRAPHY;
  
  -- Calculate distance
  distance_meters := ST_Distance(hospital_location, user_location);
  
  RETURN distance_meters <= fence_radius;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate attendance status
CREATE OR REPLACE FUNCTION calculate_attendance_status(
  scheduled_start TIMESTAMP WITH TIME ZONE,
  actual_clock_in TIMESTAMP WITH TIME ZONE,
  scheduled_end TIMESTAMP WITH TIME ZONE,
  actual_clock_out TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
  status attendance_status,
  late_minutes INTEGER,
  overtime_minutes INTEGER
) AS $$
DECLARE
  late_mins INTEGER := 0;
  overtime_mins INTEGER := 0;
  att_status attendance_status;
BEGIN
  -- Calculate lateness
  IF actual_clock_in > scheduled_start THEN
    late_mins := EXTRACT(EPOCH FROM (actual_clock_in - scheduled_start)) / 60;
  END IF;
  
  -- Calculate overtime
  IF actual_clock_out IS NOT NULL AND actual_clock_out > scheduled_end THEN
    overtime_mins := EXTRACT(EPOCH FROM (actual_clock_out - scheduled_end)) / 60;
  END IF;
  
  -- Determine status
  IF actual_clock_out IS NULL AND actual_clock_in < scheduled_start + INTERVAL '2 hours' THEN
    att_status := 'incomplete';
  ELSIF late_mins > 0 AND late_mins <= 15 THEN
    att_status := 'late';
  ELSIF late_mins > 15 THEN
    att_status := 'late';
  ELSIF overtime_mins > 0 THEN
    att_status := 'overtime';
  ELSE
    att_status := 'on_time';
  END IF;
  
  RETURN QUERY SELECT att_status, late_mins, overtime_mins;
END;
$$ LANGUAGE plpgsql;

-- Function to generate unique identifiers
CREATE OR REPLACE FUNCTION generate_appointment_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  SELECT 'APT-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || LPAD(NEXTVAL('appointment_seq')::TEXT, 4, '0')
  INTO new_number;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS appointment_seq START 1;

CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  SELECT 'INV-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-' || LPAD(NEXTVAL('invoice_seq')::TEXT, 6, '0')
  INTO new_number;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS invoice_seq START 1;

CREATE OR REPLACE FUNCTION generate_dossier_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  SELECT 'DOS-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || LPAD(NEXTVAL('dossier_seq')::TEXT, 5, '0')
  INTO new_number;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS dossier_seq START 1;

CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  SELECT 'TKT-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD') || '-' || LPAD(NEXTVAL('ticket_seq')::TEXT, 4, '0')
  INTO new_number;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS ticket_seq START 1;

CREATE OR REPLACE FUNCTION generate_po_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  SELECT 'PO-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-' || LPAD(NEXTVAL('po_seq')::TEXT, 5, '0')
  INTO new_number;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE IF NOT EXISTS po_seq START 1;

-- ============================================================================
-- INITIAL DATA SEEDING
-- ============================================================================

-- Insert default modules
INSERT INTO modules_enabled (module_name, is_enabled) VALUES
  ('patient_management', TRUE),
  ('clinical_workflow', TRUE),
  ('telemedicine', TRUE),
  ('diagnostics', TRUE),
  ('pharmacy', TRUE),
  ('inventory', TRUE),
  ('procurement', TRUE),
  ('billing', TRUE),
  ('insurance', TRUE),
  ('credit_management', TRUE),
  ('ambulance', TRUE),
  ('support_centre', TRUE),
  ('hr_attendance', TRUE),
  ('reporting', TRUE)
ON CONFLICT (module_name) DO NOTHING;

-- Insert default hospital settings
INSERT INTO hospital_settings (hospital_name, timezone, currency, geofence_radius_meters) VALUES
  ('PROCLINIC Hospital', 'UTC', 'USD', 100)
ON CONFLICT DO NOTHING;

-- Insert default role permissions
INSERT INTO role_permissions (role_name, permission_key, permission_value) VALUES
  ('Doctor', 'can_view_financials', FALSE),
  ('Doctor', 'can_approve_invoices', FALSE),
  ('Doctor', 'can_edit_attendance', FALSE),
  ('Doctor', 'can_prescribe', TRUE),
  ('Doctor', 'can_order_diagnostics', TRUE),
  ('Bursar', 'can_view_financials', TRUE),
  ('Bursar', 'can_approve_invoices', TRUE),
  ('Bursar', 'can_manage_credit', TRUE),
  ('HRManager', 'can_edit_attendance', TRUE),
  ('HRManager', 'can_approve_leave', TRUE),
  ('HRManager', 'can_view_payroll', TRUE),
  ('HRManager', 'can_manage_schedules', TRUE),
  ('SystemAdmin', 'can_manage_modules', TRUE),
  ('SystemAdmin', 'can_manage_permissions', TRUE),
  ('SystemAdmin', 'can_view_audit_logs', TRUE),
  ('SystemAdmin', 'can_edit_any_record', TRUE),
  ('SystemAdmin', 'can_manage_schedules', TRUE)
ON CONFLICT (role_name, permission_key) DO NOTHING;

-- ============================================================================
-- 18. PATIENT CONSENTS, CONTINUATION PROGRESS & OBSERVATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS surgical_consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  operation_name TEXT NOT NULL,
  anesthetic_type TEXT,
  discretion_agreement BOOLEAN NOT NULL DEFAULT TRUE,
  consenter_name TEXT NOT NULL,
  consenter_signature TEXT,
  relationship_to_patient TEXT NOT NULL,
  consenter_address TEXT,
  consent_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  witness_name TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS continuation_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  note_text TEXT NOT NULL,
  recorded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  note_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_observations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  blood_pressure TEXT,
  temperature NUMERIC(4,1),
  pulse INTEGER,
  respiratory_rate INTEGER,
  fluid_intake_mouth TEXT,
  fluid_intake_iv TEXT,
  fluid_output_urine TEXT,
  fluid_output_other TEXT,
  drugs TEXT,
  patient_condition TEXT,
  recorded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Alter diagnostic_requests to add additional columns for the general lab request/report form
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS specimen TEXT;
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS moi_date TEXT;
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS lab_no TEXT;
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS date_received TIMESTAMP WITH TIME ZONE;
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS date_dispatched TIMESTAMP WITH TIME ZONE;
ALTER TABLE diagnostic_requests ADD COLUMN IF NOT EXISTS technologist_name TEXT;

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE profiles IS 'Core user profiles for all system users including staff and patients';
COMMENT ON TABLE patients IS 'Extended patient information linked to profiles';
COMMENT ON TABLE clinical_records IS 'Electronic health records including SOAP notes and vitals';
COMMENT ON TABLE prescriptions IS 'Medication prescriptions with scheduling for reminders';
COMMENT ON TABLE diagnostic_requests IS 'Lab and radiology test requests with pricing workflow';
COMMENT ON TABLE inventory_items IS 'Medical supplies, pharmaceuticals, and equipment tracking';
COMMENT ON TABLE billing_dossiers IS 'Aggregated billing records before invoice generation';
COMMENT ON TABLE invoices IS 'Generated invoices with payment link tracking';
COMMENT ON TABLE appointments IS 'Scheduled appointments supporting both in-person and virtual';
COMMENT ON TABLE telemedicine_sessions IS 'Video consultation sessions with quality metrics';
COMMENT ON TABLE support_tickets IS 'Helpdesk ticketing system with escalation workflow';
COMMENT ON TABLE timesheets IS 'Staff attendance tracking with GPS geofencing';
COMMENT ON TABLE ambulances IS 'Ambulance fleet management with real-time tracking';
COMMENT ON TABLE audit_logs IS 'Immutable audit trail for all sensitive data changes';
COMMENT ON TABLE notifications_queue IS 'Notification delivery queue for reminders and alerts';
COMMENT ON TABLE surgical_consents IS 'Consent permissions given for surgeries or minor operations';
COMMENT ON TABLE continuation_notes IS 'Running progress/continuation sheet clinical notes';
COMMENT ON TABLE patient_observations IS 'Patient observation vitals, intake/output chart records';

-- End of PROCLINIC Database Schema

-- Trigger function to automatically create a profile when a new user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, is_approved)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'role', 'Patient'),
    CASE WHEN COALESCE(new.raw_user_meta_data->>'role', 'Patient') = 'Patient' THEN FALSE ELSE TRUE END
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to execute the function
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 19. WORK SCHEDULE & DUTY MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS work_shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  shift_date DATE NOT NULL,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  is_on_call BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS shift_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shift_id UUID NOT NULL REFERENCES work_shifts(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(shift_id, staff_id)
);

CREATE TABLE IF NOT EXISTS patient_duty_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  ward TEXT NOT NULL,
  bed_number TEXT NOT NULL,
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_date DATE NOT NULL,
  duty_time_start TIME NOT NULL,
  duty_time_end TIME NOT NULL,
  duty_type TEXT NOT NULL, -- 'medication' | 'treatment' | 'observation' | 'general'
  notes TEXT,
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS medication_time_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medication_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  duty_assignment_id UUID REFERENCES patient_duty_assignments(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT,
  is_administered BOOLEAN NOT NULL DEFAULT FALSE,
  administered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS emergency_alarms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  ward TEXT NOT NULL,
  bed_number TEXT NOT NULL,
  triggered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'acknowledged', 'resolved'
  notified_staff UUID[]
);

-- Comments on new tables
COMMENT ON TABLE work_shifts IS 'Staff shifts templates created by Admin/HR';
COMMENT ON TABLE shift_assignments IS 'Staff assignments to work shifts';
COMMENT ON TABLE patient_duty_assignments IS 'Staff duty assignments to patients, wards, and beds';
COMMENT ON TABLE medication_time_slots IS 'Scheduled medication slots for inpatient duty tracking';
COMMENT ON TABLE emergency_alarms IS 'Patient emergency alarm logs';

-- ============================================================================
-- 20. AI CLERKING, USSD SESSIONS & 911 / OUTPATIENT QUEUE INFRASTRUCTURE
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_clerking_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  channel TEXT NOT NULL DEFAULT 'web', -- 'web' | 'ussd' | 'clinician'
  chief_complaint TEXT NOT NULL,
  symptom_duration TEXT,
  severity TEXT NOT NULL DEFAULT 'Moderate', -- 'Mild' | 'Moderate' | 'Severe' | 'Critical'
  associated_symptoms TEXT[],
  medical_history_notes TEXT,
  triage_priority TEXT NOT NULL DEFAULT 'Routine', -- 'Routine' | 'Urgent' | 'Emergent'
  ai_summary TEXT NOT NULL,
  soap_draft JSONB NOT NULL, -- {subjective, objective, assessment, plan}
  differential_diagnoses TEXT[],
  recommended_actions TEXT[],
  status TEXT NOT NULL DEFAULT 'submitted', -- 'submitted' | 'imported_to_soap' | 'reviewed'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ussd_sessions (
  session_id VARCHAR(128) PRIMARY KEY,
  phone_number VARCHAR(25) NOT NULL,
  service_code VARCHAR(30) NOT NULL,
  lang VARCHAR(10) NOT NULL DEFAULT 'en', -- 'en' | 'yo' | 'ha' | 'ig'
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  authenticated BOOLEAN NOT NULL DEFAULT FALSE,
  current_flow VARCHAR(50),
  session_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS outpatient_queues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
  patient_phone VARCHAR(25) NOT NULL,
  patient_name VARCHAR(120) NOT NULL,
  department VARCHAR(100) NOT NULL,
  token_number VARCHAR(20) NOT NULL,
  booking_channel VARCHAR(20) NOT NULL DEFAULT 'ussd', -- 'ussd' | 'web' | 'walk_in'
  status VARCHAR(25) NOT NULL DEFAULT 'WAITING', -- 'WAITING' | 'IN_CONSULTATION' | 'COMPLETED' | 'CANCELLED'
  estimated_wait_mins INTEGER NOT NULL DEFAULT 20,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_clerking_patient_id ON ai_clerking_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_ussd_sessions_phone ON ussd_sessions(phone_number);
CREATE INDEX IF NOT EXISTS idx_outpatient_queues_phone ON outpatient_queues(patient_phone);

INSERT INTO modules_enabled (module_name, is_enabled) VALUES
  ('ai_clerking', TRUE),
  ('ussd_portal', TRUE)
ON CONFLICT (module_name) DO NOTHING;


-- ============================================================================
-- 16. NATIONAL INTEGRATED HEALTHCARE MANAGEMENT SYSTEM (NIHMS) MVP v1.0 TABLES
--     Aligned with PRD Section 6 (FR-001 to FR-114) & Section 10 Data Categories
-- ============================================================================

CREATE TABLE IF NOT EXISTS nihms_biometric_templates (
  template_id TEXT PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_number TEXT NOT NULL,
  finger_position TEXT NOT NULL,
  protected_template_hash TEXT NOT NULL, -- FR-025: Protected biometric templates only, never raw images
  sdk_vendor TEXT NOT NULL,
  enrolled_facility TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nihms_biometric_access_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mode TEXT NOT NULL, -- '1:1 Verification' | '1:N Emergency Identification' | 'Alternative Fallback ID'
  performed_by_id UUID REFERENCES profiles(id),
  performed_by_name TEXT NOT NULL,
  performed_by_role TEXT NOT NULL,
  hospital_id TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  matched_patient_id UUID REFERENCES patients(id),
  matched_patient_number TEXT,
  confidence_score NUMERIC(5,2),
  outcome TEXT NOT NULL,
  emergency_reason TEXT NOT NULL,
  reviewed_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nihms_hospitals (
  id TEXT PRIMARY KEY,
  institution_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  ownership_type TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'Pending Verification',
  license_number TEXT NOT NULL,
  state TEXT NOT NULL,
  city TEXT NOT NULL,
  lga TEXT,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  phone TEXT NOT NULL,
  emergency_phone TEXT,
  email TEXT,
  departments TEXT[],
  specialties TEXT[],
  equipment JSONB NOT NULL DEFAULT '[]', -- FR-057: Operational | Unavailable | Unconfirmed
  beds JSONB NOT NULL DEFAULT '{}',      -- FR-054: General, Emergency, ICU beds + freshness timestamp
  last_resource_update TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE nihms_hospitals ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE nihms_hospitals ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- A facility has its own designated administrator. Additional staff access can
-- be granted later without sharing the hospital owner's credentials.
CREATE TABLE IF NOT EXISTS nihms_hospital_admin_memberships (
  hospital_id TEXT NOT NULL REFERENCES nihms_hospitals(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'suspended')),
  invited_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (hospital_id, profile_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS nihms_one_primary_admin_per_hospital
  ON nihms_hospital_admin_memberships (hospital_id)
  WHERE is_primary_admin = TRUE AND status = 'active';

CREATE INDEX IF NOT EXISTS nihms_hospitals_coordinates_idx
  ON nihms_hospitals (latitude, longitude);

CREATE OR REPLACE FUNCTION link_hospital_primary_admin_from_profile()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IN ('HospitalAdmin', 'HospitalOwner', 'Registrar') THEN
    INSERT INTO nihms_hospital_admin_memberships (hospital_id, profile_id, is_primary_admin, status)
    SELECT h.id, NEW.id, TRUE, 'active'
    FROM nihms_hospitals h
    WHERE lower(h.email) = lower(NEW.email)
    ON CONFLICT (hospital_id, profile_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_link_hospital_primary_admin ON profiles;
CREATE TRIGGER profiles_link_hospital_primary_admin
  AFTER INSERT OR UPDATE OF email, role ON profiles
  FOR EACH ROW EXECUTE FUNCTION link_hospital_primary_admin_from_profile();

CREATE OR REPLACE FUNCTION link_hospital_admin_from_facility()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO nihms_hospital_admin_memberships (hospital_id, profile_id, is_primary_admin, status)
  SELECT NEW.id, p.id, TRUE, 'active'
  FROM profiles p
  WHERE lower(p.email) = lower(NEW.email)
    AND p.role IN ('HospitalAdmin', 'HospitalOwner', 'Registrar')
  ON CONFLICT (hospital_id, profile_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hospitals_link_primary_admin ON nihms_hospitals;
CREATE TRIGGER hospitals_link_primary_admin
  AFTER INSERT OR UPDATE OF email ON nihms_hospitals
  FOR EACH ROW EXECUTE FUNCTION link_hospital_admin_from_facility();

CREATE TABLE IF NOT EXISTS nihms_emergency_reserves (
  patient_id UUID PRIMARY KEY REFERENCES patients(id) ON DELETE CASCADE,
  is_activated BOOLEAN NOT NULL DEFAULT TRUE,
  licensed_partner_name TEXT NOT NULL, -- Section 6.10: Funds held by licensed financial partner
  partner_account_ref TEXT UNIQUE NOT NULL,
  available_balance_naira NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  pending_payments_naira NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  completed_payments_naira NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  savings_target_naira NUMERIC(14,2) NOT NULL DEFAULT 500000.00,
  designated_representative_name TEXT,
  designated_representative_role TEXT,
  last_synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nihms_designated_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  relationship TEXT NOT NULL,
  -- Section 6.10 Consent Rules: Distinguish Emergency Contact, Next of Kin, Parent/Guardian, LAR, Patient-Authorized
  category TEXT NOT NULL,
  can_receive_emergency_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  has_legal_consent_authority BOOLEAN NOT NULL DEFAULT FALSE,
  has_financial_reserve_authority BOOLEAN NOT NULL DEFAULT FALSE,
  authority_document_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nihms_emergency_communications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_number TEXT NOT NULL,
  hospital_id TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  initiated_by TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_category TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  channel TEXT NOT NULL,
  purpose TEXT NOT NULL,
  message_summary TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'Delivered',
  response_status TEXT NOT NULL DEFAULT 'Awaiting Response',
  consent_decision_notes TEXT,
  supporting_doc_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP WITH TIME ZONE
);
