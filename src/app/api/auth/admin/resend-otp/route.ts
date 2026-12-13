import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { isMailDeliveryConfigured, sendAdminOtpEmail } from '@/lib/email';
import {
  createOtpChallengeToken,
  generateSixDigitOtp,
  maskEmail,
  verifyOtpChallengeToken,
} from '@/lib/security/admin-otp';

const resendSchema = z.object({
  challengeToken: z.string().min(10),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = resendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Challenge token is required.' }, { status: 400 });
  }

  const current = verifyOtpChallengeToken(parsed.data.challengeToken);
  if (!current) {
    return NextResponse.json({ error: 'Verification session expired. Please sign in again.' }, { status: 401 });
  }

  const elapsedSec = (Date.now() - current.lastSentAt) / 1000;
  if (elapsedSec < 30) {
    const wait = Math.ceil(30 - elapsedSec);
    return NextResponse.json(
      { error: `Please wait ${wait}s before requesting another 6-digit passcode.` },
      { status: 429 }
    );
  }

  const user = await csvDb.users.findById(current.uid);
  if (!user || user.deletedAt || (user.role !== Role.ADMIN && user.role !== Role.MASTER)) {
    return NextResponse.json({ error: 'Admin account not found.' }, { status: 401 });
  }

  const code = generateSixDigitOtp();
  const challengeToken = createOtpChallengeToken({
    userId: user.id,
    role: user.role,
    email: user.email,
    code,
    ttlSeconds: 300,
  });

  const displayRole = user.role === Role.MASTER ? 'superadmin' : 'admin';
  const roleLabel = displayRole === 'superadmin' ? 'Super Admin' : 'Normal Admin';

  const mailConfigured = isMailDeliveryConfigured();
  const emailRes = await sendAdminOtpEmail({
    to: user.email,
    fullName: user.name,
    roleLabel,
    code,
  });

  const allowPreview =
    !mailConfigured && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP_PREVIEW === 'true');

  if (!allowPreview && emailRes.log.status !== 'SENT') {
    return NextResponse.json(
      {
        error: !mailConfigured
          ? 'Email delivery is not configured in Vercel Environment Variables (add SMTP_HOST/SMTP_USER/SMTP_PASS, RESEND_API_KEY, or GOOGLE_SHEETS_WEBAPP_URL).'
          : `Failed to resend passcode: ${emailRes.log.lastError || 'Mail provider error'}`,
      },
      { status: !mailConfigured ? 503 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: `A new 6-digit passcode was sent to ${maskEmail(user.email)}.`,
    challengeToken,
    maskedEmail: maskEmail(user.email),
    role: displayRole,
    expiresInSeconds: 300,
    resendCooldownSeconds: 30,
    ...(allowPreview ? { devOtpPreview: code } : {}),
  });
}
