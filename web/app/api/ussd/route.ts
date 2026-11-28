import { NextRequest, NextResponse } from 'next/server';
import {
  parseUssdNavigation,
  enforceGsmLimit,
  normalizePhone,
  ussdStore,
  synthesizeAIClerking,
  UssdPatientRecord,
  UssdDispatchRecord,
  UssdLanguage,
  USSD_LANGUAGE_LABELS,
  USSD_I18N,
} from '@/lib/ussd/ussd-utils';

/**
 * GET /api/ussd
 * Returns live USSD state (registered USSD patients, active dispatches, AI clerking intakes, and hospital fleet)
 * so the web Ambulance CAD console, Patient Portal, and Doctor Workspace can synchronize with USSD activity.
 */
export async function GET() {
  return NextResponse.json({
    patients: Array.from(ussdStore.patients.values()),
    dispatches: Array.from(ussdStore.dispatches.values()),
    clerking: ussdStore.clerking,
    hospitals: ussdStore.hospitals,
  });
}

/**
 * POST /api/ussd
 * Africa's Talking Serverless USSD Gateway & 911 CAD Webhook
 * Accepts both 'application/x-www-form-urlencoded' (Africa's Talking production format)
 * and 'application/json' (Web Handset Simulator).
 * Supports English ('en'), Yorùbá ('yo'), and Hausa ('ha').
 */
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let sessionId = '';
    let serviceCode = '*384*400#';
    let phoneNumber = '+2348031234567';
    let rawText = '';
    let requestedLang: UssdLanguage | undefined;

    if (contentType.includes('application/json')) {
      const body = await req.json();
      sessionId = String(body.sessionId || `sess-${Date.now()}`);
      serviceCode = String(body.serviceCode || '*384*400#');
      phoneNumber = normalizePhone(String(body.phoneNumber || '+2348031234567'));
      rawText = String(body.text || '');
      if (body.lang === 'en' || body.lang === 'yo' || body.lang === 'ha' || body.lang === 'ig') {
        requestedLang = body.lang;
      }
    } else {
      const formData = await req.formData();
      sessionId = String(formData.get('sessionId') || `sess-${Date.now()}`);
      serviceCode = String(formData.get('serviceCode') || '*384*400#');
      phoneNumber = normalizePhone(String(formData.get('phoneNumber') || '+2348031234567'));
      rawText = String(formData.get('text') || '');
      const formLang = formData.get('lang');
      if (formLang === 'en' || formLang === 'yo' || formLang === 'ha' || formLang === 'ig') {
        requestedLang = formLang;
      }
    }

    const nav = parseUssdNavigation(rawText, serviceCode);
    const callerPatient = ussdStore.patients.get(phoneNumber);

    // Maintain session state in memory store (90s TTL)
    let session = ussdStore.sessions.get(sessionId);
    if (!session) {
      session = {
        sessionId,
        phoneNumber,
        serviceCode,
        lang: requestedLang || callerPatient?.preferredLanguage || 'en',
        langSelectedViaMenu: false,
        authenticated: false,
        patientId: callerPatient?.id,
        patientName: callerPatient?.fullName,
        lastActivityAt: Date.now(),
        expiresAt: Date.now() + 90_000,
      };
      ussdStore.sessions.set(sessionId, session);
    } else {
      session.lastActivityAt = Date.now();
      session.expiresAt = Date.now() + 90_000;
      if (requestedLang && !session.langSelectedViaMenu) {
        session.lang = requestedLang;
      }
    }

    const t = USSD_I18N[session.lang || 'en'];

    const reply = (prefix: 'CON' | 'END', text: string) => {
      const payload = enforceGsmLimit(prefix, text);
      return new NextResponse(payload, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Ussd-Lang': session!.lang,
        },
      });
    };

    // Helper for PIN verification & brute-force lockout protection
    const verifyPinOrPrompt = (pinCandidate: string | undefined, promptTitle: string): {
      verified: boolean;
      response?: NextResponse;
      patient?: UssdPatientRecord;
    } => {
      if (!callerPatient) {
        return {
          verified: false,
          response: reply('CON', t.unregisteredPhone),
        };
      }

      if (callerPatient.lockedUntil && callerPatient.lockedUntil > Date.now()) {
        const minsLeft = Math.ceil((callerPatient.lockedUntil - Date.now()) / 60000);
        return {
          verified: false,
          response: reply('END', t.securityLock(minsLeft)),
        };
      }

      if (!pinCandidate) {
        return {
          verified: false,
          response: reply('CON', t.pinPrompt(promptTitle, callerPatient.fullName)),
        };
      }

      if (pinCandidate.trim() !== callerPatient.ussdPin) {
        callerPatient.failedAttempts = (callerPatient.failedAttempts || 0) + 1;
        if (callerPatient.failedAttempts >= 3) {
          callerPatient.lockedUntil = Date.now() + 15 * 60 * 1000;
          return {
            verified: false,
            response: reply('END', t.accountLocked15m),
          };
        }
        const left = 3 - callerPatient.failedAttempts;
        return {
          verified: false,
          response: reply('CON', t.invalidPinRetries(left)),
        };
      }

      // Reset failed attempts & bind authenticated patientId to session
      callerPatient.failedAttempts = 0;
      callerPatient.lockedUntil = undefined;
      session!.authenticated = true;
      session!.patientId = callerPatient.id;
      session!.patientName = callerPatient.fullName;

      return { verified: true, patient: callerPatient };
    };

    // =========================================================================
    // LEVEL 0: ROOT MENU (*384*400#)
    // =========================================================================
    if (nav.length === 0) {
      return reply('CON', t.rootMenu);
    }

    const rootChoice = nav[0];

    // =========================================================================
    // OPTION 7: MULTILINGUAL LANGUAGE SWITCHER (ENGLISH, YORÙBÁ, HAUSA, IGBO)
    // =========================================================================
    if (rootChoice === '7') {
      if (nav.length === 1) {
        return reply('CON', t.langMenu);
      }

      const langMap: Record<string, UssdLanguage> = {
        '1': 'en',
        '2': 'yo',
        '3': 'ha',
        '4': 'ig',
      };
      const chosenLang = langMap[nav[1]];
      if (!chosenLang) {
        return reply('CON', t.invalidMenuChoice);
      }

      session.lang = chosenLang;
      session.langSelectedViaMenu = true;
      if (callerPatient) {
        callerPatient.preferredLanguage = chosenLang;
      }

      const nextDict = USSD_I18N[chosenLang];
      return reply('CON', nextDict.langUpdated(USSD_LANGUAGE_LABELS[chosenLang]));
    }

    // =========================================================================
    // OPTION 1: 911 EMERGENCY AMBULANCE DISPATCH (FAST-PATH + 5. OTHER TRIAGE)
    // =========================================================================
    if (rootChoice === '1') {
      const triageMap: Record<string, { code: UssdDispatchRecord['triageCategory']; label: string }> = {
        '1': { code: 'TRAUMA_BLEEDING', label: t.triageLabels['1'] },
        '2': { code: 'CARDIAC_BREATHING', label: t.triageLabels['2'] },
        '3': { code: 'MATERNITY_LABOR', label: t.triageLabels['3'] },
        '4': { code: 'UNCONSCIOUS_CRITICAL', label: t.triageLabels['4'] },
        '5': { code: 'OTHER_EMERGENCY', label: t.triageLabels['5'] },
      };

      if (nav.length === 1) {
        return reply('CON', t.triageMenu);
      }

      const triage = triageMap[nav[1]];
      if (!triage) {
        return reply('CON', t.invalidTriage);
      }

      // If caller selected '5. Other (Specify)', collect custom emergency description first
      const isOtherTriage = nav[1] === '5';
      if (isOtherTriage && nav.length === 2) {
        return reply('CON', t.otherTriagePrompt);
      }

      const resolvedTriageLabel = isOtherTriage
        ? `Other: ${nav[2].trim().slice(0, 32)}`
        : triage.label;
      const locNav = isOtherTriage ? nav.slice(3) : nav.slice(2);

      if (locNav.length === 0) {
        if (callerPatient?.address) {
          return reply('CON', t.pickupSavedOrNew(callerPatient.address));
        }
        return reply('CON', t.pickupLandmarkPrompt);
      }

      let locationText = '';
      if (callerPatient?.address) {
        if (locNav[0] === '1') {
          locationText = callerPatient.address;
        } else if (locNav[0] === '2') {
          if (locNav.length === 1) {
            return reply('CON', t.pickupLandmarkPrompt);
          }
          locationText = locNav[1];
        } else {
          locationText = locNav[0];
        }
      } else {
        locationText = locNav[0];
      }

      // Create Emergency Dispatch & notify emergency contact
      const refNum = `EM-${Math.floor(1000 + Math.random() * 8999)}`;
      const hospital = ussdStore.hospitals[0];
      const availAmb =
        hospital.ambulances.find((a) => a.status === 'AVAILABLE') || hospital.ambulances[0];

      const newDispatch: UssdDispatchRecord = {
        referenceCode: refNum,
        callerPhone: phoneNumber,
        patientId: callerPatient?.id,
        patientName: callerPatient?.fullName || `Caller ${phoneNumber.slice(-4)}`,
        emergencyContactNotify: callerPatient
          ? `${callerPatient.emergencyContact} (${callerPatient.emergencyPhone})`
          : undefined,
        triageCategory: triage.code,
        triageLabel: resolvedTriageLabel,
        locationText,
        hospitalName: hospital.name,
        ambulancePlate: availAmb.plateNumber,
        crewPin: '9110',
        etaMinutes: availAmb.etaBaseMins,
        status: 'EN_ROUTE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      ussdStore.dispatches.set(refNum, newDispatch);

      const kinAlert = callerPatient?.emergencyContact
        ? `\nKin SMS->${callerPatient.emergencyContact.split(' ')[0]}`
        : '';

      return reply(
        'END',
        t.sosDispatched(
          refNum,
          availAmb.plateNumber,
          hospital.name,
          locationText,
          availAmb.etaBaseMins,
          kinAlert
        )
      );
    }

    // =========================================================================
    // OPTION 2: NEW PATIENT USSD ONBOARDING (WITH EMERGENCY CONTACTS & PIN)
    // =========================================================================
    if (rootChoice === '2') {
      if (callerPatient && nav.length === 1) {
        return reply('CON', t.alreadyRegistered(callerPatient.fullName, callerPatient.patientCode));
      }

      // Normalize steps whether new or choosing '1' to re-onboard
      const steps = callerPatient ? nav.slice(2) : nav.slice(1);

      if (steps.length === 0) {
        return reply('CON', t.onboardStep1Name);
      }
      if (steps.length === 1) {
        return reply('CON', t.onboardStep2Dob);
      }
      if (steps.length === 2) {
        return reply('CON', t.onboardStep3Blood);
      }
      if (steps.length === 3) {
        return reply('CON', t.onboardStep4Address);
      }
      if (steps.length === 4) {
        return reply('CON', t.onboardStep5KinName);
      }
      if (steps.length === 5) {
        return reply('CON', t.onboardStep6KinPhone);
      }
      if (steps.length === 6) {
        return reply('CON', t.onboardStep7Pin);
      }

      const fullName = steps[0].trim();
      const dobParts = steps[1].trim().split(/\s+/);
      const dob = dobParts[0] || '1990-01-01';
      const gender = (dobParts[1] || 'U').toUpperCase().startsWith('F') ? 'Female' : 'Male';

      const bgMap: Record<string, { bg: string; gt: string }> = {
        '1': { bg: 'O+', gt: 'AA' },
        '2': { bg: 'O+', gt: 'AS' },
        '3': { bg: 'A+', gt: 'AA' },
        '4': { bg: 'B+', gt: 'AA' },
        '5': { bg: 'O-', gt: 'AA' },
        '6': { bg: 'Unknown', gt: 'Unknown' },
      };
      const bgSelection = bgMap[steps[2]] || { bg: 'O+', gt: 'AA' };
      const addressRaw = steps[3].trim();
      const emergRaw = steps[4].trim();
      const [emergName, emergRel] = emergRaw.includes(',')
        ? emergRaw.split(',').map((s) => s.trim())
        : [emergRaw, 'Next of Kin'];
      const emergPhone = normalizePhone(steps[5].trim());
      const pin = steps[6].trim().replace(/\D/g, '').slice(0, 4) || '1234';

      const patCode = callerPatient?.patientCode || `PAT-${Math.floor(1000 + Math.random() * 8999)}`;
      const newRecord: UssdPatientRecord = {
        id: callerPatient?.id || `patient-ussd-${Date.now()}`,
        patientCode: patCode,
        phoneNumber,
        fullName,
        dob,
        gender,
        bloodGroup: bgSelection.bg,
        genotype: bgSelection.gt,
        address: addressRaw,
        lga: addressRaw.split(',').pop()?.trim() || 'Ibadan North',
        emergencyContact: emergName,
        emergencyRelationship: emergRel,
        emergencyPhone: emergPhone,
        ussdPin: pin,
        preferredLanguage: session.lang,
        failedAttempts: 0,
        createdAt: new Date().toISOString(),
        labSummary: 'No pending lab results',
        invoiceSummary: 'Balance: $0.00 (Cleared)',
        nextAppointment: 'None scheduled',
      };

      ussdStore.patients.set(phoneNumber, newRecord);
      session.authenticated = true;
      session.patientId = newRecord.id;
      session.patientName = newRecord.fullName;

      return reply('END', t.onboardComplete(patCode, fullName, emergName, emergRel));
    }

    // =========================================================================
    // OPTION 3: PATIENT LOGIN & MY RECORDS (PIN VERIFIED & SESSION ISOLATED)
    // =========================================================================
    if (rootChoice === '3') {
      const pinCheck = verifyPinOrPrompt(nav[1], t.portalLoginTitle);
      if (!pinCheck.verified || !pinCheck.patient) {
        return pinCheck.response!;
      }

      const pat = pinCheck.patient;

      // Strict Session Ownership Guard: caller can ONLY access records bound to session.patientId
      if (!session.authenticated || session.patientId !== pat.id) {
        return reply('END', `UNAUTHORIZED: Session patient mismatch.`);
      }

      if (nav.length === 2) {
        return reply('CON', t.portalMenu(pat.fullName.split(' ')[0], pat.patientCode));
      }

      const portalOpt = nav[2];

      // 3 -> 1: View Own Biodata & Emergency Contacts
      if (portalOpt === '1') {
        return reply(
          'CON',
          `${pat.fullName} (${pat.bloodGroup}/${pat.genotype})\nAddr: ${pat.address.slice(0, 24)}\nKin: ${pat.emergencyContact} (${pat.emergencyRelationship})\nTel: ${pat.emergencyPhone}\n0. Back`
        );
      }

      // 3 -> 2: View Own Lab & Clinical Results
      if (portalOpt === '2') {
        return reply(
          'CON',
          `EHR & LAB (${pat.patientCode}):\nLab: ${pat.labSummary || 'Normal'}\nAppt: ${pat.nextAppointment || 'None'}\n0. Back 00. Menu`
        );
      }

      // 3 -> 3: View Own Bills & Invoices
      if (portalOpt === '3') {
        return reply(
          'CON',
          `BILLING (${pat.patientCode}):\n${pat.invoiceSummary || 'No unpaid bills'}\nPay via Web Portal or Hospital Bursary.\n0. Back`
        );
      }

      // 3 -> 4: Book Outpatient Queue Token (Authenticated Patient)
      if (portalOpt === '4') {
        if (nav.length === 3) {
          return reply('CON', t.portalQueueMenu);
        }
        const deptMap: Record<string, string> = {
          '1': 'General OPD',
          '2': 'Cardiology',
          '3': 'Maternal/ANC',
          '4': 'Pediatrics',
        };
        const dept = deptMap[nav[3]] || 'General OPD';
        const token = `Q-${Math.floor(10 + Math.random() * 89)}`;
        pat.nextAppointment = `${dept} (Token ${token})`;
        return reply('END', t.portalQueueBooked(dept, pat.fullName, token));
      }

      // 3 -> 5: Update Emergency Contact or PIN
      if (portalOpt === '5') {
        if (nav.length === 3) {
          return reply('CON', t.portalSecurityMenu);
        }
        if (nav[3] === '1') {
          if (nav.length === 4) {
            return reply('CON', t.portalKinPrompt);
          }
          const parts = nav[4].split(',').map((s) => s.trim());
          pat.emergencyContact = parts[0] || pat.emergencyContact;
          pat.emergencyRelationship = parts[1] || pat.emergencyRelationship;
          if (parts[2]) pat.emergencyPhone = normalizePhone(parts[2]);
          return reply(
            'END',
            t.portalKinUpdated(pat.emergencyContact, pat.emergencyRelationship, pat.emergencyPhone)
          );
        }
        if (nav[3] === '2') {
          if (nav.length === 4) {
            return reply('CON', t.portalPinPrompt);
          }
          const newPin = nav[4].replace(/\D/g, '').slice(0, 4);
          if (newPin.length !== 4) {
            return reply('CON', t.portalPinMustBe4);
          }
          pat.ussdPin = newPin;
          return reply('END', t.portalPinUpdated);
        }
      }

      return reply('CON', t.invalidMenuChoice);
    }

    // =========================================================================
    // OPTION 4: AI CLERKING & SYMPTOM TRIAGE (PIN VERIFIED)
    // =========================================================================
    if (rootChoice === '4') {
      const pinCheck = verifyPinOrPrompt(nav[1], t.clerkingLoginTitle);
      if (!pinCheck.verified || !pinCheck.patient) {
        return pinCheck.response!;
      }

      const pat = pinCheck.patient;

      if (nav.length === 2) {
        return reply('CON', t.clerkingMenu(pat.fullName.split(' ')[0]));
      }

      if (nav[2] === '2') {
        const last = ussdStore.clerking.find((c) => c.patientId === pat.id);
        if (!last) {
          return reply('CON', t.clerkingNone);
        }
        return reply(
          'CON',
          `Ref ${last.referenceCode} [${last.triagePriority}]:\n${last.chiefComplaint.slice(0, 45)}\nPlan: ${last.soapDraft.plan.slice(0, 50)}\n0. Back`
        );
      }

      if (nav[2] === '1') {
        if (nav.length === 3) {
          return reply('CON', t.clerkingStep1Complaint);
        }
        if (nav.length === 4) {
          return reply('CON', t.clerkingStep2DurSev);
        }
        if (nav.length === 5) {
          return reply('CON', t.clerkingStep3Assoc);
        }

        const complaint = nav[3].trim();
        const durSevMap: Record<
          string,
          { duration: string; severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical' }
        > = {
          '1': { duration: '< 24 hours', severity: 'Mild' },
          '2': { duration: '1 - 3 days', severity: 'Moderate' },
          '3': { duration: '> 3 days', severity: 'Severe' },
          '4': { duration: 'Sudden onset', severity: 'Critical' },
        };
        const assocMap: Record<string, string[]> = {
          '1': ['Fever', 'Chills'],
          '2': ['Nausea', 'Dizziness'],
          '3': ['Shortness of breath', 'Chest tightness'],
          '4': [],
        };

        const ds = durSevMap[nav[4]] || { duration: '2 days', severity: 'Moderate' };
        const assoc = assocMap[nav[5]] || [];

        const synthesis = synthesizeAIClerking({
          patientName: pat.fullName,
          bloodGroup: pat.bloodGroup,
          genotype: pat.genotype,
          chiefComplaint: complaint,
          duration: ds.duration,
          severity: ds.severity,
          associatedSymptoms: assoc,
        });

        const refCode = `CLK-${Math.floor(1000 + Math.random() * 8999)}`;
        ussdStore.clerking.unshift({
          id: `clerk-${Date.now()}`,
          referenceCode: refCode,
          patientId: pat.id,
          patientName: pat.fullName,
          phoneNumber: pat.phoneNumber,
          chiefComplaint: complaint,
          duration: ds.duration,
          severity: ds.severity,
          associatedSymptoms: assoc,
          triagePriority: synthesis.triagePriority,
          aiSummary: synthesis.aiSummary,
          soapDraft: synthesis.soapDraft,
          createdAt: new Date().toISOString(),
        });

        return reply(
          'END',
          t.clerkingSaved(refCode, synthesis.triagePriority.toUpperCase(), pat.fullName.split(' ')[0])
        );
      }
    }

    // =========================================================================
    // OPTION 5: AMBULANCE MANAGEMENT MODULE
    // =========================================================================
    if (rootChoice === '5') {
      if (nav.length === 1) {
        return reply('CON', t.ambulanceMenu);
      }

      const ambChoice = nav[1];

      // 5 -> 1: Track Active Dispatch
      if (ambChoice === '1') {
        if (nav.length === 2) {
          const callerDispatch = Array.from(ussdStore.dispatches.values()).find(
            (d) => d.callerPhone === phoneNumber
          );
          const hint = callerDispatch ? ` (e.g. ${callerDispatch.referenceCode})` : ' (e.g. EM-4092)';
          return reply('CON', t.ambulanceTrackPrompt(hint));
        }

        const query = nav[2].trim().toUpperCase();
        let dispatch: UssdDispatchRecord | undefined;
        if (query === '1') {
          dispatch = Array.from(ussdStore.dispatches.values()).find(
            (d) => d.callerPhone === phoneNumber
          );
        } else {
          const cleanRef = query.replace(/^#/, '');
          dispatch = ussdStore.dispatches.get(cleanRef);
        }

        if (!dispatch) {
          return reply('CON', t.ambulanceNotFound);
        }

        return reply(
          'END',
          `Ref #${dispatch.referenceCode}: ${dispatch.status}\nUnit: ${dispatch.ambulancePlate} (${dispatch.hospitalName})\nDest: ${dispatch.locationText.slice(0, 22)}\nETA: ${dispatch.etaMinutes}m`
        );
      }

      // 5 -> 2: Hospital Fleet Status
      if (ambChoice === '2') {
        const lines = ussdStore.hospitals
          .map((h, i) => `${i + 1}. ${h.name}: ${h.availableUnits}/${h.totalUnits} Free`)
          .join('\n');
        return reply('CON', `LIVE FLEET:\n${lines}\n0. Back 00. Menu`);
      }

      // 5 -> 3: Paramedic / Driver Status Update (Crew PIN: 9110)
      if (ambChoice === '3') {
        if (nav.length === 2) {
          return reply('CON', t.ambulanceCrewPinPrompt);
        }
        if (nav[2].trim() !== '9110') {
          return reply('CON', t.ambulanceCrewPinInvalid);
        }
        if (nav.length === 3) {
          return reply('CON', t.ambulanceRefPrompt);
        }
        const ref = nav[3].trim().toUpperCase().replace(/^#/, '');
        const dispatch = ussdStore.dispatches.get(ref);
        if (!dispatch) {
          return reply('CON', t.ambulanceNotFound);
        }
        if (nav.length === 4) {
          return reply('CON', t.ambulanceUpdateMenu(ref, dispatch.ambulancePlate));
        }
        const statusMap: Record<string, UssdDispatchRecord['status']> = {
          '1': 'EN_ROUTE',
          '2': 'ARRIVED',
          '3': 'COMPLETED',
        };
        const nextStatus = statusMap[nav[4]] || 'EN_ROUTE';
        dispatch.status = nextStatus;
        dispatch.etaMinutes = nextStatus === 'ARRIVED' || nextStatus === 'COMPLETED' ? 0 : 5;
        dispatch.updatedAt = new Date().toISOString();

        return reply(
          'END',
          `CAD Updated: #${ref} (${dispatch.ambulancePlate}) is now ${nextStatus}.`
        );
      }

      // 5 -> 4: Request Non-Emergency Patient Transfer
      if (ambChoice === '4') {
        if (nav.length === 2) {
          return reply('CON', t.ambulanceTransferPrompt);
        }
        const refNum = `EM-${Math.floor(1000 + Math.random() * 8999)}`;
        ussdStore.dispatches.set(refNum, {
          referenceCode: refNum,
          callerPhone: phoneNumber,
          patientId: callerPatient?.id,
          patientName: callerPatient?.fullName || `Transfer ${phoneNumber.slice(-4)}`,
          triageCategory: 'OTHER_EMERGENCY',
          triageLabel: 'Inter-Facility Transfer',
          locationText: nav[2].trim(),
          hospitalName: 'Adeoyo Hosp',
          ambulancePlate: 'MED-005-TX',
          crewPin: '9110',
          etaMinutes: 12,
          status: 'DISPATCHED',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        return reply('END', t.ambulanceTransferBooked(refNum));
      }
    }

    // =========================================================================
    // OPTION 6: FIND OPEN CLINICS, DRUG STOCK & REFERRALS
    // =========================================================================
    if (rootChoice === '6') {
      if (nav.length === 1) {
        return reply('CON', t.clinicsMenu);
      }

      if (nav[1] === '1') {
        const list = ussdStore.hospitals
          .map((h) => `${h.name}: ${h.erBedsOpen} ER Beds`)
          .join('\n');
        return reply('CON', `${t.clinicsOpenHeader}\n${list}\n0. Back`);
      }

      if (nav[1] === '2') {
        return reply('CON', t.clinicsDrugStock);
      }

      if (nav[1] === '3') {
        if (nav.length === 2) {
          return reply('CON', t.clinicsReferralPrompt);
        }
        return reply(
          'END',
          `Referral ${nav[2].toUpperCase()}: Active\nDest: UCH Ibadan Cardiology\nStatus: Bed Reserved.`
        );
      }
    }

    return reply('CON', t.invalidMenuChoice);
  } catch (error) {
    console.error('[USSD Webhook Error]:', error);
    return new NextResponse(
      enforceGsmLimit('END', 'System temporarily busy. For medical emergency dial *384*911#.'),
      {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, id, updates } = body;

    if (type === 'dispatch' && id) {
      const existing = ussdStore.dispatches.get(id) || Array.from(ussdStore.dispatches.values()).find((d) => d.referenceCode === id);
      if (existing) {
        const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        ussdStore.dispatches.set(existing.referenceCode, updated);
        return NextResponse.json({ status: 'ok', record: updated });
      }
    } else if (type === 'clerking') {
      const idx = ussdStore.clerking.findIndex((c) => c.id === id);
      if (idx !== -1) {
        ussdStore.clerking[idx] = { ...ussdStore.clerking[idx], ...updates };
        return NextResponse.json({ status: 'ok', record: ussdStore.clerking[idx] });
      }
    }
    return NextResponse.json({ status: 'not_found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const id = searchParams.get('id');

    if (type === 'dispatch' && id) {
      let deleted = ussdStore.dispatches.delete(id);
      if (!deleted) {
        for (const [key, rec] of ussdStore.dispatches.entries()) {
          if (rec.referenceCode === id) {
            ussdStore.dispatches.delete(key);
            deleted = true;
            break;
          }
        }
      }
      if (deleted) return NextResponse.json({ status: 'ok' });
    }
    if (type === 'clerking' && id) {
      ussdStore.clerking = ussdStore.clerking.filter((c) => c.id !== id);
      return NextResponse.json({ status: 'ok' });
    }
    return NextResponse.json({ status: 'not_found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}


