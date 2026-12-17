import { after, NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { gameUpsertSchema } from '@/lib/security/validation';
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

  const body = await request.json().catch(() => null);
  const parsed = gameUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid game data' }, { status: 400 });
  }

  const data = parsed.data;
  const existing = data.id ? await csvDb.games.findById(data.id) : null;

  // Admin cannot edit entryFeePaise prices
  const lockedEntryFeePaise = existing ? existing.entryFeePaise : 0;

  const game = await csvDb.games.upsert({
    id: data.id,
    name: data.name,
    slug: data.slug,
    tagline: data.tagline,
    summary: data.summary,
    details: data.details,
    venue: data.venue || null,
    time: data.time || null,
    date: data.date || null,
    organizersInfo: data.organizersInfo || null,
    winnerInfo: data.winnerInfo || null,
    imageUrl: data.imageUrl || null,
    iconKey: data.iconKey,
    sort: data.sort,
    active: data.active,
    minTeamSize: data.minTeamSize,
    maxTeamSize: data.maxTeamSize,
    entryFeePaise: lockedEntryFeePaise,
  });

  after(async () => {
    await recordAuditEvent({
      actorId: session.userId,
      actorRole: Role.ADMIN,
      action: data.id ? 'ADMIN_GAME_UPDATED' : 'ADMIN_GAME_CREATED',
      targetType: 'Game',
      targetId: game.id,
      details: { slug: game.slug },
    }).catch(() => {});
  });

  return NextResponse.json({ ok: true, game });
}
