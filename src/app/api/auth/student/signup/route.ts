import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { hashPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { studentSignupSchema } from '@/lib/security/validation';
import { recordAuditEvent } from '@/lib/security/audit';
import { sendVerificationEmail } from '@/lib/email';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`signup:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many signup attempts. Try later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = studentSignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await csvDb.users.findByEmail(email);
  if (existing) {
    return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const emailVerifyToken = crypto.randomBytes(24).toString('hex');

  const user = await csvDb.users.create({
    email,
    name: parsed.data.name,
    phone: parsed.data.phone,
    college: parsed.data.college,
    department: parsed.data.department,
    year: parsed.data.year,
    role: Role.STUDENT,
    passwordHash,
    emailVerified: null,
    emailVerifyToken,
    totpSecret: null,
    totpEnabled: false,
    dpdpConsentAt: new Date().toISOString(),
    dpdpConsentText: 'India DPDP Act 2023 consent granted during Ayaschya 27 registration.',
    deletedAt: null,
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const verifyUrl = `${baseUrl}/api/auth/student/verify?token=${emailVerifyToken}`;
  await sendVerificationEmail(user.email, user.name, verifyUrl).catch(() => {});

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.STUDENT,
    action: 'STUDENT_SIGNUP',
    targetType: 'User',
    targetId: user.id,
    details: { college: parsed.data.college },
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      message: 'Account created! Please verify your email using the link sent to your inbox before logging in.',
      ...(process.env.NODE_ENV !== 'production' ? { verifyUrl } : {}),
    },
    { status: 201 }
  );
}
