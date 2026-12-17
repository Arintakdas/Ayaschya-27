import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';
import { syncStudentSummarySheet } from '@/lib/student-summary';

const removeGameSchema = z.object({
  studentId: z.string().min(1),
  gameId: z.string().min(1),
});

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.ADMIN);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = removeGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'studentId and gameId required' }, { status: 400 });
  }

  const { studentId, gameId } = parsed.data;
  const existingPayment = await csvDb.payments.findByStudentId(studentId);
  if (existingPayment?.status === 'PAID') {
    return NextResponse.json(
      { error: 'Payment already confirmed. Reverse payment in Master Control before removing games.' },
      { status: 409 }
    );
  }

  const remaining = await csvDb.registrations.removeGameForStudent(studentId, gameId);
  const allGames = await csvDb.games.listAll();
  const feeById = new Map(allGames.map((g) => [g.id, g.entryFeePaise]));
  const totalPaise = remaining.reduce(
    (sum, r) => sum + (feeById.get(r.gameId) ?? r.amountPaise),
    0
  );

  await csvDb.payments.upsertPendingForStudent(studentId, totalPaise);

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(studentId).catch(() => {}),
      recordAuditEvent({
        actorId: session.userId,
        actorRole: Role.ADMIN,
        action: 'ADMIN_STUDENT_GAME_REMOVED',
        targetType: 'User',
        targetId: studentId,
        details: { gameId, remainingCount: remaining.length, totalPaise },
      }).catch(() => {}),
    ]);
  });

  return NextResponse.json({
    ok: true,
    remainingCount: remaining.length,
    totalPaise,
  });
}
