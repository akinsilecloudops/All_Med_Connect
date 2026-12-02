# MODINSCLINIC Serverless USSD & 911-Like Ambulance Dispatch Architecture
**Engineering Blueprint & Production Implementation Guide — Version 2.0**

---

## 1. Executive Summary & V2.0 Architectural Enhancements

This engineering blueprint upgrades the **MODINSCLINIC Serverless USSD (`*384*400#` / `*384*911#`) & 911 Ambulance Dispatch Architecture** to **Version 2.0**, addressing five mission-critical clinical and security requirements:

1. **New Patient USSD Onboarding (`*384*400#` → Option 2)**: Enables unregistered callers on any GSM feature phone to self-onboard step-by-step without internet access, capturing **Full Name, Date of Birth, Gender, Blood Group & Genotype, Residential Address/LGA, Emergency Contact Full Name & Relationship, Emergency Contact Phone Number, and a 4-Digit USSD Security PIN**.
2. **USSD Login, PIN Verification & Patient Session Isolation (`*384*400#` → Option 3 & Option 4)**: Mirrors website authentication on USSD by requiring callers to authenticate with their **4-Digit USSD Security PIN** before accessing personal clinical data. Enforces a 3-attempt brute-force lockout (15-minute cooldown) and binds `session.authenticated = true` and `session.patientId` so patients can **only** view or modify their own biodata, emergency contacts, lab results, invoices, appointments, and AI clerking records.
3. **AI Clerking & Symptom Triage Module (`*384*400#` → Option 4 & Web `/api/clerking`)**: Guided pre-consultation symptom intake across both USSD and the Web Patient Portal that synthesizes structured **SOAP drafts (Subjective, Objective, Assessment, Plan)**, **Triage Priority (`Routine` / `Urgent` / `Emergent`)**, and **Differential Diagnoses**, syncing directly to the Doctor Consultation Workspace with one-click **"Import to SOAP"**.
4. **Full Ambulance Management Module (`*384*400#` → Option 5 & Web `/dashboard/ambulance`)**: Expands beyond emergency dialing to provide end-to-end **Ambulance Management**: live dispatch tracking by reference (`#EM-XXXX`) or caller phone, hospital fleet availability lookup, non-emergency inter-facility transfer requests, and PIN-authenticated paramedic CAD status progression (`DISPATCHED` → `EN_ROUTE` → `ARRIVED` → `COMPLETED`).
5. **Emergency Contacts Integrated into Patient Biodata**: Standardizes `emergency_contact_name`, `emergency_contact_relationship`, and `emergency_contact_phone` (alongside `ussd_pin`) across the PostgreSQL schema, USSD onboarding/profile screens, Patient Portal Biodata sidebar, Onboard Patient forms, and Doctor Workspace patient summary cards, with automatic SMS notification to the patient's Emergency Contact whenever a 911 SOS dispatch is triggered.
6. **"Other (Specify)" Emergency Triage Category (`OTHER_EMERGENCY` — Option `5` in 911 Triage)**: Extends the 911 Emergency Triage classification beyond standard categories (`1. Accident/Bleeding`, `2. Breathing/Chest`, `3. Maternity/Labor`, `4. Unconscious/Crit`) with **`5. Other (Specify)`**, prompting the caller to describe the exact emergency (e.g., *Snakebite, Acute Poisoning, Severe Burn, Pediatric Convulsion*) before capturing the pickup location.
7. **Multilingual USSD Engine (`English`, `Yorùbá`, `Hausa`, and `Igbo` — Root Option `7`)**: Enables local callers to navigate the entire USSD menu tree (`*384*400#` and `*384*911#`) in **English (`en`)**, **Yorùbá (`yo`)**, **Hausa (`ha`)**, or **Igbo (`ig`)**, persisting the caller's `preferredLanguage` on their patient record and active session while strictly respecting the 160-character GSM 03.38 limit.

---

## 2. System Topology & Security Architecture

```
+------------------------+        HTTPS POST (Form/JSON)        +-----------------------------------+
|  GSM Handset / Dialer  | -----------------------------------> |  Next.js Serverless USSD Gateway  |
|  *384*400# / *384*911# | <----------------------------------- |  POST /api/ussd                   |
+------------------------+        CON / END (<=160 chars)       +-----------------+-----------------+
                                                                                  |
                   +--------------------------------------------------------------+------------------------------+
                   |                                                              |                              |
                   v                                                              v                              v
+--------------------------------------+                     +------------------------------------+   +-----------------------+
|  Session & PIN Auth Guard (90s TTL)  |                     |  AI Clerking & SOAP Engine         |   |  911 CAD & Fleet      |
|  - MSISDN Normalization (+234...)    |                     |  POST /api/clerking (Gemini 2.5)   |   |  Dispatcher Engine    |
|  - 4-Digit PIN Verification          |                     |  - Chief Complaint & Duration      |   |  - Nearest Unit Match |
|  - 3-Strike Lockout (15m Cooldown)   |                     |  - Triage Acuity Classification    |   |  - Kin SMS Alert      |
|  - Strict Isolation:                 |                     |  - Structured SOAP Synthesis       |   |  - Crew PIN (9110)    |
|    session.patientId === record.id   |                     +------------------------------------+   +-----------------------+
+--------------------------------------+
```

