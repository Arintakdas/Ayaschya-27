import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { PaymentMethod, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';
import { sendPaymentConfirmationEmail } from '@/lib/email';
import { syncStudentSummarySheet } from '@/lib/student-summary';

const confirmSchema = z.object({
  studentId: z.string().min(1),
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
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payment confirmation payload' }, { status: 400 });
  }

  const student = await csvDb.users.findById(parsed.data.studentId);
  if (!student || student.role !== Role.STUDENT || student.deletedAt) {
    return NextResponse.json({ error: 'Student not found' }, { status: 404 });
  }

  const [regs, games] = await Promise.all([
    csvDb.registrations.listByUserId(student.id),
    csvDb.games.listAll(),
  ]);
  if (regs.length === 0) {
    return NextResponse.json({ error: 'Student has no selected games' }, { status: 400 });
  }

  const gameById = new Map(games.map((g) => [g.id, g]));
  // Always compute total on the server from DB game prices
  const serverTotalPaise = regs.reduce((sum, r) => {
    const g = gameById.get(r.gameId);
    return sum + (g ? g.entryFeePaise : r.amountPaise);
  }, 0);

  const receiptNo = `AY27-RCP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const idempotencyKey = `pay_${student.id}`;

  const { payment, alreadyPaid } = await csvDb.payments.markPaidIdempotent({
    studentId: student.id,
    amountPaise: serverTotalPaise,
    method: parsed.data.method as PaymentMethod,
    confirmedBy: session.userId,
    reference: parsed.data.reference || null,
    receiptNo,
    idempotencyKey,
  });

  if (alreadyPaid) {
    return NextResponse.json({
      ok: true,
      alreadyPaid: true,
      payment,
      emailSkipped: true,
      message: 'Payment was already confirmed. Duplicate email prevented.',
    });
  }

  await csvDb.registrations.markAllPaidForStudent(student.id);

  after(async () => {
    await Promise.all([
      syncStudentSummarySheet(student.id).catch(() => {}),
      recordAuditEvent({
        actorId: session.userId,
        actorRole: Role.ADMIN,
        action: 'ADMIN_PAYMENT_CONFIRMED',
        targetType: 'Payment',
        targetId: payment.id,
        details: {
          studentId: student.id,
          amountPaise: serverTotalPaise,
          method: parsed.data.method,
          receiptNo,
          reference: parsed.data.reference || null,
        },
      }).catch(() => {}),
    ]);
  });

  const emailGames = regs.map((r) => {
    const g = gameById.get(r.gameId);
    return {
      name: g?.name ?? 'Event',
      pricePaise: g?.entryFeePaise ?? r.amountPaise,
      ticketCode: r.ticketCode,
    };
  });

  const emailRes = await sendPaymentConfirmationEmail({
    to: student.email,
    studentName: student.name,
    games: emailGames,
    totalPaise: serverTotalPaise,
    method: parsed.data.method,
    receiptNo: payment.receiptNo || receiptNo,
    paymentId: payment.id,
    idempotencyKey: payment.idempotencyKey || idempotencyKey,
    qrPayload: JSON.stringify({
      receiptNo: payment.receiptNo || receiptNo,
      studentId: student.id,
      tickets: regs.map((r) => r.ticketCode),
    }),
  });

  return NextResponse.json({
    ok: true,
    alreadyPaid: false,
    payment,
    emailStatus: emailRes.log.status,
  });
}
