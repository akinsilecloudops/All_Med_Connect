-- MODINSClinic Seed Data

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

-- Insert default custom roles
INSERT INTO custom_roles (name, description) VALUES
  ('Admin', 'System Administrator with overall access'),
  ('Doctor', 'Clinical Doctor'),
  ('Nurse', 'Clinical Nurse'),
  ('Lab Tech', 'Diagnostics Laboratory Technologist'),
  ('Pharmacist', 'Pharmacy and drug inventory manager'),
  ('Bursar', 'Bursar, Billing and accountant manager'),
  ('HR', 'Human Resources manager'),
  ('Support', 'Helpdesk and Customer service support handler'),
  ('Patient', 'Registered patient receiving treatment'),
  ('Auditor', 'Financial Auditor'),
  ('Dispatcher', 'Ambulance dispatcher'),
  ('Registrar', 'Registrar onboarding department agent')
ON CONFLICT (name) DO NOTHING;

-- Insert default role permissions
INSERT INTO role_permissions (role_name, permission_key, permission_value) VALUES
  -- Admin
  ('Admin', 'can_manage_users', TRUE),
  ('Admin', 'can_manage_permissions', TRUE),
  ('Admin', 'can_view_audit_logs', TRUE),
  ('Admin', 'can_view_clinical_records', TRUE),
  ('Admin', 'can_edit_clinical_records', TRUE),
  ('Admin', 'can_view_financials', TRUE),
  ('Admin', 'can_approve_invoices', TRUE),
  ('Admin', 'can_onboard_patients', TRUE),
  ('Admin', 'can_download_ehr', FALSE),
  ('Admin', 'can_add_vitals', TRUE),
  ('Admin', 'can_initiate_consent', TRUE),
  ('Admin', 'can_manage_schedules', TRUE),
  -- Doctor
  ('Doctor', 'can_manage_users', FALSE),
  ('Doctor', 'can_manage_permissions', FALSE),
  ('Doctor', 'can_view_audit_logs', FALSE),
  ('Doctor', 'can_view_clinical_records', TRUE),
  ('Doctor', 'can_edit_clinical_records', TRUE),
  ('Doctor', 'can_view_financials', FALSE),
  ('Doctor', 'can_approve_invoices', FALSE),
  ('Doctor', 'can_onboard_patients', FALSE),
  ('Doctor', 'can_download_ehr', FALSE),
  ('Doctor', 'can_add_vitals', TRUE),
  ('Doctor', 'can_initiate_consent', TRUE),
  -- Nurse
  ('Nurse', 'can_manage_users', FALSE),
  ('Nurse', 'can_manage_permissions', FALSE),
  ('Nurse', 'can_view_audit_logs', FALSE),
  ('Nurse', 'can_view_clinical_records', TRUE),
  ('Nurse', 'can_edit_clinical_records', TRUE),
  ('Nurse', 'can_view_financials', FALSE),
  ('Nurse', 'can_approve_invoices', FALSE),
  ('Nurse', 'can_onboard_patients', TRUE),
  ('Nurse', 'can_download_ehr', FALSE),
  ('Nurse', 'can_add_vitals', TRUE),
  ('Nurse', 'can_initiate_consent', TRUE),
  -- Registrar
  ('Registrar', 'can_manage_users', FALSE),
  ('Registrar', 'can_manage_permissions', FALSE),
  ('Registrar', 'can_view_audit_logs', FALSE),
  ('Registrar', 'can_view_clinical_records', FALSE),
  ('Registrar', 'can_edit_clinical_records', FALSE),
  ('Registrar', 'can_view_financials', FALSE),
  ('Registrar', 'can_approve_invoices', FALSE),
  ('Registrar', 'can_onboard_patients', TRUE),
  ('Registrar', 'can_download_ehr', FALSE),
  ('Registrar', 'can_add_vitals', FALSE),
  ('Registrar', 'can_initiate_consent', FALSE),
  -- Bursar
  ('Bursar', 'can_manage_users', FALSE),
  ('Bursar', 'can_manage_permissions', FALSE),
  ('Bursar', 'can_view_audit_logs', FALSE),
  ('Bursar', 'can_view_clinical_records', FALSE),
  ('Bursar', 'can_edit_clinical_records', FALSE),
  ('Bursar', 'can_view_financials', TRUE),
  ('Bursar', 'can_approve_invoices', TRUE),
  ('Bursar', 'can_onboard_patients', FALSE),
  ('Bursar', 'can_download_ehr', FALSE),
  ('Bursar', 'can_add_vitals', FALSE),
  ('Bursar', 'can_initiate_consent', FALSE),
  -- HR
  ('HR', 'can_manage_users', TRUE),
  ('HR', 'can_manage_permissions', FALSE),
  ('HR', 'can_view_audit_logs', FALSE),
  ('HR', 'can_view_clinical_records', FALSE),
  ('HR', 'can_edit_clinical_records', FALSE),
  ('HR', 'can_view_financials', FALSE),
  ('HR', 'can_approve_invoices', FALSE),
  ('HR', 'can_onboard_patients', FALSE),
  ('HR', 'can_download_ehr', FALSE),
  ('HR', 'can_add_vitals', FALSE),
  ('HR', 'can_initiate_consent', FALSE),
  ('HR', 'can_manage_schedules', TRUE),
  -- Patient
  ('Patient', 'can_manage_users', FALSE),
  ('Patient', 'can_manage_permissions', FALSE),
  ('Patient', 'can_view_audit_logs', FALSE),
  ('Patient', 'can_view_clinical_records', TRUE),
  ('Patient', 'can_edit_clinical_records', FALSE),
  ('Patient', 'can_view_financials', FALSE),
  ('Patient', 'can_approve_invoices', FALSE),
  ('Patient', 'can_onboard_patients', FALSE),
  ('Patient', 'can_download_ehr', TRUE),
  ('Patient', 'can_add_vitals', FALSE),
  ('Patient', 'can_initiate_consent', FALSE)
