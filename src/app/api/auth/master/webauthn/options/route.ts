import { NextResponse } from 'next/server';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { setMasterWebAuthnChallenge } from '@/lib/security/webauthn-challenge';

export async function POST(request: Request) {
  const { email } = (await request.json().catch(() => ({}))) as { email?: string };
  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 });
  }

  const normalized = email.trim().toLowerCase();
  const user = await csvDb.users.findByEmail(normalized);
  const creds = user ? await csvDb.webauthnCredentials.findByUserId(user.id) : [];

  if (!user || user.role !== Role.MASTER || creds.length === 0) {
    return NextResponse.json(
      { error: 'Master operator or registered hardware security key not found' },
      { status: 404 }
    );
  }

  const rpID = process.env.WEBAUTHN_RP_ID || 'localhost';
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'required',
    allowCredentials: creds.map((cred) => ({
      id: cred.credentialId,
      transports: cred.transports
        ? (JSON.parse(cred.transports) as AuthenticatorTransport[])
        : ['usb', 'nfc', 'ble'],
    })),
  });

  setMasterWebAuthnChallenge(normalized, options.challenge);

  return NextResponse.json({ options });
}
