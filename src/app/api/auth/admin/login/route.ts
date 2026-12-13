import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { verifyPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditEvent } from '@/lib/security/audit';
import { isMailDeliveryConfigured, sendAdminOtpEmail } from '@/lib/email';
import {
  createOtpChallengeToken,
  ensureDefaultAdmins,
  generateSixDigitOtp,
  maskEmail,
  verifyAdminRolePasskey,
} from '@/lib/security/admin-otp';

const step1LoginSchema = z.object({
  name: z.string().trim().min(1).max(160),
  password: z.string().min(6).max(128),
  passkey: z.string().trim().min(4).max(128),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`admin-login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait and try again.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = step1LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Admin Name, Password, and Passkey are required.' }, { status: 400 });
  }

  await ensureDefaultAdmins();

  const user = await csvDb.users.findAdminOrMasterByIdentifier(parsed.data.name);
  if (!user || !user.passwordHash) {
    return NextResponse.json({ error: 'Invalid Admin Name, Password, or Passkey.' }, { status: 401 });
  }

  const passOk = await verifyPassword(user.passwordHash, parsed.data.password);
  const passkeyOk = verifyAdminRolePasskey(parsed.data.passkey, user.role);

  if (!passOk || !passkeyOk) {
    return NextResponse.json({ error: 'Invalid Admin Name, Password, or Passkey.' }, { status: 401 });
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

  await recordAuditEvent({
    actorId: user.id,
    actorRole: user.role,
    action: 'ADMIN_LOGIN_STEP1_PASSKEY',
    targetType: 'User',
    targetId: user.id,
    details: { displayRole, mailStatus: emailRes.log.status },
  }).catch(() => {});

  const allowPreview =
    !mailConfigured && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP_PREVIEW === 'true');

  if (!allowPreview && emailRes.log.status !== 'SENT') {
    return NextResponse.json(
      {
        error: !mailConfigured
          ? 'Email delivery is not configured in Vercel Environment Variables (add SMTP_HOST/SMTP_USER/SMTP_PASS, RESEND_API_KEY, or GOOGLE_SHEETS_WEBAPP_URL, or set ALLOW_DEV_OTP_PREVIEW=true).'
          : `Failed to deliver 6-digit passcode to ${maskEmail(user.email)}: ${emailRes.log.lastError || 'Mail provider error'}`,
      },
      { status: !mailConfigured ? 503 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    requiresOtp: true,
    challengeToken,
    maskedEmail: maskEmail(user.email),
    role: displayRole,
    expiresInSeconds: 300,
    resendCooldownSeconds: 30,
    deliveredVia: mailConfigured ? 'email' : 'dev-preview',
    ...(allowPreview ? { devOtpPreview: code } : {}),
  });
}
