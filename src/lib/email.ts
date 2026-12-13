import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { csvDb } from './db';

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
  template: string;
  paymentId?: string | null;
  idempotencyKey?: string | null;
}

async function deliverOnce(payload: EmailPayload): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Ayaschya 27 <noreply@ayaschya.gcetts.ac.in>';

  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend API error ${res.status}: ${errText}`);
    }
    return;
  }

  const host = process.env.SMTP_HOST;
  if (host) {
    const transporter = nodemailer.createTransport({
      host,
      port: Number.parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_PORT === '465',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
        : undefined,
    });

    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return;
  }

  const webappUrl = process.env.GOOGLE_SHEETS_WEBAPP_URL;
  if (webappUrl) {
    const res = await fetch(webappUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_email',
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
        secret: process.env.GOOGLE_SHEETS_WEBAPP_SECRET || '',
      }),
    });
    if (!res.ok) {
      throw new Error(`Apps Script email failed (${res.status})`);
    }
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      emailed?: boolean;
      error?: string;
    } | null;
    if (!json?.ok || !json?.emailed) {
      throw new Error(
        json?.error ||
          'Apps Script Web App did not confirm email delivery. Redeploy google-apps-script.gs as a new version.'
      );
    }
    return;
  }

  // Dev/test mode without email provider configured: record in email_logs
  if (process.env.NODE_ENV === 'production') {
    throw new Error('No email provider configured (set RESEND_API_KEY, SMTP_HOST, or GOOGLE_SHEETS_WEBAPP_URL)');
  }
}

/**
 * Queues and delivers an email with up to 3 retry attempts and idempotency protection.
 */
export async function sendEmailIdempotent(payload: EmailPayload) {
  if (payload.idempotencyKey) {
    const alreadySent = await csvDb.emailLogs.findByIdempotencyKey(payload.idempotencyKey);
    if (alreadySent) {
      return { skipped: true, log: alreadySent };
    }
  }

  const log = await csvDb.emailLogs.create({
    to: payload.to,
    subject: payload.subject,
    template: payload.template,
    paymentId: payload.paymentId ?? null,
    idempotencyKey: payload.idempotencyKey ?? null,
    status: 'QUEUED',
    attempts: 0,
    lastError: null,
    sentAt: null,
  });

  let lastError: string | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await deliverOnce(payload);
      const updated = await csvDb.emailLogs.update(log.id, {
        status: 'SENT',
        attempts: attempt,
        lastError: null,
        sentAt: new Date().toISOString(),
      });
      return { skipped: false, log: updated ?? log };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Unknown email error';
      await csvDb.emailLogs.update(log.id, {
        attempts: attempt,
        lastError,
      });
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 150 * attempt));
      }
    }
  }

  const failed = await csvDb.emailLogs.update(log.id, {
    status: 'FAILED',
    lastError,
  });
  return { skipped: false, log: failed ?? log };
}

export async function sendRegistrationConfirmationEmail(params: {
  to: string;
  name: string;
  uniqueId: string;
}) {
  return sendEmailIdempotent({
    to: params.to,
    subject: `Ayaschya 27: Registration Confirmed (${params.uniqueId})`,
    template: 'REGISTRATION_CONFIRMATION',
    idempotencyKey: `reg_${params.uniqueId}`,
    text: `Hello ${params.name},\n\nWelcome to Ayaschya 27 (GCETTS Annual Techfest)!\nYour Unique Student ID: ${params.uniqueId}\n\nNext step: Sign in to the Student Portal to select your games and generate your entry pass.\n\nSee you at the arena!`,
    html: `<div style="font-family:sans-serif;background:#050A08;color:#F2F7F4;padding:24px;border-radius:12px;">
      <h2 style="color:#22F08C;">Ayaschya 27 — Enlistment Confirmed</h2>
      <p>Hello ${params.name},</p>
      <p>Your student account is active. Keep your Unique Student ID handy for desk check-in:</p>
      <p style="font-family:monospace;font-size:18px;font-weight:bold;color:#22F08C;">${params.uniqueId}</p>
      <p>You can now sign in to the Student Portal to pick your Doomsday Games.</p>
    </div>`,
  });
}

export async function sendVerificationEmail(to: string, name: string, verifyUrl: string) {
  return sendEmailIdempotent({
    to,
    subject: 'Ayaschya 27: Verify your email address',
    template: 'EMAIL_VERIFICATION',
    text: `Hello ${name},\n\nVerify your Ayaschya 27 account by opening this link:\n${verifyUrl}\n\nGCETTS Students' Activity & Welfare Committee 2K26-27`,
    html: `<div style="font-family:sans-serif;background:#050A08;color:#F2F7F4;padding:24px;border-radius:12px;">
      <h2 style="color:#22F08C;">Ayaschya 27 — Email Verification</h2>
      <p>Hello ${name},</p>
      <p>Click below to verify your email before logging into the Student Portal:</p>
      <p><a href="${verifyUrl}" style="display:inline-block;background:#22F08C;color:#050A08;padding:12px 20px;border-radius:8px;font-weight:bold;text-decoration:none;">Verify Email</a></p>
    </div>`,
  });
}

