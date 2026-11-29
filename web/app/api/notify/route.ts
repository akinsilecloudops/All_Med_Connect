import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { to, subject, html, text } = await request.json();

    if (!to || !subject || (!html && !text)) {
      return NextResponse.json(
        { error: 'Missing required parameters: to, subject, and either html or text' },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM || 'ALL-Med Connect Telemedicine <onboarding@resend.dev>';

    if (!apiKey) {
      console.warn('RESEND_API_KEY is not configured. Real email could not be sent. Logging email content:');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body: ${html || text}`);
      return NextResponse.json({
        success: false,
        message: 'Resend API key is not configured, email logged in server console.',
        logged: true
      });
    }

    // Call Resend REST API
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: fromEmail,
        to: Array.isArray(to) ? to : [to],
        subject: subject,
        html: html || text,
        text: text
      })
    });

    let responseData: any = {};
    try {
      responseData = await response.json();
    } catch (e) {
      responseData = { message: 'Failed to parse JSON response from Resend' };
    }

    if (!response.ok) {
      console.error('Resend API Error:', responseData);
      return NextResponse.json(
        { error: responseData.message || 'Failed to send email via Resend' },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully via Resend API',
      data: responseData
    });
  } catch (error: any) {
    console.error('Error in notify API route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
