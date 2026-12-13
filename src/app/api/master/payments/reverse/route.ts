import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';
import { syncStudentSummarySheet } from '@/lib/student-summary';

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.MASTER);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const { studentId, reason } = (await request.json().catch(() => ({}))) as {
    studentId?: string;
    reason?: string;
  };
  if (!studentId) {
    return NextResponse.json({ error: 'studentId required' }, { status: 400 });
  }

  const reversed = await csvDb.payments.reverseToPending(studentId);
  if (!reversed) {
    return NextResponse.json({ error: 'Payment record not found' }, { status: 404 });
  }
  await syncStudentSummarySheet(studentId).catch(() => {});

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.MASTER,
    action: 'MASTER_PAYMENT_REVERSED',
    targetType: 'Payment',
    targetId: reversed.id,
    details: { studentId, reason: reason || 'Reversed by Master' },
  }).catch(() => {});

  return NextResponse.json({ ok: true, payment: reversed });
}
