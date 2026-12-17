import crypto from 'node:crypto';
import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { PaymentStatus, Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { signWithMlDsa } from '@/lib/security/pq-crypto';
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

  const existingPayment = await csvDb.payments.findByStudentId(session.userId);
  if (existingPayment?.status === 'PAID') {
    return NextResponse.json(
      { error: 'Selection is locked because your payment is already confirmed.' },
      { status: 409 }
    );
  }

  const { gameId, teamId } = (await request.json().catch(() => ({}))) as {
    gameId?: string;
    teamId?: string;
  };
  if (!gameId) {
    return NextResponse.json({ error: 'gameId required' }, { status: 400 });
  }

  const game = await csvDb.games.findById(gameId);
  if (!game || !game.active) {
    return NextResponse.json({ error: 'Game not found or inactive' }, { status: 404 });
  }

  const existing = await csvDb.registrations.findByUserAndGame(session.userId, gameId);
  if (existing) {
    return NextResponse.json({ error: 'Already registered for this game' }, { status: 409 });
  }

  const ticketCode = `AY27-${game.slug.toUpperCase().slice(0, 6)}-${crypto
    .randomBytes(4)
    .toString('hex')
    .toUpperCase()}`;

  const ticketPayload = `${ticketCode}|${session.userId}|${game.id}`;
  const mldsaSignature = signWithMlDsa(ticketPayload);

  const paymentStatus =
    game.entryFeePaise === 0 ? PaymentStatus.FREE : PaymentStatus.PENDING;

  const registration = await csvDb.registrations.create({
    userId: session.userId,
    gameId: game.id,
    teamId: teamId || null,
    ticketCode,
    mldsaSignature,
    paymentStatus,
    amountPaise: game.entryFeePaise,
    razorpayOrderId: null,
    razorpayPaymentId: null,
    checkedInAt: null,
    checkedInBy: null,
  });

  after(async () => {
    await recordAuditEvent({
      actorId: session.userId,
      actorRole: Role.STUDENT,
      action: 'GAME_REGISTRATION',
      targetType: 'Registration',
      targetId: registration.id,
      details: { gameSlug: game.slug, ticketCode },
    }).catch(() => {});
  });

  return NextResponse.json({ ok: true, registration }, { status: 201 });
}
