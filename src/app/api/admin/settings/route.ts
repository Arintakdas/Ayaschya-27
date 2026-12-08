import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

const ALLOWED_ADMIN_SETTING_KEYS = new Set([
  'site_title',
  'fest_subtitle',
  'fest_theme',
  'committee_name',
  'college_name',
  'college_address',
  'copyright_holder',
  'copyright_year',
  'credit_text',
  'credit_enabled',
  'contact_email',
  'contact_phone',
  'texavision_url',
  'social_instagram',
  'social_facebook',
  'social_youtube',
]);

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

  const body = (await request.json().catch(() => null)) as Record<string, string> | null;
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const updates: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(body)) {
    if (ALLOWED_ADMIN_SETTING_KEYS.has(k) && typeof v === 'string') {
      updates.push([k, v.slice(0, 500)]);
    }
  }

  await csvDb.settings.upsertMany(updates);

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.ADMIN,
    action: 'ADMIN_SETTINGS_UPDATED',
    targetType: 'SiteSetting',
    details: { keys: updates.map(([k]) => k) },
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
