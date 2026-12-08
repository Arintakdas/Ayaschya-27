import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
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

  const { dataUrl } = (await request.json().catch(() => ({}))) as { dataUrl?: string };
  if (!dataUrl || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
    return NextResponse.json({ error: 'Valid PNG base64 dataUrl required' }, { status: 400 });
  }

  const base64 = dataUrl.split(',')[1];
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length > 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'QR image must be under 2 MB' }, { status: 400 });
  }

  const dest = path.join(process.cwd(), 'public', 'payment-qr.png');
  await fs.writeFile(dest, buffer);

  await recordAuditEvent({
    actorId: session.userId,
    actorRole: Role.ADMIN,
    action: 'ADMIN_PAYMENT_QR_REPLACED',
    targetType: 'Asset',
    targetId: 'payment-qr.png',
    details: { bytes: buffer.length },
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
