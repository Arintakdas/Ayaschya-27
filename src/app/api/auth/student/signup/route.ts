import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { hashPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createPortalSession } from '@/lib/security/session';
import { studentSignupSchema } from '@/lib/security/validation';
import { recordAuditEvent } from '@/lib/security/audit';
import { sendRegistrationConfirmationEmail } from '@/lib/email';
import { syncStudentSummarySheet } from '@/lib/student-summary';

export const maxDuration = 30;

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`signup:${ip}`, 400, 15 * 60 * 1000);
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
  const uniqueId = `AY27-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  let user;
  try {
    user = await csvDb.users.create({
      id: uniqueId,
      email,
      name: parsed.data.name,
      phone: parsed.data.phone,
      college: parsed.data.college,
      department: parsed.data.department,
      year: parsed.data.year,
      role: Role.STUDENT,
      passwordHash,
      emailVerified: new Date().toISOString(),
      emailVerifyToken: null,
      totpSecret: null,
      totpEnabled: false,
      dpdpConsentAt: new Date().toISOString(),
      dpdpConsentText: 'India DPDP Act 2023 consent granted during Ayaschya 27 registration.',
      deletedAt: null,
    });
  } catch (err) {
    console.error('[student-signup] Failed saving user:', err);
    return NextResponse.json(
      { error: 'Database took too long to respond. Please try signing in—your account may already be created.' },
      { status: 503 }
    );
  }

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: Role.STUDENT,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(user.id).catch(() => {}),
      sendRegistrationConfirmationEmail({
        to: user.email,
        name: user.name,
        uniqueId: user.id,
      }).catch(() => {}),
      recordAuditEvent({
        actorId: user.id,
        actorRole: Role.STUDENT,
        action: 'STUDENT_SIGNUP',
        targetType: 'User',
        targetId: user.id,
        details: { college: parsed.data.college },
      }).catch(() => {}),
    ]);
  });

  return NextResponse.json(
    {
      ok: true,
      csrfToken,
      studentId: user.id,
      name: user.name,
      message: 'Account created! Entering Student Portal...',
    },
    { status: 201 }
  );
}
