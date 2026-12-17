import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role, Wing } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

const organizerSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(100),
  roleTitle: z.string().trim().min(2).max(100),
  wing: z.enum(['GENERAL', 'FINANCE', 'GAMES', 'CULTURAL', 'CLASS_REP', 'DEVELOPER']),
  className: z.string().trim().max(80).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  whatsapp: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().max(160).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  linkedinUrl: z.string().trim().max(500).nullable().optional(),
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
  const parsed = organizerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid organizer data' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const organizer = await csvDb.organizers.upsert({
    id: d.id,
    name: d.name,
    roleTitle: d.roleTitle,
    wing: d.wing as Wing,
    className: d.className || null,
    phone: d.phone || null,
    whatsapp: d.whatsapp || null,
    email: d.email || null,
    imageUrl: d.imageUrl || null,
    linkedinUrl: d.linkedinUrl || null,
    sort: d.sort,
    active: d.active,
  });

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.ADMIN,
    action: 'ADMIN_ORGANIZER_UPSERT',
    targetType: 'Organizer',
    targetId: organizer.id,
    details: { name: organizer.name, wing: organizer.wing },
  }).catch(() => {});

  return NextResponse.json({ ok: true, organizer });
}
