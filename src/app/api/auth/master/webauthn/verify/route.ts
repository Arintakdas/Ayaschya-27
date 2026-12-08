import { NextResponse } from 'next/server';
import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from '@simplewebauthn/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { createPortalSession } from '@/lib/security/session';
import { recordAuditEvent } from '@/lib/security/audit';
import { consumeMasterWebAuthnChallenge } from '@/lib/security/webauthn-challenge';

export async function POST(request: Request) {
  const { email, assertion } = (await request.json().catch(() => ({}))) as {
    email?: string;
    assertion?: AuthenticationResponseJSON;
  };
  if (!email || !assertion) {
    return NextResponse.json({ error: 'Missing assertion' }, { status: 400 });
  }

  const normalized = email.trim().toLowerCase();
  const expectedChallenge = consumeMasterWebAuthnChallenge(normalized);
  if (!expectedChallenge) {
    return NextResponse.json({ error: 'Challenge expired or missing' }, { status: 400 });
  }

  const user = await csvDb.users.findByEmail(normalized);
  if (!user || user.role !== Role.MASTER) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const creds = await csvDb.webauthnCredentials.findByUserId(user.id);
  const cred = creds.find((c) => c.credentialId === assertion.id);
  if (!cred) {
    return NextResponse.json({ error: 'Unknown hardware credential' }, { status: 401 });
  }

  const rpID = process.env.WEBAUTHN_RP_ID || 'localhost';
  const expectedOrigin = process.env.WEBAUTHN_ORIGIN || 'http://localhost:3000';

  const verification = await verifyAuthenticationResponse({
    response: assertion,
    expectedChallenge,
    expectedOrigin,
    expectedRPID: rpID,
    credential: {
      id: cred.credentialId,
      publicKey: new Uint8Array(Buffer.from(cred.publicKeyBase64, 'base64')),
      counter: cred.counter,
    },
  });

  if (!verification.verified) {
    return NextResponse.json({ error: 'WebAuthn verification failed' }, { status: 401 });
  }

  await csvDb.webauthnCredentials.updateCounter(cred.id, verification.authenticationInfo.newCounter);

  const { csrfToken } = await createPortalSession({
    userId: user.id,
    role: Role.MASTER,
    webauthnVerified: true,
    userAgent: request.headers.get('user-agent') || undefined,
  });

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.MASTER,
    action: 'MASTER_WEBAUTHN_LOGIN',
    targetType: 'User',
    targetId: user.id,
    details: { credentialId: cred.credentialId },
  }).catch(() => {});

  return NextResponse.json({ ok: true, csrfToken });
}