---

## 3. Complete USSD Menu Tree (`*384*400#` & `*384*911#`)

Every USSD screen strictly obeys the **160-character GSM 03.38 limit** (`enforceGsmLimit`) and supports universal navigation tokens **`0` (Step Back 1 Level)** and **`00` (Return to Main Menu)**.

### Root Menu (`*384*400#` — English, Yorùbá, Hausa & Igbo)
```text
[English]                     [Yorùbá]                      [Hausa]                       [Igbo]
CON MODINSCLINIC USSD         CON MODINSCLINIC USSD         CON MODINSCLINIC USSD         CON MODINSCLINIC USSD
1. 911 Emergency SOS          1. Pajawiri 911 SOS           1. Gaggawa 911 SOS            1. Mberede 911 SOS
2. Patient Onboard            2. Iforukosile Titun          2. Rijistar Mara Lafiya       2. Debanye Aha Ohuru
3. Patient Login(PIN)         3. Wole Alaisan(PIN)          3. Shiga da PIN               3. Banye Onye Oria(PIN)
4. AI Clerking                4. Ayewo Aarun AI             4. Binciken AI Triage         4. Nyocha Oria AI
5. Ambulance Mgmt             5. Isakoso Ambulance          5. Motar Ambulance            5. Ugboala Ambulance
6. Clinics/Referrals          6. Ile-Iwosan/Oogun           6. Asibiti da Magani          6. Uloogwu & Ogwu
7. Lang/Ede/Harshe            7. Yi Ede Pada                7. Sauya Harshe               7. Gbanwee Asusu
```

### Module 1: 911 Emergency Ambulance SOS (`*384*911#` Fast-Path or Root `1`)
- **Zero-Barrier Life-Safety Access**: Bypasses PIN entry during a medical crisis while automatically resolving the caller's saved residential address and Emergency Contact if their MSISDN is registered.
- **Step 1 (Triage Category — Including `5. Other`)**:
  - `1. Accident/Bleeding` (`1. Ijamba/Eje Sisan` / `1. Hadari/Zubar Jini` / `1. Ihe Mberede/Obara`)
  - `2. Breathing/Chest` (`2. Emi/Inira Aya` / `2. Numfashi/Kirji` / `2. Ume/Mgbu Obi`)
  - `3. Maternity/Labor` (`3. Ikunle/Abiyamo` / `3. Haihuwa/Nakuda` / `3. Omumu Nwa/Ime`)
  - `4. Unconscious/Crit` (`4. Daku/Alaare Gan` / `4. Suma/Mai Tsanani` / `4. Atufuru Uche/Oke Oria`)
  - `5. Other (Specify)` (`5. Omiran (Salaye)` / `5. Wani Abu (Bayyana)` / `5. Nke Ozo (Kowaa)`) — Prompts caller to specify the nature of the emergency (e.g., *Snakebite, Poisoning, Severe Burn, Convulsion*) and stores `triageCategory: 'OTHER_EMERGENCY'` with `triageLabel: 'Other: <description>'`.
- **Step 2 (Pickup Location)**:
  - If registered: `1. Saved: <Patient Address>` or `2. Enter Landmark/LGA`
  - If unregistered: Prompts for `Pickup Landmark & Area`
- **Terminal Dispatch (`END`)**: Assigns nearest available ambulance unit, generates reference `#EM-XXXX`, and dispatches an automated alert to the patient's **Emergency Contact (`emergencyContact` / `emergencyPhone`)**.

### Module 2: New Patient USSD Onboarding (Root `2`)
Allows any unregistered patient to create a complete EHR profile and USSD login credential in 7 guided steps:
1. **Step 1/7**: Full Name (e.g., `Chinedu Okafor`)
2. **Step 2/7**: Date of Birth & Gender (`YYYY-MM-DD M/F`, e.g., `1995-08-20 M`)
3. **Step 3/7**: Blood Group & Genotype (`1. O+ AA`, `2. O+ AS`, `3. A+ AA`, `4. B+ AA`, `5. O- AA`, `6. Other`)
4. **Step 4/7**: Residential Address & LGA (e.g., `14 Ring Road, Ibadan SW`)
5. **Step 5/7**: **Emergency Contact Full Name & Relationship** (e.g., `Ngozi Okafor, Sister`)
6. **Step 6/7**: **Emergency Contact Phone Number** (e.g., `08031112233`)
7. **Step 7/7**: **Create 4-Digit USSD Security PIN** (e.g., `4321`)
- **Terminal Confirmation (`END`)**: Issues unique Patient ID (`PAT-XXXX`), binds the caller's phone number, stores Emergency Contact metadata, and activates their 4-digit PIN.

