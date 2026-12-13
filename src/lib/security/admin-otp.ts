import crypto from 'node:crypto';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';
import { safeEqual } from './csrf';
import { hashPassword } from './password';

const OTP_TTL_SECONDS = 300; // 5 minutes

function getOtpSigningSecret(): string {
  return process.env.SESSION_SECRET || 'dev-session-secret';
}

export function maskEmail(email: string): string {
  const [local, domain] = String(email).split('@');
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? '*'}*@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(local.length - 2, 5))}${local[local.length - 1]}@${domain}`;
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtpCode(challengeId: string, userId: string, code: string): string {
  return crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(`otp:${challengeId}:${userId}:${code}`)
    .digest('hex');
}

export interface OtpChallengePayload {
  cid: string;
  uid: string;
  role: Role;
  email: string;
  otpHash: string;
  lastSentAt: number;
  exp: number;
}

export function createOtpChallengeToken(params: {
  userId: string;
  role: Role;
  email: string;
  code: string;
  ttlSeconds?: number;
}): string {
  const now = Date.now();
  const cid = crypto.randomBytes(12).toString('hex');
  const payload: OtpChallengePayload = {
    cid,
    uid: params.userId,
    role: params.role,
    email: params.email,
    otpHash: hashOtpCode(cid, params.userId, params.code),
    lastSentAt: now,
    exp: now + (params.ttlSeconds ?? OTP_TTL_SECONDS) * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOtpChallengeToken(token: string): OtpChallengePayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(encoded)
    .digest('base64url');

  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OtpChallengePayload;
    if (!parsed?.cid || !parsed?.uid || !parsed?.otpHash || !parsed?.exp) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function verifyOtpCodeAgainstChallenge(
  challenge: OtpChallengePayload,
  candidateCode: string
): boolean {
  if (!/^\d{6}$/.test(candidateCode)) return false;
  const candidateHash = hashOtpCode(challenge.cid, challenge.uid, candidateCode);
  return safeEqual(candidateHash, challenge.otpHash);
}

export function verifyAdminRolePasskey(providedKey: string, role: Role): boolean {
  const trimmed = providedKey.trim();
  if (!trimmed) return false;

  if (role === Role.MASTER) {
    const expectedSuperKey = process.env.SUPERADMIN_AUTH_KEY || 'FEST-SUPER-2026-KEY';
    return safeEqual(trimmed, expectedSuperKey);
  }

  if (role === Role.ADMIN) {
    const expectedAdminKey =
      process.env.ADMIN_AUTH_KEY || process.env.ADMIN_INVITE_CODE || 'FEST-ADMIN-2026-KEY';
    return safeEqual(trimmed, expectedAdminKey);
  }

  return false;
}

export function getDefaultAdminSeeds() {
  return [
    {
      name: process.env.DEFAULT_SUPERADMIN_NAME || 'Super Admin',
      email: (process.env.DEFAULT_SUPERADMIN_EMAIL || 'anushkasaha880+super@gmail.com').toLowerCase(),
      legacyEmail: 'superadmin@ayaschya.gcetts.ac.in',
      password: process.env.DEFAULT_SUPERADMIN_PASSWORD || 'SuperAdmin@2026',
      passkey: process.env.SUPERADMIN_AUTH_KEY || 'FEST-SUPER-2026-KEY',
      role: Role.MASTER,
      displayRole: 'superadmin' as const,
    },
    {
      name: process.env.DEFAULT_ADMIN_NAME || 'Normal Admin',
      email: (process.env.DEFAULT_ADMIN_EMAIL || 'anushkasaha880@gmail.com').toLowerCase(),
      legacyEmail: 'admin@ayaschya.gcetts.ac.in',
      password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@2026',
      passkey: process.env.ADMIN_AUTH_KEY || process.env.ADMIN_INVITE_CODE || 'FEST-ADMIN-2026-KEY',
      role: Role.ADMIN,
      displayRole: 'admin' as const,
    },
  ];
}

/**
 * Ensure default Super Admin and Normal Admin accounts exist in csvDb.users.
 */
export async function ensureDefaultAdmins(): Promise<void> {
  const seeds = getDefaultAdminSeeds();
  for (const seed of seeds) {
    const existing = await csvDb.users.findByEmail(seed.email);
    if (existing) continue;

    const legacy = await csvDb.users.findByEmail(seed.legacyEmail);
    if (legacy) {
      await csvDb.users.update(legacy.id, { email: seed.email });
      continue;
    }

    const passwordHash = await hashPassword(seed.password);
    await csvDb.users.create({
      email: seed.email,
      name: seed.name,
      phone: '+91 90000 00000',
      college: 'GCETTS, Serampore',
      department: 'Committee 2K26-27',
      year: seed.role === Role.MASTER ? 'Super Admin' : 'Normal Admin',
      role: seed.role,
      passwordHash,
      emailVerified: new Date().toISOString(),
      emailVerifyToken: null,
      totpSecret: null,
      totpEnabled: true,
      dpdpConsentAt: new Date().toISOString(),
      dpdpConsentText: 'Default Ayaschya 27 Admin Account',
      deletedAt: null,
    });
  }
}
