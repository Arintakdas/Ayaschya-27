import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { destroyPortalSession, getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.STUDENT);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const csrf = request.headers.get('x-csrf-token');
  if (!verifyCsrfToken(session.csrfToken, csrf)) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  await csvDb.dpdpRequests.create({
    userId: session.userId,
    type: 'DELETION',
    status: 'COMPLETED',
  });
  await csvDb.users.update(session.userId, {
    name: 'Deleted User',
    email: `deleted-${session.userId}@redacted.local`,
    phone: null,
    passwordHash: null,
    deletedAt: new Date().toISOString(),
  });
  await csvDb.sessions.deleteByUserId(session.userId);

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.STUDENT,
    action: 'DPDP_ACCOUNT_DELETION',
    targetType: 'User',
    targetId: session.userId,
    details: {},
  }).catch(() => {});

  await destroyPortalSession(Role.STUDENT);
  return NextResponse.json({ ok: true });
}
