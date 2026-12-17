import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { PaymentMethod, PaymentStatus, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { signWithMlDsa } from '@/lib/security/pq-crypto';
import { recordAuditEvent } from '@/lib/security/audit';
import { sendPaymentConfirmationEmail } from '@/lib/email';
import { syncStudentSummarySheet } from '@/lib/student-summary';

const addGamesSchema = z.object({
  studentId: z.string().min(1),
  gameIds: z.array(z.string().min(1)).min(1, 'Select at least one game'),
  method: z.enum(['CASH', 'ONLINE']),
  reference: z.string().trim().max(160).optional(),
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
  const parsed = addGamesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid add-games payload' },
      { status: 400 }
    );
  }

  const uniqueGameIds = [...new Set(parsed.data.gameIds)];

  const student = await csvDb.users.findById(parsed.data.studentId);
  if (!student || student.role !== Role.STUDENT || student.deletedAt) {
    return NextResponse.json({ error: 'Student not found' }, { status: 404 });
  }

  const [allGames, existingRegs, existingPayment] = await Promise.all([
    csvDb.games.listAll(),
    csvDb.registrations.listByUserId(student.id),
    csvDb.payments.findByStudentId(student.id),
  ]);

  if (
    existingPayment?.status !== 'PAID' &&
    existingRegs.some((r) => r.paymentStatus === PaymentStatus.PENDING)
  ) {
    return NextResponse.json(
      {
        error:
          'Selective payment is disabled. Confirm the student’s pending payment for all selected games first.',
      },
      { status: 409 }
    );
  }

  const gameById = new Map(allGames.map((g) => [g.id, g]));
  const selectedGames = uniqueGameIds
    .map((id) => gameById.get(id))
    .filter((g): g is NonNullable<typeof g> => Boolean(g && g.active));

  if (selectedGames.length !== uniqueGameIds.length) {
    return NextResponse.json({ error: 'One or more selected games are invalid or inactive' }, { status: 400 });
  }

  const alreadyRegisteredIds = new Set(existingRegs.map((r) => r.gameId));
  const conflicts = selectedGames.filter((g) => alreadyRegisteredIds.has(g.id));
  if (conflicts.length > 0) {
    return NextResponse.json(
      {
        error: `Student is already registered for: ${conflicts.map((g) => g.name).join(', ')}`,
      },
      { status: 409 }
    );
  }

  const itemsToCreate = selectedGames.map((game) => {
    const ticketCode = `AY27-${game.slug.toUpperCase().slice(0, 6)}-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
    const ticketPayload = `${ticketCode}|${student.id}|${game.id}`;
    const mldsaSignature = signWithMlDsa(ticketPayload);

    return {
      userId: student.id,
      gameId: game.id,
      teamId: null,
      ticketCode,
      mldsaSignature,
      paymentStatus: PaymentStatus.PAID,
      amountPaise: game.entryFeePaise,
      razorpayOrderId: null,
      razorpayPaymentId: null,
      checkedInAt: null,
      checkedInBy: null,
    };
  });

  const createdRecords = await csvDb.registrations.createMany(itemsToCreate);
  const createdRegistrations = createdRecords.map((reg) => {
    const game = gameById.get(reg.gameId);
    return {
      gameId: reg.gameId,
      name: game?.name ?? 'Event',
      pricePaise: game?.entryFeePaise ?? reg.amountPaise,
      ticketCode: reg.ticketCode,
    };
  });

  const addedPaise = createdRegistrations.reduce((sum, g) => sum + g.pricePaise, 0);
  const allStudentRegs = [...existingRegs, ...createdRecords];
  const totalPaidPaise = allStudentRegs
    .filter((r) => r.paymentStatus === PaymentStatus.PAID || r.paymentStatus === PaymentStatus.FREE)
    .reduce((sum, r) => {
      const g = gameById.get(r.gameId);
      return sum + (g ? g.entryFeePaise : r.amountPaise);
    }, 0);

  const receiptNo = `AY27-RCP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const idempotencyKey = `addgames_${student.id}_${receiptNo}`;

  const payment = await csvDb.payments.recordAdditionalPaid({
    studentId: student.id,
    totalPaidPaise,
    method: parsed.data.method as PaymentMethod,
    confirmedBy: session.userId,
    reference: parsed.data.reference || null,
    receiptNo,
    idempotencyKey,
  });

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(student.id).catch(() => {}),
      recordAuditEvent({
        actorId: session.userId,
        actorRole: Role.ADMIN,
        action: 'ADMIN_STUDENT_GAMES_ADDED',
        targetType: 'Payment',
        targetId: payment.id,
        details: {
          studentId: student.id,
          addedGameIds: uniqueGameIds,
          addedPaise,
          totalPaidPaise,
          method: parsed.data.method,
          receiptNo,
          reference: parsed.data.reference || null,
        },
      }).catch(() => {}),
    ]);
  });

  const emailRes = await sendPaymentConfirmationEmail({
    to: student.email,
    studentName: student.name,
    games: createdRegistrations.map((g) => ({
      name: g.name,
      pricePaise: g.pricePaise,
      ticketCode: g.ticketCode,
    })),
    totalPaise: addedPaise,
    method: parsed.data.method,
    receiptNo,
    paymentId: payment.id,
    idempotencyKey,
    qrPayload: JSON.stringify({
      receiptNo,
      studentId: student.id,
      tickets: createdRegistrations.map((g) => g.ticketCode),
    }),
  });

  return NextResponse.json(
    {
      ok: true,
      message: 'Registration successful! Confirmation mail sent.',
      receiptNo,
      method: parsed.data.method,
      reference: parsed.data.reference || null,
      addedPaise,
      totalPaidPaise,
      addedGames: createdRegistrations,
      emailStatus: emailRes.log.status,
      studentEmail: student.email,
    },
    { status: 201 }
  );
}
