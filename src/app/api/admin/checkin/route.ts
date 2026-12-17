import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { verifyWithMlDsa } from '@/lib/security/pq-crypto';
import { recordAuditEvent } from '@/lib/security/audit';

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

  const { ticketCode } = (await request.json().catch(() => ({}))) as { ticketCode?: string };
  if (!ticketCode) {
    return NextResponse.json({ error: 'ticketCode required' }, { status: 400 });
  }

  const reg = await csvDb.registrations.findByTicketCode(ticketCode.trim());
  if (!reg) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const [participant, game] = await Promise.all([
    csvDb.users.findById(reg.userId),
    csvDb.games.findById(reg.gameId),
  ]);

  const payload = `${reg.ticketCode}|${reg.userId}|${reg.gameId}`;
  if (!verifyWithMlDsa(payload, reg.mldsaSignature)) {
    return NextResponse.json({ error: 'ML-DSA-65 ticket signature INVALID! Possible forgery.' }, { status: 400 });
  }

  if (reg.checkedInAt) {
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: true,
      checkedInAt: reg.checkedInAt,
      participant: participant?.name ?? 'Unknown',
      game: game?.name ?? 'Event',
    });
  }

  const checkedInAt = new Date().toISOString();
  await csvDb.registrations.update(reg.id, {
    checkedInAt,
    checkedInBy: session.userId,
  });

  after(async () => {
    await recordAuditEvent({
      actorId: session.userId,
      actorRole: Role.ADMIN,
      action: 'ADMIN_QR_CHECKIN',
      targetType: 'Registration',
      targetId: reg.id,
      details: { ticketCode: reg.ticketCode },
    }).catch(() => {});
  });

  return NextResponse.json({
    ok: true,
    checkedInAt,
    participant: participant?.name ?? 'Unknown',
    game: game?.name ?? 'Event',
  });
}