ON CONFLICT (role_name, permission_key) DO NOTHING;
-- Insert Mock Profiles
-- 1. Sys Admin
INSERT INTO profiles (email, full_name, role, department)
VALUES ('admin@modinsclinic.com', 'Dr. Adrian Sterling', 'SystemAdmin', 'Administration')
ON CONFLICT (email) DO NOTHING;

-- 2. Doctor
INSERT INTO profiles (email, full_name, role, department)
VALUES ('doctor@modinsclinic.com', 'Dr. Beatrice Vance', 'Doctor', 'Cardiology')
ON CONFLICT (email) DO NOTHING;

-- 3. Nurse
INSERT INTO profiles (email, full_name, role, department)
VALUES ('nurse@modinsclinic.com', 'Nurse Charles Dinsmore', 'Nurse', 'Emergency')
ON CONFLICT (email) DO NOTHING;

-- 4. Lab Tech
INSERT INTO profiles (email, full_name, role, department)
VALUES ('labtech@modinsclinic.com', 'Dr. Linda Patel', 'LabTech', 'Diagnostics')
ON CONFLICT (email) DO NOTHING;

-- 5. Pharmacist
INSERT INTO profiles (email, full_name, role, department)
VALUES ('pharmacist@modinsclinic.com', 'Philip Morris', 'Pharmacist', 'Pharmacy')
ON CONFLICT (email) DO NOTHING;

-- 6. Bursar
INSERT INTO profiles (email, full_name, role, department)
VALUES ('bursar@modinsclinic.com', 'Brian Miller', 'Bursar', 'Bursary & Accounts')
ON CONFLICT (email) DO NOTHING;

-- 7. HR Manager
INSERT INTO profiles (email, full_name, role, department)
VALUES ('hr@modinsclinic.com', 'Harriet Ross', 'HRManager', 'Human Resources')
ON CONFLICT (email) DO NOTHING;

-- 8. Support Handler
INSERT INTO profiles (email, full_name, role, department)
VALUES ('support@modinsclinic.com', 'Sarah Conner', 'SupportHandler', 'Helpdesk')
ON CONFLICT (email) DO NOTHING;

-- 9. Patient
INSERT INTO profiles (email, full_name, role, department)
VALUES ('patient@modinsclinic.com', 'Emma Watson', 'Patient', 'Cardiology')
ON CONFLICT (email) DO NOTHING;

-- 10. Dispatcher
INSERT INTO profiles (email, full_name, role, department)
VALUES ('dispatcher@modinsclinic.com', 'Frank Castle', 'AmbulanceDispatcher', 'Emergency')
ON CONFLICT (email) DO NOTHING;

-- 11. Registrar
INSERT INTO profiles (email, full_name, role, department)
VALUES ('registrar@modinsclinic.com', 'Regina Phalange', 'Registrar', 'Registration')
ON CONFLICT (email) DO NOTHING;


-- Insert Patient details
INSERT INTO patients (id, dob, gender, blood_group, genotype, allergies, address, emergency_contact_name, emergency_contact_phone, telemedicine_consent, consent_date)
VALUES (
  (SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), 
  '1992-04-15', 
  'Female', 
  'O+', 
  'AA', 
  ARRAY['Penicillin', 'Peanuts'], 
  '221B Baker St, London', 
  'John Watson', 
  '+1 555-987-6543', 
  true, 
  CURRENT_TIMESTAMP - INTERVAL '10 days'
)
ON CONFLICT (id) DO NOTHING;


-- Insert Pharmacy Inventory items
INSERT INTO inventory_items (name, sku, current_stock, reorder_threshold, selling_price, category, subcategory)
VALUES
('Paracetamol 500mg', 'DRUG-PCM-500', 1200, 100, 1.50, 'pharmaceutical', 'tablet'),
('Amoxicillin 250mg', 'DRUG-AMX-250', 450, 50, 4.20, 'pharmaceutical', 'tablet'),
('Ibuprofen 400mg', 'DRUG-IBU-400', 8, 20, 2.00, 'pharmaceutical', 'tablet'),
('Cough Syrup (Benylin)', 'DRUG-COUGH-BEN', 80, 15, 8.50, 'pharmaceutical', 'syrup')
ON CONFLICT (sku) DO NOTHING;

