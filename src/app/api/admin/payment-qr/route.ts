import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { normalizeImageUrl } from '@/lib/game-media';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  if (!verifyOriginHeader(request)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  const masterSession = await getPortalSession(Role.MASTER);
  const adminSession = masterSession ? null : await getPortalSession(Role.ADMIN);
  const session = masterSession || adminSession;
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!verifyCsrfToken(session.csrfToken, request.headers.get('x-csrf-token'))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    slot?: '1' | '2';
    activeSlot?: '1' | '2';
    dataUrl?: string;
    imageUrl?: string;
  };

  const updates: Array<[string, string]> = [];

  if (body.activeSlot === '1' || body.activeSlot === '2') {
    updates.push(['active_payment_qr', body.activeSlot]);
  }

  if (body.imageUrl) {
    const normalized = normalizeImageUrl(body.imageUrl);
    if (!normalized || !/^https:\/\/.+/.test(normalized) || normalized.length > 500) {
      return NextResponse.json({ error: 'Valid HTTPS or Google Drive image URL required' }, { status: 400 });
    }
    const targetSlot = body.slot === '2' ? '2' : '1';
    updates.push([targetSlot === '2' ? 'payment_qr_2_data' : 'payment_qr_1_data', normalized]);
  } else if (body.dataUrl) {
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.dataUrl)) {
      return NextResponse.json(
        { error: 'Valid PNG, JPEG, or WebP base64 dataUrl required' },
        { status: 400 }
      );
    }
    if (body.dataUrl.length > 45_000) {
      return NextResponse.json(
        { error: 'QR image must be under 45 KB after compression to sync with Google Sheets' },
        { status: 400 }
      );
    }
    const targetSlot = body.slot === '2' ? '2' : '1';
    updates.push([
      targetSlot === '2' ? 'payment_qr_2_data' : 'payment_qr_1_data',
      body.dataUrl,
    ]);
  }

  if (updates.length === 0) {
    return NextResponse.json({ error: 'No QR updates provided' }, { status: 400 });
  }

  await csvDb.settings.upsertMany(updates);

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: session.user.role,
    action: 'PAYMENT_QR_UPDATED',
    targetType: 'SiteSetting',
    targetId: updates.map(([k]) => k).join(','),
    details: { keys: updates.map(([k]) => k) },
  }).catch(() => {});

  return NextResponse.json({ ok: true, updatedKeys: updates.map(([k]) => k) });
}
