import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createPortalSession } from '@/lib/security/session';
import { recordAuditEvent } from '@/lib/security/audit';
import { verifyOtpChallengeToken, verifyOtpCodeAgainstChallenge } from '@/lib/security/admin-otp';

const verifyOtpSchema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit passcode.'),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`admin-verify-otp:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many verification attempts.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'A valid 6-digit passcode is required.' },
      { status: 400 }
    );
  }

  const challenge = verifyOtpChallengeToken(parsed.data.challengeToken);
  if (!challenge) {
    return NextResponse.json(
      { error: 'Verification session expired. Please sign in again.' },
      { status: 401 }
    );
  }

  const codeValid = verifyOtpCodeAgainstChallenge(challenge, parsed.data.code);
  if (!codeValid) {
    return NextResponse.json({ error: 'Incorrect 6-digit email passcode.' }, { status: 401 });
  }

  const user = await csvDb.users.findById(challenge.uid);
  if (!user || user.deletedAt || (user.role !== Role.ADMIN && user.role !== Role.MASTER)) {
    return NextResponse.json({ error: 'Admin account is no longer active.' }, { status: 401 });
  }

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: user.role,
    mfaVerified: true,
    webauthnVerified: user.role === Role.MASTER,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  await recordAuditEvent({
    actorId: user.id,
    actorRole: user.role,
    action: 'ADMIN_LOGIN_EMAIL_OTP',
    targetType: 'User',
    targetId: user.id,
    details: { role: user.role },
  }).catch(() => {});

  const displayRole = user.role === Role.MASTER ? 'superadmin' : 'admin';

  return NextResponse.json({
    ok: true,
    csrfToken,
    role: displayRole,
    fullName: user.name,
    redirectTo: user.role === Role.MASTER ? '/master' : '/admin',
  });
}
