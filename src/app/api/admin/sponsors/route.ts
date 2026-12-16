import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

const sponsorSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  tier: z.string().trim().min(2).max(60),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  websiteUrl: z.string().trim().max(500).nullable().optional(),
  sort: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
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
  const parsed = sponsorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid sponsor data' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const sponsor = await csvDb.sponsors.upsert({
    id: d.id,
    name: d.name,
    tier: d.tier,
    logoUrl: d.logoUrl || null,
    websiteUrl: d.websiteUrl || null,
    sort: d.sort,
    active: d.active,
  });

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.ADMIN,
    action: 'ADMIN_SPONSOR_UPSERT',
    targetType: 'Sponsor',
    targetId: sponsor.id,
    details: { name: sponsor.name, tier: sponsor.tier },
  }).catch(() => {});

  return NextResponse.json({ ok: true, sponsor });
}
