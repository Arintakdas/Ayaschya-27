import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { hashPassword } from '@/lib/security/password';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { safeEqual } from '@/lib/security/csrf';
import { recordAuditEvent } from '@/lib/security/audit';

const adminSignupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(10).max(128),
  inviteCode: z.string().min(4).max(128),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`admin-signup:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
  }

  const expectedInvite = process.env.ADMIN_INVITE_CODE || '';
  if (!expectedInvite) {
    return NextResponse.json(
      { error: 'Admin enrollment is disabled (ADMIN_INVITE_CODE not configured).' },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = adminSignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid enrollment data' },
      { status: 400 }
    );
  }

  if (!safeEqual(expectedInvite, parsed.data.inviteCode.trim())) {
    return NextResponse.json({ error: 'Invalid Admin invite code.' }, { status: 403 });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await csvDb.users.findByEmail(email);
  if (existing) {
    return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: 'Ayaschya27',
    label: email,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  });

  const user = await csvDb.users.create({
    email,
    name: parsed.data.name,
    phone: parsed.data.phone,
    college: 'GCETTS, Serampore',
    department: 'Committee 2K26-27',
    year: 'Admin',
    role: Role.ADMIN,
    passwordHash,
    emailVerified: new Date().toISOString(),
    emailVerifyToken: null,
    totpSecret: secret.base32,
    totpEnabled: true,
    dpdpConsentAt: new Date().toISOString(),
    dpdpConsentText: 'Admin operator enrollment',
    deletedAt: null,
  });

  const otpauthUri = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 200, margin: 1 });

  await recordAuditEvent({
    actorId: user.id,
    actorRole: Role.ADMIN,
    action: 'ADMIN_ENROLLED',
    targetType: 'User',
    targetId: user.id,
    details: { email, enrollId: crypto.randomBytes(4).toString('hex') },
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      message: 'Admin enrolled! Scan this QR code in your Authenticator app, then sign in with your 6-digit TOTP.',
      qrDataUrl,
      totpSecret: secret.base32,
    },
    { status: 201 }
  );
}
