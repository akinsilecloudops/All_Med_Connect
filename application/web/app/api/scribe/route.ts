import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { rawTranscript } = await request.json();

    if (!rawTranscript || typeof rawTranscript !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing rawTranscript' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured' },
        { status: 500 }
      );
    }

    const prompt = `You are an expert AI Clinical Scribe. Your task is to process a doctor-patient conversation transcript and generate a structured SOAP (Subjective, Objective, Assessment, Plan) note.

Strictly return a JSON object with the following keys:
- subjective: Detailed description of the patient's chief complaints, symptoms, history of present illness, and any patient-reported details.
- objective: Vitals, physical examination findings, observations, and relevant lab results mentioned.
- assessment: Clinical impressions, diagnoses, differential diagnoses, and reasoning.
- plan: Treatment plan, prescriptions, diagnostics ordered, referrals, and follow-up instructions.

Do not include any markdown formatting, surrounding backticks, or prefix the output (e.g. do NOT wrap in \`\`\`json ... \`\`\`). The output must be raw valid JSON only.

Transcript:
"${rawTranscript.replace(/"/g, '\\"')}"`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API returned status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      throw new Error('Empty response from Gemini model');
    }

    try {
      const parsedSoap = JSON.parse(candidateText.trim());
      return NextResponse.json(parsedSoap);
    } catch (parseErr) {
      const cleanJsonStr = candidateText
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      const parsedSoap = JSON.parse(cleanJsonStr);
      return NextResponse.json(parsedSoap);
    }
  } catch (error: any) {
    console.error('Error in AI Clinical Scribe API route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
