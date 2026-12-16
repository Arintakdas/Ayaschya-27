import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { csvDb } from '@/lib/db';
import { Role } from '@/lib/types';

export const PORTAL_COOKIE_NAMES: Record<Role, string> = {
  STUDENT: 'ayaschya_student_sess',
  ADMIN: 'ayaschya_admin_sess',
  MASTER: 'ayaschya_master_sess',
};

const PORTAL_TTL_MS: Record<Role, number> = {
  STUDENT: 2 * 60 * 60 * 1000,
  ADMIN: 60 * 60 * 1000,
  MASTER: 30 * 60 * 1000,
};

export function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET || 'dev-session-secret';
  return crypto.createHmac('sha256', secret).update(rawToken).digest('hex');
}

export interface CreateSessionOptions {
  userId: string;
  role: Role;
  mfaVerified?: boolean;
  webauthnVerified?: boolean;
  rotatedFrom?: string;
  ipHash?: string;
  userAgent?: string;
}

interface SignedSessionPayload {
  id: string;
  userId: string;
  role: Role;
  csrfToken: string;
  mfaVerified: boolean;
  webauthnVerified: boolean;
  exp: number;
}

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'dev-session-secret';
}

function signSessionToken(payload: SignedSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `v2.${data}.${sig}`;
}

function verifySignedSessionToken(token: string): SignedSessionPayload | null {
  if (!token.startsWith('v2.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, data, sig] = parts;
  if (!data || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SignedSessionPayload;
    if (!parsed.userId || !parsed.role || !parsed.csrfToken || !parsed.exp) return null;
    if (parsed.exp <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function createPortalSession(opts: CreateSessionOptions) {
  const sessionId = `ses_${crypto.randomBytes(10).toString('hex')}`;
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + PORTAL_TTL_MS[opts.role]);

  // Stateless HMAC-signed v2 session token avoids Google Sheets round-trips on 1000+ concurrent logins
  const rawToken = signSessionToken({
    id: sessionId,
    userId: opts.userId,
    role: opts.role,
    csrfToken,
    mfaVerified: opts.mfaVerified ?? false,
    webauthnVerified: opts.webauthnVerified ?? false,
    exp: expiresAt.getTime(),
  });

  const session = {
    id: sessionId,
    userId: opts.userId,
    role: opts.role,
    tokenHash: hashToken(rawToken),
    csrfToken,
    mfaVerified: opts.mfaVerified ?? false,
    webauthnVerified: opts.webauthnVerified ?? false,
    expiresAt: expiresAt.toISOString(),
    rotatedFrom: opts.rotatedFrom ?? null,
    ipHash: opts.ipHash ?? null,
    userAgent: opts.userAgent ?? null,
    createdAt: new Date().toISOString(),
  };

  const isHttps =
    process.env.VERCEL === '1' ||
    Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://'));

  const cookieStore = await cookies();
  cookieStore.set(PORTAL_COOKIE_NAMES[opts.role], rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return { session, rawToken, csrfToken };
}

export async function getPortalSession(expectedRole: Role) {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(PORTAL_COOKIE_NAMES[expectedRole])?.value;
  if (!rawToken) return null;

  const signed = verifySignedSessionToken(rawToken);
  let session: {
    id: string;
    userId: string;
    role: Role;
    tokenHash: string;
    csrfToken: string;
    mfaVerified: boolean;
    webauthnVerified: boolean;
    expiresAt: string;
    rotatedFrom: string | null;
    ipHash: string | null;
    userAgent: string | null;
    createdAt: string;
  } | null = null;

  if (signed) {
    session = {
      id: signed.id,
      userId: signed.userId,
      role: signed.role,
      tokenHash: hashToken(rawToken),
      csrfToken: signed.csrfToken,
      mfaVerified: signed.mfaVerified,
      webauthnVerified: signed.webauthnVerified,
      expiresAt: new Date(signed.exp).toISOString(),
      rotatedFrom: null,
      ipHash: null,
      userAgent: null,
      createdAt: new Date().toISOString(),
    };
  } else {
    const tokenHash = hashToken(rawToken);
    const dbSession = await csvDb.sessions.findByTokenHash(tokenHash);
    if (!dbSession) return null;
    if (new Date(dbSession.expiresAt) <= new Date()) {
      await csvDb.sessions.deleteById(dbSession.id).catch(() => {});
      return null;
    }
    session = dbSession;
  }

  const user = await csvDb.users.findById(session.userId);
  if (!user || user.deletedAt) return null;

  if (session.role !== expectedRole || user.role !== expectedRole) {
    return null;
  }
  if (expectedRole === Role.ADMIN && !session.mfaVerified) {
    return null;
  }
  if (expectedRole === Role.MASTER && !session.webauthnVerified) {
    return null;
  }

  return {
    ...session,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      totpEnabled: user.totpEnabled,
      avatarUrl: user.avatarUrl ?? null,
      deletedAt: user.deletedAt,
    },
  };
}

export async function rotatePortalSession(currentSessionId: string, expectedRole: Role) {
  const existing = await csvDb.sessions.findById(currentSessionId);
  if (!existing || existing.role !== expectedRole) {
    throw new Error('Cannot rotate invalid session');
  }
  await csvDb.sessions.deleteById(currentSessionId);
  return createPortalSession({
    userId: existing.userId,
    role: expectedRole,
    mfaVerified: existing.mfaVerified,
    webauthnVerified: existing.webauthnVerified,
    rotatedFrom: existing.id,
  });
}

export async function destroyPortalSession(expectedRole: Role) {
  const cookieStore = await cookies();
  const cookieName = PORTAL_COOKIE_NAMES[expectedRole];
  const rawToken = cookieStore.get(cookieName)?.value;
  if (rawToken && !rawToken.startsWith('v2.')) {
    await csvDb.sessions.deleteByTokenHash(hashToken(rawToken)).catch(() => {});
  }
  cookieStore.delete(cookieName);
}

export function assertPortalRole(
  sessionRole: Role | null | undefined,
  requiredRole: Role
): boolean {
  if (!sessionRole) return false;
  return sessionRole === requiredRole;
}
