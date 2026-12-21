import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { verifyPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { createPortalSession } from '@/lib/security/session';
import { loginSchema } from '@/lib/security/validation';
import { recordAuditEvent } from '@/lib/security/audit';
import { syncStudentSummarySheet } from '@/lib/student-summary';

export const maxDuration = 30;

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipRl = checkRateLimit(`student-login-ip:${ip}`, 600, 15 * 60 * 1000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: 'Too many login attempts.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please enter a valid email and password (min 8 characters).' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const acctRl = checkRateLimit(`student-login:${ip}:${email}`, 15, 15 * 60 * 1000);
  if (!acctRl.allowed) {
    return NextResponse.json({ error: 'Too many login attempts for this account.' }, { status: 429 });
  }
  let user = await csvDb.users.findByEmail(email);
  if (!user || !user.passwordHash) {
    user = await csvDb.users.findByEmail(email, true);
  }

  if (
    !user ||
    String(user.role || '').trim().toUpperCase() !== Role.STUDENT ||
    !user.passwordHash ||
    user.deletedAt
  ) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  let valid = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!valid) {
    // Re-check fresh from Google Sheets once in case the student just signed up or reset password
    const freshUser = await csvDb.users.findByEmail(email, true);
    if (
      freshUser &&
      String(freshUser.role || '').trim().toUpperCase() === Role.STUDENT &&
      freshUser.passwordHash &&
      !freshUser.deletedAt
    ) {
      user = freshUser;
      valid = await verifyPassword(freshUser.passwordHash, parsed.data.password);
    }
  }
  if (!valid) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: Role.STUDENT,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(user.id).catch(() => {}),
      recordAuditEvent({
        actorId: user.id,
        actorRole: Role.STUDENT,
        action: 'STUDENT_LOGIN',
        targetType: 'User',
        targetId: user.id,
        details: {},
      }).catch(() => {}),
    ]);
  });

  return NextResponse.json({
    ok: true,
    csrfToken,
    studentId: user.id,
    name: user.name,
  });
}