### Module 3: Patient Login & My Records — PIN Verified & Isolated (Root `3`)
- **Authentication Gate**: Prompts `Enter 4-Digit USSD PIN:`. Verifies against the caller's registered profile. Locks account for 15 minutes after 3 consecutive failed attempts.
- **Session Ownership Guard**: Queries are strictly scoped to `session.patientId`. A caller can never query another patient's folder.
- **Authenticated Sub-Menu**:
  - `1. Biodata & Emerg Contact`: Displays patient's Blood Group/Genotype, Address, Emergency Contact Name, Relationship, and Emergency Phone.
  - `2. Lab & Clinical Results`: Displays the patient's latest released diagnostic findings and upcoming doctor appointment.
  - `3. Bills & Invoices`: Displays the patient's invoice balance and settlement status.
  - `4. Book/View Queue`: Books an outpatient department queue token (`General OPD`, `Cardiology`, `Maternal/ANC`, `Pediatrics`) and issues token `#Q-XX`.
  - `5. Update Kin / PIN`: Allows the authenticated patient to update their **Emergency Contact (Name, Relationship, Phone)** or rotate their **4-Digit USSD Security PIN**.

### Module 4: AI Clerking & Symptom Triage — PIN Verified (Root `4`)
- **Authentication Gate**: Requires 4-Digit USSD PIN verification so the resulting AI Clerking record is securely attached to the authenticated patient's EHR.
- **Sub-Menu**:
  - `1. Start Symptom Intake`:
    - **Step 1/3**: Chief Complaint (free text, e.g., `Chest pain`, `Fever & chills`)
    - **Step 2/3**: Duration & Severity (`1. <24h Mild`, `2. 1-3d Moderate`, `3. >3d Severe`, `4. Sudden Critical`)
    - **Step 3/3**: Associated Symptoms (`1. Fever/Chills`, `2. Nausea/Dizzy`, `3. BreathShort`, `4. None`)
    - **Terminal Synthesis (`END`)**: Synthesizes pre-consultation SOAP note + triage priority (`ROUTINE`, `URGENT`, `EMERGENT`), saves reference `#CLK-XXXX`, and pushes immediately to the **Doctor Clinical Workspace**.
  - `2. View Last AI Triage`: Displays the patient's most recent AI Clerking triage status and pre-consultation plan.

### Module 5: Ambulance Management Module (Root `5`)
- `1. Track Dispatch (#EM-XXXX)`: Look up real-time status, assigned unit plate number, destination, and ETA by reference code or caller phone.
- `2. Hospital Fleet Status`: Displays live ambulance availability (`Available / Total Units`) across regional trauma centers (`UCH Ibadan`, `Adeoyo Hosp`, `RingRd State`).
- `3. Crew Status Update (PIN)`: Paramedic/driver workflow protected by Crew PIN (`9110`) to transition active dispatches through `1. EN_ROUTE`, `2. ARRIVED ON SCENE`, and `3. COMPLETED HANDOVER`.
- `4. Request Non-Emerg Transfer`: Books scheduled inter-facility patient transport.

### Module 6: Find Open Clinics, Drug Stock & Referrals (Root `6`)
- `1. Open Emergency Hospitals`: Lists 24/7 emergency hospitals with open ER bed counts.
- `2. Check Essential Drug Stock`: Real-time stock availability for essential medications and anti-venom/insulin.
- `3. Lookup Referral Code`: Verifies inter-hospital referral codes (e.g., `REF-204`) and receiving specialty unit status.

---

## 4. Database Schema Provisions (`supabase/schema.sql`)

The PostgreSQL schema in [`supabase/schema.sql`](file:///c:/Users/USER/Desktop/MODINSHMS/supabase/schema.sql) provisions all required columns and tables:

- **`patients` Table Enhancements**:
  - `lga TEXT`
  - `emergency_contact_name TEXT`
  - `emergency_contact_phone TEXT`
  - `emergency_contact_relationship TEXT`
  - `ussd_pin VARCHAR(10)` & `ussd_pin_hash TEXT`
  - `ussd_failed_attempts INTEGER NOT NULL DEFAULT 0`
  - `ussd_locked_until TIMESTAMP WITH TIME ZONE`
  - `onboarded_via TEXT DEFAULT 'web'` (`'web' | 'ussd' | 'staff'`)
- **`ai_clerking_records` Table**: Stores Web and USSD AI Clerking intakes (`chief_complaint`, `symptom_duration`, `severity`, `associated_symptoms`, `triage_priority`, `ai_summary`, `soap_draft`, `differential_diagnoses`, `recommended_actions`, `status`).
- **`ussd_sessions` Table**: Tracks stateful USSD sessions (`session_id`, `phone_number`, `patient_id`, `authenticated`, `current_flow`, `session_payload`, `expires_at`).
- **`outpatient_queues` Table**: Stores USSD and web outpatient queue tokens (`token_number`, `department`, `estimated_wait_mins`, `status`).
- **`module_name` Enum**: Explicitly registers `'ambulance'`, `'ai_clerking'`, and `'ussd_portal'`.

