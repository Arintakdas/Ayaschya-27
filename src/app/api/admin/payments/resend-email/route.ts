import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { sendPaymentConfirmationEmail } from '@/lib/email';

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

  const { studentId } = (await request.json().catch(() => ({}))) as { studentId?: string };
  if (!studentId) {
    return NextResponse.json({ error: 'studentId required' }, { status: 400 });
  }

  const [student, payment, regs, games] = await Promise.all([
    csvDb.users.findById(studentId),
    csvDb.payments.findByStudentId(studentId),
    csvDb.registrations.listByUserId(studentId),
    csvDb.games.listAll(),
  ]);

  if (!student || !payment || payment.status !== 'PAID') {
    return NextResponse.json({ error: 'Confirmed payment not found for student' }, { status: 404 });
  }

  const gameById = new Map(games.map((g) => [g.id, g]));
  const resendKey = `resend_${payment.id}_${Date.now()}`;
  const res = await sendPaymentConfirmationEmail({
    to: student.email,
    studentName: student.name,
    games: regs.map((r) => ({
      name: gameById.get(r.gameId)?.name ?? 'Event',
      pricePaise: gameById.get(r.gameId)?.entryFeePaise ?? r.amountPaise,
      ticketCode: r.ticketCode,
    })),
    totalPaise: payment.amountPaise,
    method: payment.method || 'CASH',
    receiptNo: payment.receiptNo || payment.id,
    paymentId: payment.id,
    idempotencyKey: resendKey,
    qrPayload: JSON.stringify({
      receiptNo: payment.receiptNo || payment.id,
      studentId: student.id,
      tickets: regs.map((r) => r.ticketCode),
    }),
  });

  return NextResponse.json({ ok: true, status: res.log.status });
}