export async function sendPasswordResetEmail(to: string, name: string, resetUrl: string) {
  return sendEmailIdempotent({
    to,
    subject: 'Ayaschya 27: Reset your password',
    template: 'PASSWORD_RESET',
    text: `Hello ${name},\n\nReset your Ayaschya 27 password:\n${resetUrl}\n\nThis link expires in 30 minutes.`,
    html: `<div style="font-family:sans-serif;background:#050A08;color:#F2F7F4;padding:24px;border-radius:12px;">
      <h2 style="color:#22F08C;">Ayaschya 27 — Password Reset</h2>
      <p>Hello ${name},</p>
      <p>Use the link below to set a new password (expires in 30 minutes):</p>
      <p><a href="${resetUrl}" style="display:inline-block;background:#22F08C;color:#050A08;padding:12px 20px;border-radius:8px;font-weight:bold;text-decoration:none;">Reset Password</a></p>
    </div>`,
  });
}

export async function sendPaymentConfirmationEmail(params: {
  to: string;
  studentName: string;
  games: Array<{ name: string; pricePaise: number; ticketCode: string }>;
  totalPaise: number;
  method: 'CASH' | 'ONLINE';
  receiptNo: string;
  paymentId: string;
  idempotencyKey: string;
  qrPayload: string;
}) {
  const qrDataUrl = await QRCode.toDataURL(params.qrPayload, { width: 220, margin: 1 });
  const lines = params.games
    .map((g) => `- ${g.name}: INR ${(g.pricePaise / 100).toFixed(2)} (Pass: ${g.ticketCode})`)
    .join('\n');

  const rowsHtml = params.games
    .map(
      (g) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #1e3328;">${g.name}</td><td style="padding:6px 8px;border-bottom:1px solid #1e3328;">INR ${(g.pricePaise / 100).toFixed(2)}</td><td style="padding:6px 8px;border-bottom:1px solid #1e3328;font-family:monospace;">${g.ticketCode}</td></tr>`
    )
    .join('');

  return sendEmailIdempotent({
    to: params.to,
    subject: 'Ayaschya 27: Payment confirmed',
    template: 'PAYMENT_CONFIRMATION',
    paymentId: params.paymentId,
    idempotencyKey: params.idempotencyKey,
    text: `Hello ${params.studentName},\n\nYour payment for Ayaschya 27 is confirmed!\nReceipt: ${params.receiptNo}\nMethod: ${params.method}\nTotal: INR ${(params.totalPaise / 100).toFixed(2)}\n\nSelected Games:\n${lines}\n\nPresent your QR ticket at the GCETTS registration desk.`,
    html: `<div style="font-family:sans-serif;background:#050A08;color:#F2F7F4;padding:24px;border-radius:12px;">
      <h2 style="color:#22F08C;">Ayaschya 27: Payment Confirmed</h2>
      <p>Hello ${params.studentName},</p>
      <p><strong>Receipt No:</strong> ${params.receiptNo}<br/>
      <strong>Method:</strong> ${params.method}<br/>
      <strong>Total Paid:</strong> INR ${(params.totalPaise / 100).toFixed(2)}</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead><tr><th align="left">Game</th><th align="left">Fee</th><th align="left">Pass Code</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p>Show this QR ticket at check-in:</p>
      <img src="${qrDataUrl}" alt="Ayaschya 27 Ticket QR" width="220" height="220" />
    </div>`,
  });
}

export function isMailDeliveryConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY || process.env.SMTP_HOST || process.env.GOOGLE_SHEETS_WEBAPP_URL
  );
}

export async function sendAdminOtpEmail(params: {
  to: string;
  fullName: string;
  roleLabel: string;
  code: string;
}) {
  return sendEmailIdempotent({
    to: params.to,
    subject: `Ayaschya 27 ${params.roleLabel} 6-Digit Sign-In Passcode`,
    template: 'ADMIN_LOGIN_OTP',
    text: [
      `Hello ${params.fullName},`,
      '',
      `Your 6-digit authentication passcode for Ayaschya 27 ${params.roleLabel} login is: ${params.code}`,
      '',
      'This passcode expires in 5 minutes. Do not share it with anyone.',
    ].join('\n'),
    html: `<div style="font-family:sans-serif;background:#050A08;color:#F2F7F4;padding:24px;border-radius:12px;border:1px solid #22F08C;">
      <p style="margin:0 0 6px;font-family:monospace;font-size:11px;letter-spacing:2px;color:#22F08C;">AYASCHYA 27 // GCETTS TEXAVISION 2K27</p>
      <h2 style="margin:0 0 10px;color:#F2F7F4;">Admin Bunker Verification</h2>
      <p style="margin:0 0 14px;color:#C2D4CA;">Hello <strong>${params.fullName}</strong> (${params.roleLabel}), use this 6-digit passcode to sign in:</p>
      <div style="font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px;background:#0a1913;border:1px dashed #22F08C;border-radius:8px;color:#22F08C;">
        ${params.code}
      </div>
      <p style="margin:14px 0 0;font-size:12px;color:#98ABA2;">This code expires in 5 minutes.</p>
    </div>`,
  });
}

