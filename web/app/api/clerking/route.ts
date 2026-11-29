import { NextRequest, NextResponse } from 'next/server';
import { synthesizeAIClerking } from '@/lib/ussd/ussd-utils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      patientName = 'Patient',
      bloodGroup = 'O+',
      genotype = 'AA',
      chiefComplaint = '',
      symptomDuration = '2 days',
      severity = 'Moderate',
      associatedSymptoms = [],
      medicalHistoryNotes = '',
    } = body;

    if (!chiefComplaint) {
      return NextResponse.json({ error: 'Chief complaint is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const fallback = synthesizeAIClerking({
        patientName,
        bloodGroup,
        genotype,
        chiefComplaint,
        duration: symptomDuration,
        severity,
        associatedSymptoms,
      });
      return NextResponse.json(fallback);
    }

    try {
      const prompt = `You are an expert clinical triage and medical clerking AI assistant at ALL-Med Connect.
Analyze the following patient symptom intake and return raw valid JSON with keys:
- triagePriority: one of "Routine", "Urgent", or "Emergent"
- aiSummary: concise 2-sentence clinical intake summary for the attending physician
- soapDraft: object with string keys "subjective", "objective", "assessment", "plan"
- differentialDiagnoses: array of strings
- recommendedActions: array of strings

Patient Intake:
- Patient Name: ${patientName} (Blood Group: ${bloodGroup}, Genotype: ${genotype})
- Chief Complaint: ${chiefComplaint}
- Symptom Duration: ${symptomDuration}
- Reported Severity: ${severity}
- Associated Symptoms: ${(associatedSymptoms || []).join(', ') || 'None reported'}
- Medical History / Allergies: ${medicalHistoryNotes || 'None reported'}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          const cleanJson = candidateText.replace(/```json/g, '').replace(/```/g, '').trim();
          return NextResponse.json(JSON.parse(cleanJson));
        }
      }
    } catch (geminiErr) {
      console.warn('Gemini AI Clerking fallback triggered:', geminiErr);
    }

    const fallback = synthesizeAIClerking({
      patientName,
      bloodGroup,
      genotype,
      chiefComplaint,
      duration: symptomDuration,
      severity,
      associatedSymptoms,
    });
    return NextResponse.json(fallback);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'AI Clerking error' }, { status: 500 });
  }
}
