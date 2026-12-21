import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { hashPassword } from '@/lib/security/password';
import { recordAuditEvent } from '@/lib/security/audit';
import { Role } from '@/lib/types';

export const maxDuration = 30;

export async function POST(request: Request) {
  const { token, newPassword } = (await request.json().catch(() => ({}))) as {
    token?: string;
    newPassword?: string;
  };

  if (!token || !newPassword || newPassword.length < 10) {
    return NextResponse.json(
      { error: 'Valid reset token and password (min 10 chars) required' },
      { status: 400 }
    );
  }

  const user = await csvDb.users.findByResetToken(token);
  if (
    !user ||
    !user.passwordResetExpiresAt ||
    new Date(user.passwordResetExpiresAt) <= new Date()
  ) {
    return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
  }

  const passwordHash = await hashPassword(newPassword);
  await csvDb.users.update(user.id, {
    passwordHash,
    passwordResetToken: null,
    passwordResetExpiresAt: null,
  });

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.STUDENT,
    action: 'STUDENT_PASSWORD_RESET',
    targetType: 'User',
    targetId: user.id,
    details: {},
  }).catch(() => {});

  return NextResponse.json({ ok: true, message: 'Password updated. You can now sign in.' });
}
