import { NextResponse } from 'next/server';
import * as OTPAuth from 'otpauth';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { verifyPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createPortalSession } from '@/lib/security/session';
import { adminLoginSchema } from '@/lib/security/validation';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts.' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid credentials or TOTP format' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await csvDb.users.findByEmail(email);

  if (!user || user.role !== Role.ADMIN || !user.passwordHash || !user.totpSecret || !user.totpEnabled) {
    return NextResponse.json({ error: 'Invalid Admin credentials or MFA not enabled' }, { status: 401 });
  }

  const passOk = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!passOk) {
    return NextResponse.json({ error: 'Invalid Admin credentials' }, { status: 401 });
  }

  const totp = new OTPAuth.TOTP({
    issuer: 'Ayaschya27',
    label: user.email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(user.totpSecret),
  });

  const delta = totp.validate({ token: parsed.data.totpCode, window: 1 });
  if (delta === null) {
    return NextResponse.json({ error: 'Invalid TOTP MFA code' }, { status: 401 });
  }

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: Role.ADMIN,
    mfaVerified: true,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.ADMIN,
    action: 'ADMIN_LOGIN_MFA',
    targetType: 'User',
    targetId: user.id,
    details: {},
  }).catch(() => {});

  return NextResponse.json({ ok: true, csrfToken });
}
