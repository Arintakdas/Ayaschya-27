import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { hashPassword } from '@/lib/security/password';
import { recordAuditEvent } from '@/lib/security/audit';

export const maxDuration = 30;

const resetSchema = z.object({
  studentId: z.string().min(1),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  const masterSession = await getPortalSession(Role.MASTER);
  const adminSession = masterSession ? null : await getPortalSession(Role.ADMIN);
  const session = masterSession || adminSession;
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid password reset request' },
      { status: 400 }
    );
  }

  const user = await csvDb.users.findById(parsed.data.studentId);
  if (!user || user.deletedAt || user.role !== Role.STUDENT) {
    return NextResponse.json({ error: 'Student account not found' }, { status: 404 });
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  try {
    await csvDb.users.update(user.id, {
      passwordHash,
      passwordResetToken: null,
      passwordResetExpiresAt: null,
    });
  } catch (err) {
    console.error('[admin-reset-password] Failed updating user:', err);
    return NextResponse.json(
      { error: 'Database took too long to respond. Please try again.' },
      { status: 503 }
    );
  }

  after(async () => {
    await recordAuditEvent({
      actorId: session.userId,
      actorRole: session.user.role,
      action: 'ADMIN_STUDENT_PASSWORD_RESET',
      targetType: 'User',
      targetId: user.id,
      details: { email: user.email },
    }).catch(() => {});
  });

  return NextResponse.json({
    ok: true,
    message: `Password updated for ${user.name} (${user.email}).`,
  });
}
