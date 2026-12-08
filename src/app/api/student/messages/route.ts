import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { getPortalSession } from '@/lib/security/session';
import { verifyCsrfToken, verifyOriginHeader } from '@/lib/security/csrf';
import { encryptedMessageSchema } from '@/lib/security/validation';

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

  const body = await request.json().catch(() => null);
  const parsed = encryptedMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid encrypted payload' }, { status: 400 });
  }

  const saved = await csvDb.encryptedMessages.create({
    senderId: session.userId,
    recipientRole: parsed.data.recipientRole as Role,
    subjectCiphertext: parsed.data.subjectCiphertext,
    bodyCiphertext: parsed.data.bodyCiphertext,
    encapsulatedKey: parsed.data.encapsulatedKey,
    iv: parsed.data.iv,
    authTag: parsed.data.authTag,
    algorithm: parsed.data.algorithm,
    attachmentMeta: parsed.data.attachmentMeta ?? null,
  });

  return NextResponse.json({ ok: true, id: saved.id }, { status: 201 });
}
