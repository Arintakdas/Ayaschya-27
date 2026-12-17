import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { PaymentStatus, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { signWithMlDsa } from '@/lib/security/pq-crypto';
import { recordAuditEvent } from '@/lib/security/audit';
import { syncStudentSummarySheet } from '@/lib/student-summary';

const selectionSchema = z.object({
  gameIds: z.array(z.string().min(1)).min(8, 'Select at least 8 games to proceed').max(25),
});

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const session = await getPortalSession(Role.STUDENT);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const existingPayment = await csvDb.payments.findByStudentId(session.userId);
  if (existingPayment?.status === 'PAID') {
    return NextResponse.json(
      { error: 'Selection is locked because your payment is already confirmed.' },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = selectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid selection' },
      { status: 400 }
    );
  }

  const uniqueGameIds = Array.from(new Set(parsed.data.gameIds));
  const allGames = await csvDb.games.listActive();
  const gameById = new Map(allGames.map((g) => [g.id, g]));

  const selectedGames = uniqueGameIds
    .map((id) => gameById.get(id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  if (selectedGames.length < 8) {
    return NextResponse.json(
      { error: 'Select at least 8 valid active games to proceed' },
      { status: 400 }
    );
  }

  // Server-side price calculation — never trust client prices
  const totalPaise = selectedGames.reduce((sum, g) => sum + g.entryFeePaise, 0);

  const registrations = await csvDb.registrations.replaceForStudent(
    session.userId,
    selectedGames.map((g) => {
      const ticketCode = `AY27-${g.slug.toUpperCase().slice(0, 6)}-${crypto
        .randomBytes(4)
        .toString('hex')
        .toUpperCase()}`;
      return {
        userId: session.userId,
        gameId: g.id,
        teamId: null,
        ticketCode,
        mldsaSignature: signWithMlDsa(`${ticketCode}|${session.userId}|${g.id}`),
        paymentStatus: PaymentStatus.PENDING,
        amountPaise: g.entryFeePaise,
        razorpayOrderId: null,
        razorpayPaymentId: null,
        checkedInAt: null,
        checkedInBy: null,
      };
    })
  );

  const payment = await csvDb.payments.upsertPendingForStudent(session.userId, totalPaise);

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(session.userId).catch(() => {}),
      recordAuditEvent({
        actorId: session.userId,
        actorRole: Role.STUDENT,
        action: 'STUDENT_GAMES_SAVED',
        targetType: 'Payment',
        targetId: payment.id,
        details: { gameCount: selectedGames.length, totalPaise },
      }).catch(() => {}),
    ]);
  });

  return NextResponse.json({
    ok: true,
    registrations,
    payment,
    totalPaise,
  });
}