-- Insert Inventory Batches
INSERT INTO inventory_batches (item_id, batch_number, quantity, quantity_remaining, unit_cost, expiry_date)
VALUES
((SELECT id FROM inventory_items WHERE sku = 'DRUG-PCM-500'), 'B-PCM2026', 1200, 1200, 1.00, '2027-12-31'),
((SELECT id FROM inventory_items WHERE sku = 'DRUG-AMX-250'), 'B-AMX2026', 450, 450, 3.00, '2026-09-30'),
((SELECT id FROM inventory_items WHERE sku = 'DRUG-IBU-400'), 'B-IBU2025', 8, 8, 1.50, '2026-02-15'),
((SELECT id FROM inventory_items WHERE sku = 'DRUG-COUGH-BEN'), 'B-COUGH2026', 80, 80, 6.00, '2026-07-01')
ON CONFLICT (item_id, batch_number) DO NOTHING;


-- Insert Ambulances
INSERT INTO ambulances (plate_number, status, driver_id, paramedic_id, current_location)
VALUES
('MED-001-TX', 'available', (SELECT id FROM profiles WHERE email = 'dispatcher@modinsclinic.com'), (SELECT id FROM profiles WHERE email = 'nurse@modinsclinic.com'), ST_GeographyFromText('SRID=4326;POINT(3.3792 6.5244)')),
('MED-002-TX', 'maintenance', null, null, ST_GeographyFromText('SRID=4326;POINT(3.3850 6.5300)'))
ON CONFLICT (plate_number) DO NOTHING;

-- Insert Mock Continuation Notes
INSERT INTO continuation_notes (patient_id, note_text, recorded_by, note_date) VALUES
((SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), 'Patient presented with mild throat pain and headache. Prescribed paracetamol and advised warm saline rinses.', (SELECT id FROM profiles WHERE email = 'doctor@modinsclinic.com'), CURRENT_TIMESTAMP - INTERVAL '3 days'),
((SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), 'Patient reviews that headache has resolved but complaints of light cough persist. Added syrup Benylin.', (SELECT id FROM profiles WHERE email = 'doctor@modinsclinic.com'), CURRENT_TIMESTAMP - INTERVAL '1 day');

-- Insert Mock Patient Observations
INSERT INTO patient_observations (patient_id, recorded_at, blood_pressure, temperature, pulse, respiratory_rate, fluid_intake_mouth, fluid_intake_iv, fluid_output_urine, fluid_output_other, drugs, patient_condition, recorded_by) VALUES
((SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), CURRENT_TIMESTAMP - INTERVAL '12 hours', '120/80', 36.8, 72, 16, '200ml Water', 'None', '150ml', 'None', 'Paracetamol 500mg', 'Stable, sleeping comfortably', (SELECT id FROM profiles WHERE email = 'nurse@modinsclinic.com')),
((SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), CURRENT_TIMESTAMP - INTERVAL '6 hours', '122/82', 37.0, 75, 18, '150ml Tea', 'None', '200ml', 'None', 'Benylin Syrup 10ml', 'Alert, responsive, mild coughing', (SELECT id FROM profiles WHERE email = 'nurse@modinsclinic.com'));

-- Insert Mock Surgical Consent
INSERT INTO surgical_consents (patient_id, operation_name, anesthetic_type, discretion_agreement, consenter_name, consenter_signature, relationship_to_patient, consenter_address, consent_date, witness_name, created_by) VALUES
((SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), 'Appendectomy', 'General Anesthesia', true, 'Emma Watson', 'Emma Watson', 'Self', '221B Baker St, London', CURRENT_TIMESTAMP - INTERVAL '5 days', 'Dr. Beatrice Vance', (SELECT id FROM profiles WHERE email = 'doctor@modinsclinic.com'));

-- Insert Mock Diagnostic Request with Extended Form Details
INSERT INTO diagnostic_requests (patient_id, doctor_id, test_type, test_name, clinical_notes, estimated_cost, final_cost, lab_tech_id, status, results_text, results_data, is_abnormal, is_locked, specimen, moi_date, lab_no, date_received, date_dispatched, technologist_name, released_at) VALUES
(
  (SELECT id FROM profiles WHERE email = 'patient@modinsclinic.com'), 
  (SELECT id FROM profiles WHERE email = 'doctor@modinsclinic.com'), 
  'lab', 
  'Lipid Profile', 
  'Suspected hyperlipidemia', 
  50.00, 
  65.00, 
  (SELECT id FROM profiles WHERE email = 'labtech@modinsclinic.com'), 
  'completed', 
  'Cholesterol level is elevated. Suggest dietary modifications.', 
  '"Cholesterol: 240 mg/dL (Abnormal), Triglycerides: 160 mg/dL, HDL: 45 mg/dL"', 
  true, 
  false, 
  'Blood', 
  'Fasting - 12 hours', 
  'LAB-10293', 
  CURRENT_TIMESTAMP - INTERVAL '2 days', 
  CURRENT_TIMESTAMP - INTERVAL '1 day', 
  'Dr. Linda Patel', 
  CURRENT_TIMESTAMP - INTERVAL '1 day'
);
