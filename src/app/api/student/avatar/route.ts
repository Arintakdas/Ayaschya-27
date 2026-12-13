import { NextResponse } from 'next/server';
import { z } from 'zod';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

const avatarSchema = z.object({
  avatarDataUrl: z
    .string()
    .max(45_000, 'Profile picture is too large (max 45 KB after compression).')
    .regex(
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
      'Invalid image format. Please upload a PNG, JPEG, or WebP image.'
    )
    .nullable(),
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = avatarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid avatar payload' },
      { status: 400 }
    );
  }

  const updated = await csvDb.users.update(session.userId, {
    avatarUrl: parsed.data.avatarDataUrl,
  });
  if (!updated) {
    return NextResponse.json({ error: 'Student account not found' }, { status: 404 });
  }

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.STUDENT,
    action: parsed.data.avatarDataUrl ? 'STUDENT_AVATAR_UPDATED' : 'STUDENT_AVATAR_REMOVED',
    targetType: 'User',
    targetId: session.userId,
    details: {},
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    avatarUrl: updated.avatarUrl ?? null,
  });
}
